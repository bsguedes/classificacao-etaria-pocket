"""
Classificação Etária Pocket — Evolutionary Self-Play League (Multi-Core Genetic Algorithm + Hall of Fame)

Evolves a population of parameterized 24-gene bot agents through self-play across generations,
benchmarking progress against the strongest hand-crafted heuristic (HateDrafter) and then
evaluating the evolved Champions in thousands of high-skill matches to expose the true meta,
broadcaster balance, card power levels, and emergent exploits.
"""
from __future__ import annotations

import argparse
import json
import math
import os
import random
import statistics
import sys
import time
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from app.catalog import ALL_CARDS, BROADCASTERS, CARDS_BY_ID, GENRE_META
from app.engine import GameRoom
from app.models import (
    GenreId,
    InjectionSubmission,
    PlayerState,
    SLOT_ORDER,
    SlotId,
    TurnSubmission,
)

# 24 Continuous Strategy Genes
GENE_NAMES = [
    # Play / Card valuation
    "w_success",          # value of card.base_success
    "w_demand",           # value of stack.demand_size
    "w_cost",             # penalty/bonus per $ cost
    "w_own_genre",        # bonus per existing card of SAME genre on our board
    "w_combo_live",       # bonus if combo partner already on table
    "w_combo_hand",       # bonus if combo partner in our hand
    "w_cash_ab",          # bonus for base_cash > 0
    "w_rng_ab",           # bonus for piao/dado/steal
    "w_slot_syn",         # bonus for broadcaster/slot synergy (Nobre, Madrugada, C.E. 16/18, etc.)
    "w_overwrite_pen",    # penalty for overwriting an occupied slot
    "w_play_bias",        # baseline score for playing a card
    "w_early_fill",       # extra urgency to fill empty slots in turns 1-4
    # Draft / Hate-Draft valuation
    "w_draft_bias",       # baseline score for drafting
    "w_draft_hate",       # weight per rival copy of a genre (hate-drafting)
    "w_draft_self",       # weight per OWN copy of a genre (negative = avoid draining own stack!)
    "w_draft_late",       # extra draft eagerness in turns 6-10
    "w_draft_low_hand",   # extra draft eagerness when hand <= 2
    # Commercials valuation
    "w_comm_early",       # commercials score in turns 1-3
    "w_comm_mid",         # commercials score in turns 4-7
    "w_comm_late",        # commercials score in turns 8-10
    "w_comm_low_cash",    # extra commercials score when cash <= 2
    # Trump & Injection
    "w_trump_turn",       # preferred turn to fire once-per-game trump (mapped to 1..10)
    "w_inj_concentrate",  # >0 = concentrate on top owned genre; <0 = spread across owned genres
    "w_inj_follow_wave",  # bonus for injecting into already-highest demand genre vs own count
]

GENE_BOUNDS: dict[str, tuple[float, float]] = {
    "w_success": (-2.0, 12.0),
    "w_demand": (-2.0, 5.0),
    "w_cost": (-6.0, 2.0),
    "w_own_genre": (-14.0, 14.0),
    "w_combo_live": (-2.0, 14.0),
    "w_combo_hand": (-2.0, 8.0),
    "w_cash_ab": (-2.0, 8.0),
    "w_rng_ab": (-2.0, 8.0),
    "w_slot_syn": (-2.0, 10.0),
    "w_overwrite_pen": (-4.0, 14.0),
    "w_play_bias": (-4.0, 12.0),
    "w_early_fill": (-2.0, 12.0),
    "w_draft_bias": (-8.0, 10.0),
    "w_draft_hate": (-4.0, 10.0),
    "w_draft_self": (-10.0, 6.0),
    "w_draft_late": (-6.0, 10.0),
    "w_draft_low_hand": (-4.0, 10.0),
    "w_comm_early": (-6.0, 12.0),
    "w_comm_mid": (-6.0, 10.0),
    "w_comm_late": (-8.0, 8.0),
    "w_comm_low_cash": (-2.0, 12.0),
    "w_trump_turn": (1.0, 10.0),
    "w_inj_concentrate": (-4.0, 6.0),
    "w_inj_follow_wave": (-4.0, 6.0),
}


def random_genome(rng: random.Random) -> dict[str, float]:
    return {k: rng.uniform(lo, hi) for k, (lo, hi) in GENE_BOUNDS.items()}


