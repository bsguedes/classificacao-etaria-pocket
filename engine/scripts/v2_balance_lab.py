"""Multi-core Evolutionary Self-Play & Statistical Balance Lab for CE Pocket v2."""
from __future__ import annotations

import collections
import concurrent.futures
import json
import math
import os
import random
import statistics
import sys
import time
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Any

ENGINE_ROOT = Path(__file__).resolve().parent.parent
if str(ENGINE_ROOT) not in sys.path:
    sys.path.insert(0, str(ENGINE_ROOT))

from ce_engine import (
    ALL_CARDS,
    BOT_PROFILES,
    BROADCASTERS,
    CARDS_BY_ID,
    DraftSubmission,
    GameRoom,
    GenreId,
    INDEPENDENT_SHOWS,
    PlayerState,
    SLOT_META,
    SLOT_ORDER,
    SlotId,
    TurnSubmission,
    card_param,
    demand_multiplier,
    slot_matches_timeslot,
)


@dataclass
class BotGenome:
    """Parameterized v2 strategy genome evolved via self-play."""

    draft_demand_w: float = 1.25
    draft_hate_w: float = 1.1
    draft_affinity_w: float = 2.0
    play_base_w: float = 1.0
    play_cost_w: float = 1.15
    play_cap_exp: float = 1.0
    replace_comm_bonus: float = 9.0
    replace_gain_min: float = 4.0
    w_evergreen: float = 4.5
    w_combo: float = 5.5
    w_steal_share: float = 5.0
    w_merchan: float = 4.0
    w_lead_in: float = 3.5
    w_discard_roll: float = 3.0
    rent_broke_mult: float = 2.2
    rent_normal_mult: float = 0.65
    keep_late_bonus: float = 3.0
    trump_min_turn: int = 5
    noise: float = 0.6
    profile_id: str = "equilibrado"
    profile_name: str = "Estrategista Equilibrado"

    @classmethod
    def from_profile(cls, prof: dict[str, Any]) -> BotGenome:
        p = prof.get("params") or {}
        base = cls()
        kw: dict[str, Any] = {
            "profile_id": str(prof.get("id", "custom")),
            "profile_name": str(prof.get("name", prof.get("id", "Custom"))),
        }
        for field_name in asdict(base):
            if field_name in ("profile_id", "profile_name"):
                continue
            if field_name in p:
                kw[field_name] = int(p[field_name]) if field_name == "trump_min_turn" else float(p[field_name])
        return cls(**kw)

    def mutate(self, rng: random.Random, rate: float = 0.35) -> BotGenome:
        d = asdict(self)
        for k, v in d.items():
            if k in ("profile_id", "profile_name"):
                continue
            if rng.random() < rate:
                if k == "trump_min_turn":
                    d[k] = max(2, min(9, int(v) + rng.choice([-2, -1, 1, 2])))
                else:
                    d[k] = round(max(0.05, float(v) * rng.uniform(0.75, 1.3)), 3)
        return BotGenome(**d)

    def crossover(self, other: BotGenome, rng: random.Random) -> BotGenome:
        d1, d2 = asdict(self), asdict(other)
        child = {k: (d1[k] if rng.random() < 0.5 else d2[k]) for k in d1}
        return BotGenome(**child)


def genome_choose_draft(room: GameRoom, bot: PlayerState, g: BotGenome, rng: random.Random) -> DraftSubmission:
    best_genre = GenreId.AUDITORIO
    best_score = -1e9
    for gn in GenreId:
        st = room.state.stacks[gn]
        if not st.cards:
            sc = -15.0 + rng.random() * 0.2
        else:
            sc = demand_multiplier(st.demand_size) * 2.2 + st.demand_size * g.draft_demand_w * 0.4 + rng.random() * 0.8
            if bot.broadcaster_id == "record" and gn in (GenreId.DRAMATURGIA, GenreId.INFANTIL):
                sc += g.draft_affinity_w
            elif bot.broadcaster_id == "cultura" and gn == GenreId.JORNALISMO:
                sc += g.draft_affinity_w
            elif bot.broadcaster_id == "sbt" and gn in (GenreId.AUDITORIO, GenreId.INFANTIL):
                sc += g.draft_affinity_w * 0.8
            rival_cnt = sum(
                1
                for pl in room.state.players.values()
                if pl.player_id != bot.player_id
                for cid in pl.played_card_ids()
                if CARDS_BY_ID[cid].genre == gn
            )
            if rival_cnt >= 2 and st.demand_size >= 6:
                sc += g.draft_hate_w * rival_cnt
        if sc > best_score:
            best_score = sc
            best_genre = gn
    return DraftSubmission(genre=best_genre)