def mutate_genome(g: dict[str, float], rng: random.Random, rate: float = 0.28, sigma_frac: float = 0.14) -> dict[str, float]:
    out = dict(g)
    for k, (lo, hi) in GENE_BOUNDS.items():
        if rng.random() < rate:
            span = hi - lo
            val = out[k] + rng.gauss(0.0, span * sigma_frac)
            out[k] = max(lo, min(hi, val))
    return out


def crossover_genomes(a: dict[str, float], b: dict[str, float], rng: random.Random) -> dict[str, float]:
    out = {}
    for k, (lo, hi) in GENE_BOUNDS.items():
        alpha = rng.uniform(-0.15, 1.15)
        val = a[k] * alpha + b[k] * (1.0 - alpha)
        out[k] = max(lo, min(hi, val))
    return out


# ---------------- Genome Decision Policy ----------------
def _rival_genre_counts(room: GameRoom, p: PlayerState) -> Counter:
    cnt: Counter = Counter()
    for pl in room.state.players.values():
        if pl.player_id == p.player_id:
            continue
        for cid in pl.played_card_ids():
            cnt[CARDS_BY_ID[cid].genre] += 1
    return cnt


def _own_genre_counts(p: PlayerState) -> Counter:
    return Counter(CARDS_BY_ID[cid].genre for cid in p.played_card_ids())


def _slot_synergy(p: PlayerState, card: Any, slot: SlotId) -> float:
    syn = 0.0
    if p.broadcaster_id == "globo" and slot == SlotId.HORARIO_NOBRE:
        syn += 1.0
    if p.broadcaster_id == "band" and slot == SlotId.MADRUGADA:
        syn += 1.5
    if p.broadcaster_id == "mtv" and card.age.value in ("16", "18"):
        syn += 1.0
    if card.ability_type == "morning_bonus" and slot == SlotId.MANHA:
        syn += 1.0
    if card.ability_type == "night_bonus" and slot in (SlotId.NOITE, SlotId.HORARIO_NOBRE, SlotId.MADRUGADA):
        syn += 1.0
    if card.ability_type == "piao" and slot == SlotId.HORARIO_NOBRE:
        syn += 1.2
    return syn


def choose_genome_action(room: GameRoom, p: PlayerState, g: dict[str, float], rng: random.Random) -> TurnSubmission:
    turn = room.state.turn
    own_cnt = _own_genre_counts(p)
    rival_cnt = _rival_genre_counts(room, p)
    global_names = {
        CARDS_BY_ID[cid].name
        for pl in room.state.players.values()
        for cid in pl.played_card_ids()
    }
    hand_names = {CARDS_BY_ID[cid].name for cid in p.hand}

    should_trump = (not p.trump_used) and (turn >= int(round(g["w_trump_turn"])))
    proj_cash = p.cash + (4 if should_trump and p.broadcaster_id == "sbt" else 0)

    best_score = -1e9
    best_sub = TurnSubmission(action="commercials")

    # 1. Evaluate all legal PLAY (card, slot) pairs
    for cid in p.hand:
        card = CARDS_BY_ID[cid]
        cost = room.effective_card_cost(p, card)
        if proj_cash < cost:
            continue
        valid_slots = room.valid_slots_for_card(p, card, use_trump=should_trump)
        if not valid_slots:
            continue

        demand = room.state.stacks[card.genre].demand_size
        base_card_val = (
            g["w_play_bias"]
            + card.base_success * g["w_success"]
            + min(demand, 60) * 0.15 * g["w_demand"]
            + cost * g["w_cost"]
            + own_cnt[card.genre] * g["w_own_genre"]
            + (g["w_cash_ab"] if card.base_cash > 0 else 0.0)
            + (g["w_rng_ab"] if card.ability_type in ("piao", "dado", "steal_cash") else 0.0)
        )
        if card.ability_type == "combo":
            partner = card.ability_param.get("partner")
            if partner in global_names:
                base_card_val += g["w_combo_live"]
            elif partner in hand_names:
                base_card_val += g["w_combo_hand"]

        for slot in valid_slots:
            existing_cid = p.schedule[slot]
            sc = base_card_val + _slot_synergy(p, card, slot) * g["w_slot_syn"]
            if existing_cid is None:
                if turn <= 4:
                    sc += g["w_early_fill"]
            else:
                old = CARDS_BY_ID[existing_cid]
                # Subtract lost value of old card + overwrite penalty
                sc -= g["w_overwrite_pen"] + old.base_success * g["w_success"] * 0.65
                sc -= own_cnt[old.genre] * g["w_own_genre"] * 0.35
            sc += rng.uniform(-0.05, 0.05)
            if sc > best_score:
                best_score = sc
                best_sub = TurnSubmission(action="play", card_id=cid, slot_id=slot)

    # 2. Evaluate all legal DRAFT (genre) actions
    if len(p.hand) < room.state.hand_limit:
        for genre in GenreId:
            st = room.state.stacks[genre]
            if not st.cards:
                continue
            sc = (
                g["w_draft_bias"]
                + rival_cnt[genre] * g["w_draft_hate"]
                + own_cnt[genre] * g["w_draft_self"]
                + (g["w_draft_late"] if turn >= 6 else 0.0)
                + (g["w_draft_low_hand"] if len(p.hand) <= 2 else 0.0)
                + rng.uniform(-0.05, 0.05)
            )
            if sc > best_score:
                best_score = sc
                best_sub = TurnSubmission(action="draft", genre=genre)

    # 3. Evaluate COMMERCIALS
    comm_sc = (
        (g["w_comm_early"] if turn <= 3 else (g["w_comm_mid"] if turn <= 7 else g["w_comm_late"]))
        + (g["w_comm_low_cash"] if p.cash <= 2 else 0.0)
        + rng.uniform(-0.05, 0.05)
    )
    if comm_sc > best_score:
        best_score = comm_sc
        best_sub = TurnSubmission(action="commercials")

    # 4. Attach once-per-game Trump if due
    if should_trump:
        best_sub.use_trump = True
        if p.broadcaster_id == "mtv":
            best_sub.trump_genre = rival_cnt.most_common(1)[0][0] if rival_cnt else max(
                GenreId, key=lambda gn: room.state.stacks[gn].demand_size
            )
        else:
            best_sub.trump_genre = own_cnt.most_common(1)[0][0] if own_cnt else max(
                GenreId, key=lambda gn: room.state.stacks[gn].demand_size
            )

    return best_sub


def choose_genome_injection(room: GameRoom, p: PlayerState, g: dict[str, float]) -> InjectionSubmission:
    pts = p.pending_success
    if pts <= 0:
        return InjectionSubmission(allocations={})

    own_cnt = _own_genre_counts(p)
    hand_cnt = Counter(CARDS_BY_ID[cid].genre for cid in p.hand)

    scores: dict[GenreId, float] = {}
    for gn in GenreId:
        scores[gn] = (
            own_cnt[gn] * 5.0
            + hand_cnt[gn] * 0.8
            + min(room.state.stacks[gn].demand_size, 60) * 0.08 * g["w_inj_follow_wave"]
        )

    if g["w_inj_concentrate"] >= 0.0:
        top_g = max(GenreId, key=lambda gn: scores[gn])
        return InjectionSubmission(allocations={top_g: pts})
    else:
        # Spread across owned genres proportional to positive score
        targets = [gn for gn in GenreId if own_cnt[gn] > 0] or [max(GenreId, key=lambda gn: scores[gn])]
        alloc: dict[GenreId, int] = defaultdict(int)
        for i in range(pts):
            alloc[targets[i % len(targets)]] += 1
        return InjectionSubmission(allocations=dict(alloc))


# Anchor heuristic: our previous champion hand-crafted HateDrafter!
def choose_hatedrafter_action(room: GameRoom, p: PlayerState, rng: random.Random) -> TurnSubmission:
    rival_cnt = _rival_genre_counts(room, p)
    rival_g = rival_cnt.most_common(1)[0][0] if rival_cnt else max(GenreId, key=lambda g: room.state.stacks[g].demand_size)
    own_cnt = _own_genre_counts(p)
    own_g = own_cnt.most_common(1)[0][0] if own_cnt else rival_g

    if (
        len(p.played_card_ids()) >= 2
        and len(p.hand) < room.state.hand_limit
        and room.state.stacks[rival_g].cards
        and room.state.turn >= 4
        and rng.random() < 0.45
    ):
        sub = TurnSubmission(action="draft", genre=rival_g)
        if not p.trump_used and p.broadcaster_id == "mtv":
            sub.use_trump = True
            sub.trump_genre = rival_g
        return sub

    best = None
    best_sc = -999.0
    for cid in p.hand:
        card = CARDS_BY_ID[cid]
        cost = room.effective_card_cost(p, card)
        if p.cash < cost:
            continue
        slots = room.valid_slots_for_card(p, card, use_trump=False)
        if not slots:
            continue
        empty = [s for s in slots if p.schedule[s] is None]
        if empty:
            slot = empty[0]
        else:
            weakest = min(slots, key=lambda s: CARDS_BY_ID[p.schedule[s]].base_success)
            if card.base_success <= CARDS_BY_ID[p.schedule[weakest]].base_success:
                continue
            slot = weakest
        sc = card.base_success * 2.5 + room.state.stacks[card.genre].demand_size * 0.6 - cost
        if sc > best_sc:
            best_sc = sc
            best = TurnSubmission(action="play", card_id=cid, slot_id=slot)
    if best:
        if not p.trump_used and room.state.turn >= 7:
            best.use_trump = True
            best.trump_genre = rival_g if p.broadcaster_id == "mtv" else own_g
        return best
    return TurnSubmission(action="commercials")