def genome_choose_action(room: GameRoom, bot: PlayerState, g: BotGenome, rng: random.Random) -> TurnSubmission:
    turn = room.state.turn
    rem_turns = max(1, room.state.max_turns - turn + 1)
    best_score = -1e9
    best_sub = TurnSubmission(action="keep")

    global_names = {
        CARDS_BY_ID[cid].name
        for pl in room.state.players.values()
        for cid in pl.played_card_ids()
    }
    owned_genres = [CARDS_BY_ID[cid].genre for cid in bot.played_card_ids()]

    # 1. Play cards from hand
    for cid in bot.hand:
        card = CARDS_BY_ID[cid]
        cost = room.effective_card_cost(bot, card)
        can_norm = bot.cash >= cost
        can_sbt = not bot.trump_used and bot.broadcaster_id == "sbt" and (bot.cash + 5) >= cost
        if not can_norm and not can_sbt:
            continue
        use_trump_cash = (not can_norm) and can_sbt

        # Check normal slots (and Record trump if needed)
        valid_slots = room.valid_slots_for_card(bot, card, use_trump=False)
        for slot in valid_slots:
            se = bot.schedule[slot]
            if se.contract_left > 0 and card.ability_type != "break_contract":
                continue

            cap_w = (SLOT_META[slot]["ibope_cap"] / 20.0) ** g.play_cap_exp
            mult = demand_multiplier(room.state.stacks[card.genre].demand_size)
            ab = card.ability_type

            ab_bonus = 0.0
            if ab == "evergreen":
                ab_bonus += g.w_evergreen * min(4, rem_turns - 1) * 0.45
            elif ab == "combo":
                partner = card.ability_param.get("partner")
                if partner and partner in global_names:
                    ab_bonus += g.w_combo * 2.2
            elif ab == "steal_share":
                ab_bonus += g.w_steal_share
            elif ab in ("merchan", "cash"):
                ab_bonus += g.w_merchan * (0.8 if turn <= 6 else 0.2)
            elif ab == "prev_slot_bonus":
                s_idx = SLOT_ORDER.index(slot)
                if s_idx > 0 and bot.schedule[SLOT_ORDER[s_idx - 1]].kind == "attraction":
                    ab_bonus += g.w_lead_in * 1.6
            elif ab in ("piao", "dado"):
                ab_bonus += g.w_discard_roll * (1.3 if bot.broadcaster_id == "sbt" else 1.0)
            elif ab == "timeslot_bonus":
                ts_key = str(card_param(card, "timeslot", "noite_nobre_madrugada"))
                if slot_matches_timeslot(slot.value, ts_key):
                    ab_bonus += int(card_param(card, "audience_bonus", 8)) * 0.75
            elif ab == "bonus_genre_count":
                ab_bonus += 3.0 * owned_genres.count(card.genre)
            elif ab == "break_contract" and se.contract_left > 0:
                ab_bonus += 8.0

            if bot.broadcaster_id == "globo" and slot == SlotId.HORARIO_NOBRE:
                ab_bonus += 6.0
            elif bot.broadcaster_id == "band" and slot == SlotId.MADRUGADA:
                ab_bonus += 6.0
            elif bot.broadcaster_id == "mtv" and card.age.value in ("14", "16", "18"):
                ab_bonus += 5.0
            elif bot.broadcaster_id == "record" and card.age.value == "L":
                ab_bonus += 3.5
            elif bot.broadcaster_id == "cultura" and slot in (SlotId.MANHA, SlotId.TARDE) and (
                card.age.value == "L" or card.genre == GenreId.JORNALISMO
            ):
                ab_bonus += 5.0

            new_val = (card.base_success * mult * g.play_base_w + ab_bonus) * cap_w
            if card.is_intern:
                new_val -= 8.0

            if se.kind == "commercial":
                delta_val = new_val + g.replace_comm_bonus - cost * g.play_cost_w
            elif se.kind == "indie":
                delta_val = new_val + g.replace_comm_bonus * 0.8 - cost * g.play_cost_w
            elif se.kind == "attraction" and se.card_id is not None:
                old_c = CARDS_BY_ID[se.card_id]
                old_m = demand_multiplier(room.state.stacks[old_c.genre].demand_size)
                old_val = (old_c.base_success * old_m * g.play_base_w) * cap_w
                if new_val - old_val < g.replace_gain_min:
                    continue
                delta_val = (new_val - old_val) - cost * g.play_cost_w
            else:
                delta_val = new_val - cost * g.play_cost_w

            delta_val += rng.random() * 0.4
            if delta_val > best_score:
                best_score = delta_val
                best_sub = TurnSubmission(
                    action="play", card_id=cid, slot_id=slot, use_trump=use_trump_cash
                )

    # 2. Rent a Time Slot (Produção Independente)
    free_slots = [s for s in SLOT_ORDER if bot.schedule[s].contract_left == 0]
    if bot.indie_offers and free_slots and turn <= 8:
        comm_slots = [s for s in free_slots if bot.schedule[s].kind == "commercial"]
        target_slots = comm_slots if comm_slots else free_slots
        for iid in bot.indie_offers:
            ind = INDEPENDENT_SHOWS.get(iid)
            if not ind:
                continue
            for slot in target_slots:
                rb = SLOT_META[slot]["rent_bonus"]
                cash_val = ind.upfront_cash + rb + ind.per_turn_cash * min(2.0, rem_turns * 0.5)
                mult = g.rent_broke_mult if bot.cash <= 3 else g.rent_normal_mult
                sc = cash_val * mult
                if bot.broadcaster_id == "redetv":
                    sc += 7.0
                if bot.schedule[slot].kind == "attraction":
                    sc -= 16.0
                if slot == SlotId.HORARIO_NOBRE and bot.cash >= 4:
                    sc -= 6.0
                if turn >= 7:
                    sc -= 8.0
                sc += rng.random() * 0.4
                if sc > best_score:
                    best_score = sc
                    best_sub = TurnSubmission(action="rent", indie_id=iid, slot_id=slot)

    # 3. Keep Schedule
    filled = len(bot.played_card_ids())
    keep_sc = 1.0
    if filled >= 4 and turn >= 7:
        keep_sc = g.keep_late_bonus * (2.2 if bot.broadcaster_id == "cultura" else 0.7)
    if keep_sc > best_score:
        best_score = keep_sc
        best_sub = TurnSubmission(action="keep")

    # 4. Strategic Trump Firing
    if not bot.trump_used and not best_sub.use_trump and turn >= g.trump_min_turn:
        fire = (turn >= 8) or (rng.random() < 0.35)
        if fire:
            best_sub.use_trump = True
            fav = (
                max(set(owned_genres), key=lambda x: owned_genres.count(x))
                if owned_genres
                else max(GenreId, key=lambda x: room.state.stacks[x].demand_size)
            )
            best_sub.trump_genre = fav
            if bot.broadcaster_id == "mtv":
                rival_cnts = {gn: 0 for gn in GenreId}
                for pl in room.state.players.values():
                    if pl.player_id != bot.player_id:
                        for cid in pl.played_card_ids():
                            rival_cnts[CARDS_BY_ID[cid].genre] += 1
                best_sub.trump_genre = max(GenreId, key=lambda x: (rival_cnts[x], room.state.stacks[x].demand_size))
            elif bot.broadcaster_id == "cultura":
                others = [gn for gn in GenreId if gn != fav]
                best_sub.trump_genre_2 = max(others, key=lambda x: room.state.stacks[x].demand_size)

    return best_sub


def play_single_match(
    broadcasters_in_match: list[str],
    genomes: list[BotGenome],
    seed: int,
) -> dict[str, Any]:
    rng = random.Random(seed)
    random.seed(seed)

    room = GameRoom("SIM")
    room.state.max_turns = 10
    pids: list[str] = []
    # Use human players (is_bot=False) so we drive them via our evolved BotGenomes cleanly!
    for i, bid in enumerate(broadcasters_in_match):
        p = room.add_player(f"P{i+1}", is_bot=False, broadcaster_id=bid)
        pids.append(p.player_id)
    room.start_game()

    gmap = {pids[i]: genomes[i] for i in range(len(pids))}
    ibope_curve: list[int] = []
    action_counts = collections.Counter()
    indie_picks: list[tuple[str, str]] = []  # (pid, indie_id)
    interns_drawn = 0
    cards_played_by_pid: dict[str, set[int]] = {pid: set() for pid in pids}

    for _ in range(10):
        # Phase 1: Draft
        for pid in pids:
            p = room.state.players[pid]
            dsub = genome_choose_draft(room, p, gmap[pid], rng)
            room.submit_draft(pid, dsub)
        for dr in room.state.last_draft_results:
            if dr.get("was_intern"):
                interns_drawn += 1

        # Phase 2: Action
        for pid in pids:
            p = room.state.players[pid]
            asub = genome_choose_action(room, p, gmap[pid], rng)
            action_counts[asub.action] += 1
            if asub.action == "rent" and asub.indie_id:
                indie_picks.append((pid, asub.indie_id))
            if asub.action == "play" and asub.card_id is not None:
                cards_played_by_pid[pid].add(asub.card_id)
            room.submit_action(pid, asub)

        ibope_curve.append(room.state.last_ibope_summary.get("total_distributed", 0))
        for pid in pids:
            room.ack_reveal(pid)

    standings = room.state.final_standings
    winner_pid = standings[0]["player_id"]
    results_by_pid = {s["player_id"]: s for s in standings}

    return {
        "n_players": len(pids),
        "winner_pid": winner_pid,
        "winner_bid": results_by_pid[winner_pid]["broadcaster"]["id"],
        "players": [
            {
                "pid": pid,
                "bid": results_by_pid[pid]["broadcaster"]["id"],
                "profile_id": gmap[pid].profile_id,
                "profile_name": gmap[pid].profile_name,
                "total": results_by_pid[pid]["total"],
                "rank": results_by_pid[pid]["rank"],
                "cash": results_by_pid[pid]["cash"],
                "won": pid == winner_pid,
                "played_cards": list(cards_played_by_pid[pid]),
            }
            for pid in pids
        ],
        "ibope_curve": ibope_curve,
        "action_counts": dict(action_counts),
        "indie_picks": [(results_by_pid[pid]["player_id"] == winner_pid, iid) for pid, iid in indie_picks],
        "interns_drawn": interns_drawn,
    }