def choose_hatedrafter_injection(room: GameRoom, p: PlayerState) -> InjectionSubmission:
    pts = p.pending_success
    if pts <= 0:
        return InjectionSubmission(allocations={})
    own_cnt = _own_genre_counts(p)
    if own_cnt:
        return InjectionSubmission(allocations={own_cnt.most_common(1)[0][0]: pts})
    best_g = max(GenreId, key=lambda g: room.state.stacks[g].demand_size)
    return InjectionSubmission(allocations={best_g: pts})


# ---------------- Parallel Match Worker ----------------
def _play_batch_worker(args: tuple) -> dict[str, Any]:
    """Plays a batch of matches in a worker process and returns aggregated win/score stats."""
    matches, seed, collect_details = args
    rng = random.Random(seed)
    broadcaster_ids = list(BROADCASTERS.keys())

    agent_wins: Counter = Counter()
    agent_games: Counter = Counter()
    agent_scores: defaultdict[str, list[int]] = defaultdict(list)
    agent_actions: defaultdict[str, Counter] = defaultdict(Counter)

    bc_wins: Counter = Counter()
    bc_games: Counter = Counter()
    bc_scores: defaultdict[str, list[int]] = defaultdict(list)

    card_played: Counter = Counter()
    card_board: Counter = Counter()
    card_win: Counter = Counter()
    genre_demands: defaultdict[str, list[int]] = defaultdict(list)
    score_comp: Counter = Counter()
    winner_unique_genres: Counter = Counter()
    all_unique_genres: Counter = Counter()
    overwrites_total = 0
    turns_total = 0

    for idx, lineup in enumerate(matches):
        # lineup = list of (agent_key, genome_or_None)  None => HateDrafter anchor!
        n = len(lineup)
        room = GameRoom(f"E{idx}")
        bcs = rng.sample(broadcaster_ids, k=n)
        pid_to_entry: dict[str, tuple[str, dict[str, float] | None]] = {}

        for seat, (akey, genome) in enumerate(lineup):
            p = room.add_player(name=f"P{seat}", is_bot=False, broadcaster_id=bcs[seat])
            pid_to_entry[p.player_id] = (akey, genome)

        room.start_game()

        while room.state.phase != "finished":
            if room.state.phase == "action":
                for pid in list(room.state.player_order):
                    p = room.state.players[pid]
                    if p.pending_action is None:
                        akey, genome = pid_to_entry[pid]
                        if genome is None:
                            sub = choose_hatedrafter_action(room, p, rng)
                        else:
                            sub = choose_genome_action(room, p, genome, rng)

                        agent_actions[akey][sub.action] += 1
                        turns_total += 1
                        if collect_details and sub.action == "play" and sub.card_id is not None:
                            card_played[sub.card_id] += 1
                            if sub.slot_id is not None and p.schedule[sub.slot_id] is not None:
                                overwrites_total += 1
                        try:
                            room.submit_action(pid, sub)
                        except ValueError:
                            room.submit_action(pid, TurnSubmission(action="commercials"))
                        if room.state.phase != "action":
                            break

            elif room.state.phase == "injecting":
                for pid in list(room.state.player_order):
                    p = room.state.players[pid]
                    if p.pending_injection is None and p.pending_success > 0:
                        _akey, genome = pid_to_entry[pid]
                        if genome is None:
                            inj = choose_hatedrafter_injection(room, p)
                        else:
                            inj = choose_genome_injection(room, p, genome)
                        room.submit_injection(pid, inj)
                        if room.state.phase != "injecting":
                            break

            elif room.state.phase == "reveal":
                for pid in list(room.state.player_order):
                    room.ack_reveal(pid)
                    if room.state.phase != "reveal":
                        break

        standings = room.state.final_standings
        winner_id = standings[0]["player_id"]

        if collect_details:
            for gn in GenreId:
                genre_demands[gn.value].append(room.state.stacks[gn].demand_size)

        for s in standings:
            pid = s["player_id"]
            p = room.state.players[pid]
            akey, _ = pid_to_entry[pid]
            is_win = pid == winner_id
            tot = s["total"]

            agent_games[akey] += 1
            if is_win:
                agent_wins[akey] += 1
            agent_scores[akey].append(tot)

            if collect_details:
                bc_games[p.broadcaster_id] += 1
                if is_win:
                    bc_wins[p.broadcaster_id] += 1
                bc_scores[p.broadcaster_id].append(tot)
                bd = s["breakdown"]
                score_comp["base"] += bd.get("base_points", 0)
                score_comp["demand"] += bd.get("demand_points", 0)
                score_comp["diversity"] += bd.get("diversity_points", 0)
                score_comp["bonus"] += bd.get("bonus_points", 0)
                score_comp["cash"] += bd.get("cash_points", 0)
                score_comp["total"] += tot
                ug = len({CARDS_BY_ID[cid].genre for cid in p.played_card_ids()})
                all_unique_genres[ug] += 1
                if is_win:
                    winner_unique_genres[ug] += 1
                for cid in p.played_card_ids():
                    card_board[cid] += 1
                    if is_win:
                        card_win[cid] += 1

    return {
        "agent_wins": dict(agent_wins),
        "agent_games": dict(agent_games),
        "agent_scores": {k: sum(v) for k, v in agent_scores.items()},
        "agent_actions": {k: dict(v) for k, v in agent_actions.items()},
        "bc_wins": dict(bc_wins),
        "bc_games": dict(bc_games),
        "bc_scores": {k: sum(v) for k, v in bc_scores.items()},
        "card_played": dict(card_played),
        "card_board": dict(card_board),
        "card_win": dict(card_win),
        "genre_demands": dict(genre_demands),
        "score_comp": dict(score_comp),
        "winner_unique_genres": dict(winner_unique_genres),
        "all_unique_genres": dict(all_unique_genres),
        "overwrites": overwrites_total,
        "turns": turns_total,
    }