def _worker_batch(args: tuple[list[tuple[list[str], int]], list[dict[str, Any]]]) -> list[dict[str, Any]]:
    match_specs, genome_dicts = args
    genomes_pool = [BotGenome(**gd) for gd in genome_dicts]
    out = []
    for bids, seed in match_specs:
        rng = random.Random(seed ^ 0x5A5A5A)
        gs = [rng.choice(genomes_pool) for _ in bids]
        out.append(play_single_match(bids, gs, seed))
    return out


def evolve_strong_genomes(n_gens: int = 4, pop_size: int = 12, games_per_eval: int = 24) -> list[BotGenome]:
    """Quick evolutionary self-play to discover strong v2 bot genomes before benchmarking."""
    rng = random.Random(42)
    pop = [BotGenome()] + [BotGenome().mutate(rng, rate=0.5) for _ in range(pop_size - 1)]
    all_bids = list(BROADCASTERS.keys())

    for gen in range(n_gens):
        wins = [0.0] * len(pop)
        scores = [0.0] * len(pop)
        played = [0] * len(pop)
        for m in range(games_per_eval * len(pop) // 3):
            idxs = rng.sample(range(len(pop)), 3)
            bids = rng.sample(all_bids, 3)
            res = play_single_match(bids, [pop[i] for i in idxs], seed=10000 + gen * 1000 + m)
            for k, pl in enumerate(res["players"]):
                idx = idxs[k]
                played[idx] += 1
                scores[idx] += pl["total"]
                if pl["won"]:
                    wins[idx] += 1.0
        ranked = sorted(
            range(len(pop)),
            key=lambda i: (wins[i] / max(1, played[i]), scores[i] / max(1, played[i])),
            reverse=True,
        )
        elites = [pop[i] for i in ranked[:4]]
        next_pop = list(elites)
        while len(next_pop) < pop_size:
            p1, p2 = rng.sample(elites, 2)
            next_pop.append(p1.crossover(p2, rng).mutate(rng, rate=0.35))
        pop = next_pop
    return pop[:4]


def run_benchmark(n_games: int = 2100, workers: int | None = None, evolve: bool = True) -> dict[str, Any]:
    t0 = time.time()
    if evolve:
        genomes = evolve_strong_genomes()
    else:
        sim_profs = [bp for bp in BOT_PROFILES if bp.get("use_in_sim", True)] or BOT_PROFILES
        genomes = [BotGenome.from_profile(bp) for bp in sim_profs] if sim_profs else [BotGenome()]
    genome_dicts = [asdict(g) for g in genomes]

    all_bids = list(BROADCASTERS.keys())
    rng = random.Random(202612)
    specs: list[tuple[list[str], int]] = []
    # Mix of 3P (50%), 4P (35%), 2P (15%) with balanced broadcaster appearances
    for i in range(n_games):
        r = i % 20
        n_p = 3 if r < 10 else (4 if r < 17 else 2)
        # Rotate starting index to ensure uniform broadcaster exposure
        offset = (i * 3) % len(all_bids)
        rotated = all_bids[offset:] + all_bids[:offset]
        rng.shuffle(rotated)
        bids = rotated[:n_p]
        specs.append((bids, 900000 + i))

    n_workers = workers or max(1, min(8, (os.cpu_count() or 4)))
    chunks = [specs[i::n_workers] for i in range(n_workers)]

    all_results: list[dict[str, Any]] = []
    with concurrent.futures.ProcessPoolExecutor(max_workers=n_workers) as pool:
        for batch in pool.map(_worker_batch, [(ch, genome_dicts) for ch in chunks]):
            all_results.extend(batch)

    # Aggregate Broadcaster stats (using expected win rate = 1/n_p so 2P/3P/4P normalize cleanly!)
    b_stats: dict[str, dict[str, float]] = {
        bid: {"games": 0, "wins": 0.0, "exp_wins": 0.0, "ibope": 0.0, "cash": 0.0}
        for bid in all_bids
    }
    card_stats: dict[int, dict[str, float]] = {
        c.id: {"plays": 0, "wins": 0.0, "exp_wins": 0.0} for c in ALL_CARDS
    }
    ab_stats: dict[str, dict[str, float]] = collections.defaultdict(
        lambda: {"plays": 0, "wins": 0.0, "exp_wins": 0.0}
    )
    indie_stats: dict[str, dict[str, float]] = {
        iid: {"picks": 0, "wins": 0.0, "exp_wins": 0.0} for iid in INDEPENDENT_SHOWS
    }
    prof_stats: dict[str, dict[str, Any]] = {}
    curve_sum = [0.0] * 10
    act_totals = collections.Counter()
    interns_total = 0

    for res in all_results:
        n_p = res["n_players"]
        exp_w = 1.0 / n_p
        for idx, v in enumerate(res["ibope_curve"]):
            curve_sum[idx] += v
        act_totals.update(res["action_counts"])
        interns_total += res["interns_drawn"]

        for pl in res["players"]:
            bs = b_stats[pl["bid"]]
            bs["games"] += 1
            bs["wins"] += 1.0 if pl["won"] else 0.0
            bs["exp_wins"] += exp_w
            bs["ibope"] += pl["total"]
            bs["cash"] += pl["cash"]

            pr_id = pl.get("profile_id", "default")
            if pr_id not in prof_stats:
                prof_stats[pr_id] = {
                    "id": pr_id,
                    "name": pl.get("profile_name", pr_id),
                    "games": 0,
                    "wins": 0.0,
                    "exp_wins": 0.0,
                    "ibope": 0.0,
                }
            ps = prof_stats[pr_id]
            ps["games"] += 1
            ps["wins"] += 1.0 if pl["won"] else 0.0
            ps["exp_wins"] += exp_w
            ps["ibope"] += pl["total"]

            for cid in pl["played_cards"]:
                if cid in card_stats:
                    cs = card_stats[cid]
                    cs["plays"] += 1
                    cs["wins"] += 1.0 if pl["won"] else 0.0
                    cs["exp_wins"] += exp_w

                    ab = CARDS_BY_ID[cid].ability_type
                    ab_stats[ab]["plays"] += 1
                    ab_stats[ab]["wins"] += 1.0 if pl["won"] else 0.0
                    ab_stats[ab]["exp_wins"] += exp_w

        for won, iid in res["indie_picks"]:
            if iid in indie_stats:
                indie_stats[iid]["picks"] += 1
                indie_stats[iid]["wins"] += 1.0 if won else 0.0
                indie_stats[iid]["exp_wins"] += exp_w

    b_summary = []
    for bid, st in b_stats.items():
        g = max(1, st["games"])
        wr = 100.0 * st["wins"] / g
        exp_wr = 100.0 * st["exp_wins"] / g
        parity_idx = round(100.0 * st["wins"] / max(1e-6, st["exp_wins"]), 1)  # 100.0 = perfect parity!
        b_summary.append(
            {
                "id": bid,
                "name": BROADCASTERS[bid].name,
                "starting_cash": BROADCASTERS[bid].starting_cash,
                "games": int(st["games"]),
                "win_rate": round(wr, 2),
                "expected_wr": round(exp_wr, 2),
                "wr_delta": round(wr - exp_wr, 2),
                "parity_idx": parity_idx,
                "avg_ibope": round(st["ibope"] / g, 1),
                "avg_end_cash": round(st["cash"] / g, 2),
            }
        )
    b_summary.sort(key=lambda x: x["parity_idx"], reverse=True)

    ab_summary = []
    for ab, st in ab_stats.items():
        if st["plays"] < 20:
            continue
        wr = 100.0 * st["wins"] / st["plays"]
        exp_wr = 100.0 * st["exp_wins"] / st["plays"]
        ab_summary.append(
            {
                "ability": ab,
                "plays": int(st["plays"]),
                "win_rate": round(wr, 2),
                "wr_delta": round(wr - exp_wr, 2),
                "parity_idx": round(100.0 * st["wins"] / max(1e-6, st["exp_wins"]), 1),
            }
        )
    ab_summary.sort(key=lambda x: x["wr_delta"], reverse=True)

    card_summary = []
    for c in ALL_CARDS:
        st = card_stats[c.id]
        if st["plays"] < 15:
            continue
        wr = 100.0 * st["wins"] / st["plays"]
        exp_wr = 100.0 * st["exp_wins"] / st["plays"]
        card_summary.append(
            {
                "id": c.id,
                "name": c.name,
                "genre": c.genre.value,
                "cost": c.cost,
                "base": c.base_success,
                "age": c.age.value,
                "ability": c.ability_type,
                "plays": int(st["plays"]),
                "win_rate": round(wr, 2),
                "wr_delta": round(wr - exp_wr, 2),
            }
        )
    card_summary.sort(key=lambda x: x["wr_delta"], reverse=True)

    indie_summary = []
    for iid, st in indie_stats.items():
        picks = int(st["picks"])
        if picks == 0:
            indie_summary.append({"id": iid, "name": INDEPENDENT_SHOWS[iid].name, "picks": 0, "wr_delta": 0.0})
            continue
        wr = 100.0 * st["wins"] / picks
        exp_wr = 100.0 * st["exp_wins"] / picks
        indie_summary.append(
            {
                "id": iid,
                "name": INDEPENDENT_SHOWS[iid].name,
                "picks": picks,
                "win_rate": round(wr, 2),
                "wr_delta": round(wr - exp_wr, 2),
            }
        )
    indie_summary.sort(key=lambda x: x["wr_delta"], reverse=True)

    prof_summary = []
    for ps in prof_stats.values():
        g = max(1, ps["games"])
        wr = 100.0 * ps["wins"] / g
        exp_wr = 100.0 * ps["exp_wins"] / g
        prof_summary.append(
            {
                "id": ps["id"],
                "name": ps["name"],
                "games": int(ps["games"]),
                "win_rate": round(wr, 2),
                "wr_delta": round(wr - exp_wr, 2),
                "parity_idx": round(100.0 * ps["wins"] / max(1e-6, ps["exp_wins"]), 1),
                "avg_ibope": round(ps["ibope"] / g, 1),
            }
        )
    prof_summary.sort(key=lambda x: x["parity_idx"], reverse=True)

    spread_delta = round(b_summary[0]["wr_delta"] - b_summary[-1]["wr_delta"], 2)
    return {
        "n_games": n_games,
        "elapsed_s": round(time.time() - t0, 1),
        "broadcaster_spread_pp": spread_delta,
        "broadcasters": b_summary,
        "bot_profiles": prof_summary,
        "abilities": ab_summary,
        "top_cards": card_summary[:12],
        "bottom_cards": list(reversed(card_summary[-12:])),
        "indies": indie_summary,
        "ibope_curve": [round(v / n_games, 1) for v in curve_sum],
        "actions": dict(act_totals),
        "avg_rents_per_game": round(act_totals.get("rent", 0) / n_games, 2),
        "avg_keeps_per_game": round(act_totals.get("keep", 0) / n_games, 2),
        "avg_interns_per_game": round(interns_total / n_games, 2),
        "top_genome": asdict(genomes[0]),
    }


if __name__ == "__main__":
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 2100
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    rep = run_benchmark(n_games=n, evolve=True)
    if out_path:
        out_path.write_text(json.dumps(rep, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"=== V2 BALANCE BENCHMARK ({rep['n_games']} games in {rep['elapsed_s']}s) ===")
    print(f"Broadcaster WR-Delta Spread: {rep['broadcaster_spread_pp']} pp")
    print("IBOPE R1->R10:", rep["ibope_curve"])
    print(f"Actions: {rep['actions']} | Rents/gm: {rep['avg_rents_per_game']} | Keeps/gm: {rep['avg_keeps_per_game']} | Interns/gm: {rep['avg_interns_per_game']}")
    print("\n-- BROADCASTERS --")
    for b in rep["broadcasters"]:
        print(f"  {b['name']:11s} (cash {b['starting_cash']}): WR {b['win_rate']:5.1f}% (delta {b['wr_delta']:+5.2f} pp, idx {b['parity_idx']:5.1f}) | avg IBOPE {b['avg_ibope']:5.1f} | end cash {b['avg_end_cash']:4.2f}")
    print("\n-- ABILITIES (Top & Bottom) --")
    for a in rep["abilities"][:6] + [{"ability": "---", "plays": 0, "win_rate": 0, "wr_delta": 0, "parity_idx": 0}] + rep["abilities"][-6:]:
        if a["ability"] == "---":
            print("  ...")
        else:
            print(f"  {a['ability']:21s}: plays={a['plays']:4d} | WR {a['win_rate']:5.1f}% (delta {a['wr_delta']:+5.2f} pp)")
    print("\n-- TOP 8 CARDS --")
    for c in rep["top_cards"][:8]:
        print(f"  #{c['id']:3d} {c['name']:24s} ({c['ability']:16s}, C{c['cost']}/B{c['base']}/{c['age']:2s}): plays={c['plays']:3d}, delta {c['wr_delta']:+5.2f} pp")
    print("\n-- BOTTOM 8 CARDS --")
    for c in rep["bottom_cards"][:8]:
        print(f"  #{c['id']:3d} {c['name']:24s} ({c['ability']:16s}, C{c['cost']}/B{c['base']}/{c['age']:2s}): plays={c['plays']:3d}, delta {c['wr_delta']:+5.2f} pp")
    print("\n-- INDEPENDENT SHOWS --")
    for ind in rep["indies"]:
        print(f"  {ind['name']:28s}: picks={ind['picks']:4d}, delta {ind['wr_delta']:+5.2f} pp")