def _run_parallel_matches(pool: ProcessPoolExecutor, matches: list, workers: int, seed: int, collect_details: bool = False) -> dict[str, Any]:
    chunk = max(1, math.ceil(len(matches) / workers))
    tasks = []
    for i in range(0, len(matches), chunk):
        tasks.append((matches[i : i + chunk], seed + i * 17, collect_details))

    merged: dict[str, Any] = {
        "agent_wins": Counter(),
        "agent_games": Counter(),
        "agent_scores": Counter(),
        "agent_actions": defaultdict(Counter),
        "bc_wins": Counter(),
        "bc_games": Counter(),
        "bc_scores": Counter(),
        "card_played": Counter(),
        "card_board": Counter(),
        "card_win": Counter(),
        "genre_demands": defaultdict(list),
        "score_comp": Counter(),
        "winner_unique_genres": Counter(),
        "all_unique_genres": Counter(),
        "overwrites": 0,
        "turns": 0,
    }
    for res in pool.map(_play_batch_worker, tasks):
        merged["agent_wins"].update(res["agent_wins"])
        merged["agent_games"].update(res["agent_games"])
        merged["agent_scores"].update(res["agent_scores"])
        for k, act_d in res["agent_actions"].items():
            merged["agent_actions"][k].update(act_d)
        merged["bc_wins"].update(res["bc_wins"])
        merged["bc_games"].update(res["bc_games"])
        merged["bc_scores"].update(res["bc_scores"])
        merged["card_played"].update(res["card_played"])
        merged["card_board"].update(res["card_board"])
        merged["card_win"].update(res["card_win"])
        for g, vals in res["genre_demands"].items():
            merged["genre_demands"][g].extend(vals)
        merged["score_comp"].update(res["score_comp"])
        merged["winner_unique_genres"].update(res["winner_unique_genres"])
        merged["all_unique_genres"].update(res["all_unique_genres"])
        merged["overwrites"] += res["overwrites"]
        merged["turns"] += res["turns"]
    return merged


def run_evolution(pop_size: int = 36, generations: int = 30, matches_per_gen: int = 900, eval_games: int = 5000, seed: int = 1337) -> dict[str, Any]:
    rng = random.Random(seed)
    workers = max(2, min(10, (os.cpu_count() or 4) - 2))
    t0 = time.perf_counter()

    population: list[dict[str, float]] = [random_genome(rng) for _ in range(pop_size)]
    hall_of_fame: list[dict[str, float]] = []
    gen_history: list[dict[str, Any]] = []

    with ProcessPoolExecutor(max_workers=workers) as pool:
        for gen in range(1, generations + 1):
            matches = []
            # 1. Peer self-play + Hall of Fame tables (3p & 4p)
            for _ in range(matches_per_gen):
                n = rng.choice([3, 4])
                idxs = rng.sample(range(pop_size), k=n)
                lineup = [(f"A{i}", population[i]) for i in idxs]
                # 25% of matches inject a Hall of Fame champion or HateDrafter anchor!
                if hall_of_fame and rng.random() < 0.25:
                    hof_idx = rng.randrange(len(hall_of_fame))
                    lineup[-1] = (f"HOF{hof_idx}", hall_of_fame[hof_idx])
                elif rng.random() < 0.25:
                    lineup[-1] = ("ANCHOR_HATEDRAFTER", None)
                matches.append(lineup)

            res = _run_parallel_matches(pool, matches, workers, seed + gen * 10000, collect_details=False)

            scored = []
            for i in range(pop_size):
                key = f"A{i}"
                games = max(1, res["agent_games"][key])
                wr = res["agent_wins"][key] / games
                avg_sc = res["agent_scores"][key] / games
                # Fitness = Win Rate + slight tiebreak on avg score
                fitness = wr + avg_sc * 1e-5
                scored.append((fitness, wr, avg_sc, i))
            scored.sort(reverse=True)

            anchor_g = max(1, res["agent_games"]["ANCHOR_HATEDRAFTER"])
            anchor_wr = 100.0 * res["agent_wins"]["ANCHOR_HATEDRAFTER"] / anchor_g
            top_wr = 100.0 * scored[0][1]
            avg_pop_wr = 100.0 * statistics.mean(x[1] for x in scored)

            gen_history.append({
                "gen": gen,
                "best_wr": round(top_wr, 2),
                "avg_wr": round(avg_pop_wr, 2),
                "anchor_hatedrafter_wr": round(anchor_wr, 2),
                "best_avg_score": round(scored[0][2], 1),
            })

            if gen % 5 == 0 or gen == 1 or gen == generations:
                print(
                    f"Gen {gen:2d}/{generations} | Best WR={top_wr:5.1f}% | AvgScore={scored[0][2]:5.1f} | "
                    f"HateDrafter Anchor WR={anchor_wr:5.1f}%"
                )

            # Save to Hall of Fame every 4 generations
            if gen % 4 == 0 or gen == generations:
                hall_of_fame.append(dict(population[scored[0][3]]))

            # Elitism + Tournament Selection + Crossover + Decaying Mutation
            elites = [dict(population[idx]) for _, _, _, idx in scored[:6]]
            next_pop = list(elites)
            decay = max(0.35, 1.0 - (gen / generations) * 0.65)

            while len(next_pop) < pop_size:
                # Tournament of size 4
                p1 = max(rng.sample(scored, k=4))[3]
                p2 = max(rng.sample(scored, k=4))[3]
                child = crossover_genomes(population[p1], population[p2], rng)
                child = mutate_genome(child, rng, rate=0.25, sigma_frac=0.14 * decay)
                next_pop.append(child)
            population = next_pop

        # ---------------- Final High-Skill Benchmark ----------------
        # 1. Head-to-head: Top 4 Evolved Champions vs HateDrafter (2,000 matches)
        champions = elites[:4]
        h2h_matches = []
        for _ in range(2000):
            n = rng.choice([2, 3, 4])
            chosen = rng.sample(range(len(champions)), k=n - 1)
            lineup = [(f"CHAMP_{c}", champions[c]) for c in chosen] + [("ANCHOR_HATEDRAFTER", None)]
            rng.shuffle(lineup)
            h2h_matches.append(lineup)
        h2h_res = _run_parallel_matches(pool, h2h_matches, workers, seed + 888888, collect_details=False)

        # 2. Pure Evolved-Champions League (eval_games matches across 2p-5p)
        champ_pool = elites[:6]
        league_matches = []
        for _ in range(eval_games):
            n = rng.choice([2, 3, 4, 5])
            chosen = rng.sample(range(len(champ_pool)), k=n)
            lineup = [(f"C{c}", champ_pool[c]) for c in chosen]
            league_matches.append(lineup)
        league_res = _run_parallel_matches(pool, league_matches, workers, seed + 999999, collect_details=True)

    elapsed = time.perf_counter() - t0

    # Aggregate H2H
    champ_wins = sum(h2h_res["agent_wins"][f"CHAMP_{i}"] for i in range(4))
    champ_games = max(1, sum(h2h_res["agent_games"][f"CHAMP_{i}"] for i in range(4)))
    hd_wins = h2h_res["agent_wins"]["ANCHOR_HATEDRAFTER"]
    hd_games = max(1, h2h_res["agent_games"]["ANCHOR_HATEDRAFTER"])

    # Aggregate Champion Action Mix
    champ_act: Counter = Counter()
    for i in range(6):
        champ_act.update(league_res["agent_actions"][f"C{i}"])
    tot_act = sum(champ_act.values()) or 1

    # Aggregate Broadcasters in High-Skill Meta
    bc_summary = []
    for bid in BROADCASTERS:
        g_cnt = max(1, league_res["bc_games"][bid])
        bc_summary.append({
            "id": bid,
            "name": BROADCASTERS[bid].name,
            "champion": BROADCASTERS[bid].champion,
            "games": g_cnt,
            "win_rate": round(100.0 * league_res["bc_wins"][bid] / g_cnt, 2),
            "avg_score": round(league_res["bc_scores"][bid] / g_cnt, 1),
        })
    bc_summary.sort(key=lambda x: x["win_rate"], reverse=True)

    # Aggregate Cards in High-Skill Meta
    cards_summary = []
    for c in ALL_CARDS:
        eb = league_res["card_board"][c.id]
        cards_summary.append({
            "id": c.id,
            "name": c.name,
            "genre": c.genre.value,
            "age": c.age.value,
            "cost": c.cost,
            "base_success": c.base_success,
            "ability_type": c.ability_type,
            "times_played": league_res["card_played"][c.id],
            "ended_on_board": eb,
            "win_rate": round(100.0 * league_res["card_win"][c.id] / eb, 2) if eb else 0.0,
        })

    # Mean Elite Genome (what the evolved champions converged to!)
    mean_elite_genome = {
        k: round(statistics.mean(e[k] for e in elites), 3) for k in GENE_NAMES
    }
    std_elite_genome = {
        k: round(statistics.stdev(e[k] for e in elites), 3) for k in GENE_NAMES
    }

    genre_summary = []
    for gn in GenreId:
        vals = league_res["genre_demands"][gn.value]
        genre_summary.append({
            "genre": gn.value,
            "name": GENRE_META[gn]["name"],
            "avg_final_demand": round(statistics.mean(vals), 2),
            "median_final_demand": round(statistics.median(vals), 1),
            "max_final_demand": max(vals),
        })
    genre_summary.sort(key=lambda x: x["avg_final_demand"], reverse=True)

    sc_tot = max(1, league_res["score_comp"]["total"])
    score_comp_pct = {
        k: round(100.0 * league_res["score_comp"][k] / sc_tot, 1)
        for k in ("base", "demand", "diversity", "bonus", "cash")
    }
    win_ug_tot = max(1, sum(league_res["winner_unique_genres"].values()))
    win_ug_pct = {
        str(k): round(100.0 * league_res["winner_unique_genres"][k] / win_ug_tot, 1)
        for k in range(1, 6)
    }

    total_simulated = generations * matches_per_gen + 2000 + eval_games
    report = {
        "total_matches_simulated": total_simulated,
        "generations": generations,
        "population_size": pop_size,
        "workers": workers,
        "elapsed_sec": round(elapsed, 2),
        "games_per_sec": round(total_simulated / max(elapsed, 0.001), 1),
        "score_composition_pct": score_comp_pct,
        "winner_unique_genres_pct": win_ug_pct,
        "broadcaster_wr_spread_pp": round(bc_summary[0]["win_rate"] - bc_summary[-1]["win_rate"], 2),
        "gen_history": gen_history,
        "h2h_vs_hatedrafter": {
            "evolved_champ_wr": round(100.0 * champ_wins / champ_games, 2),
            "hatedrafter_wr": round(100.0 * hd_wins / hd_games, 2),
            "evolved_avg_score": round(
                sum(h2h_res["agent_scores"][f"CHAMP_{i}"] for i in range(4)) / champ_games, 1
            ),
            "hatedrafter_avg_score": round(h2h_res["agent_scores"]["ANCHOR_HATEDRAFTER"] / hd_games, 1),
        },
        "evolved_action_mix_pct": {
            "play": round(100.0 * champ_act["play"] / tot_act, 1),
            "draft": round(100.0 * champ_act["draft"] / tot_act, 1),
            "commercials": round(100.0 * champ_act["commercials"] / tot_act, 1),
            "overwrite_rate_of_plays": round(
                100.0 * league_res["overwrites"] / max(1, champ_act["play"]), 1
            ),
        },
        "mean_elite_genome": mean_elite_genome,
        "std_elite_genome": std_elite_genome,
        "best_champion_genome": {k: round(v, 4) for k, v in elites[0].items()},
        "broadcasters": bc_summary,
        "genres": genre_summary,
        "cards_by_winrate": sorted(cards_summary, key=lambda x: x["win_rate"], reverse=True),
        "cards_by_playcount": sorted(cards_summary, key=lambda x: x["times_played"], reverse=True),
    }
    return report


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pop", type=int, default=36)
    parser.add_argument("--gens", type=int, default=30)
    parser.add_argument("--mpg", type=int, default=900)
    parser.add_argument("--eval", type=int, default=5000)
    parser.add_argument("--seed", type=int, default=1337)
    args = parser.parse_args()

    rep = run_evolution(args.pop, args.gens, args.mpg, args.eval, args.seed)

    out_rep = ROOT / "data" / "evolved_meta_report.json"
    out_champ = ROOT / "data" / "evolved_champion.json"
    out_rep.write_text(json.dumps(rep, ensure_ascii=False, indent=2), encoding="utf-8")
    out_champ.write_text(json.dumps(rep["best_champion_genome"], indent=2), encoding="utf-8")

    print(f"\nDONE! {rep['total_matches_simulated']:,} matches in {rep['elapsed_sec']}s ({rep['games_per_sec']} games/sec on {rep['workers']} cores)")
    print("\n=== SCORE COMPOSITION (%) ===")
    print(rep["score_composition_pct"])
    print("\n=== WINNING BOARD UNIQUE GENRES (%) ===")
    print(rep["winner_unique_genres_pct"])
    print(f"\n=== BROADCASTER WR SPREAD: {rep['broadcaster_wr_spread_pp']} pp ===")
    print("\n=== EVOLVED CHAMPIONS vs HAND-CRAFTED HATEDRAFTER (2,000 H2H matches) ===")
    print(rep["h2h_vs_hatedrafter"])
    print("\n=== EVOLVED CHAMPION ACTION MIX ===")
    print(rep["evolved_action_mix_pct"])
    print("\n=== CONVERGED ELITE GENOME (Mean ± Std) ===")
    for k in GENE_NAMES:
        print(f"  {k:<20}: {rep['mean_elite_genome'][k]:>7.3f}  (±{rep['std_elite_genome'][k]:.2f})")
    print("\n=== BROADCASTERS IN EVOLVED HIGH-SKILL META (5,000 matches) ===")
    for b in rep["broadcasters"]:
        print(f"  {b['name']:<8} ({b['champion']:<17}): WR={b['win_rate']:>5.2f}% | Avg={b['avg_score']:>5.1f}")
    print("\n=== GENRE FINAL DEMAND (HIGH-SKILL META) ===")
    for g in rep["genres"]:
        print(f"  {g['name']:<17}: Avg={g['avg_final_demand']:>6.2f} (Med {g['median_final_demand']}, Max {g['max_final_demand']})")
    print("\n=== TOP 10 CARDS (HIGH-SKILL META) ===")
    for c in rep["cards_by_winrate"][:10]:
        print(f"  {c['name']:<22} [{c['genre']:<11} C.E.{c['age']:<2} ${c['cost']} S{c['base_success']} {c['ability_type']:<14}]: WR={c['win_rate']:>5.2f}% | Played={c['times_played']} | Board={c['ended_on_board']}")
    print("\n=== BOTTOM 10 CARDS (HIGH-SKILL META) ===")
    for c in rep["cards_by_winrate"][-10:]:
        print(f"  {c['name']:<22} [{c['genre']:<11} C.E.{c['age']:<2} ${c['cost']} S{c['base_success']} {c['ability_type']:<14}]: WR={c['win_rate']:>5.2f}% | Played={c['times_played']} | Board={c['ended_on_board']}")


if __name__ == "__main__":
    main()
