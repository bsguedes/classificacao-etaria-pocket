"""
Classificação Etária Pocket — Monte Carlo Balance Simulator
Runs thousands of headless bot-vs-bot 10-turn matches across 6 distinct strategies
and 2p-5p table sizes to detect balance issues in broadcasters, cards, genres, and strategies.
"""
from __future__ import annotations

import argparse
import json
import random
import statistics
import sys
import time
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from app.bots import choose_bot_action, choose_bot_injection
from app.catalog import ALL_CARDS, BROADCASTERS, CARDS_BY_ID, GENRE_META
from app.engine import GameRoom
from app.models import (
    GenreId,
    InjectionSubmission,
    PlayerState,
    SLOT_ORDER,
    TurnSubmission,
)

STRATEGIES = [
    "DefaultGreedy",
    "MonoGenrePump",
    "HateDrafter",
    "CommercialsRush",
    "ComboHunter",
    "RandomBaseline",
]


def _playable_options(room: GameRoom, p: PlayerState, use_trump: bool = False) -> list[tuple[int, Any, list]]:
    out = []
    proj_cash = p.cash + (4 if use_trump and not p.trump_used and p.broadcaster_id == "sbt" else 0)
    for cid in p.hand:
        card = CARDS_BY_ID[cid]
        cost = room.effective_card_cost(p, card)
        if proj_cash >= cost:
            slots = room.valid_slots_for_card(p, card, use_trump=use_trump)
            if slots:
                out.append((cid, card, slots))
    return out


def _pick_slot(p: PlayerState, card: Any, valid_slots: list, prefer_empty: bool = True):
    empty = [s for s in valid_slots if p.schedule[s] is None]
    if empty and prefer_empty:
        # Prefer Horário Nobre for Globo, Madrugada for Band, Manhã for morning_bonus
        if p.broadcaster_id == "globo" and SLOT_ORDER[3] in empty:
            return SLOT_ORDER[3]
        if p.broadcaster_id == "band" and SLOT_ORDER[4] in empty:
            return SLOT_ORDER[4]
        if card.ability_type == "morning_bonus" and SLOT_ORDER[0] in empty:
            return SLOT_ORDER[0]
        if card.ability_type == "night_bonus":
            for s in (SLOT_ORDER[3], SLOT_ORDER[4], SLOT_ORDER[2]):
                if s in empty:
                    return s
        return empty[0]
    # Overwrite weakest card only if new card is strictly stronger
    weakest = min(valid_slots, key=lambda s: CARDS_BY_ID[p.schedule[s]].base_success)
    if card.base_success > CARDS_BY_ID[p.schedule[weakest]].base_success:
        return weakest
    return None


def pick_action_for_strategy(room: GameRoom, p: PlayerState, strat: str) -> TurnSubmission:
    if strat == "DefaultGreedy":
        return choose_bot_action(room, p)

    if strat == "RandomBaseline":
        opts = _playable_options(room, p)
        choices: list[TurnSubmission] = [TurnSubmission(action="commercials")]
        for cid, _card, slots in opts:
            choices.append(TurnSubmission(action="play", card_id=cid, slot_id=random.choice(slots)))
        if len(p.hand) < room.state.hand_limit:
            non_empty = [g for g in GenreId if room.state.stacks[g].cards]
            if non_empty:
                choices.append(TurnSubmission(action="draft", genre=random.choice(non_empty)))
        sub = random.choice(choices)
        if not p.trump_used and random.random() < 0.15:
            sub.use_trump = True
            sub.trump_genre = random.choice(list(GenreId))
        return sub

    if strat == "MonoGenrePump":
        owned = [CARDS_BY_ID[cid].genre for cid in p.played_card_ids()]
        if owned:
            target_g = Counter(owned).most_common(1)[0][0]
        else:
            hand_genres = [CARDS_BY_ID[cid].genre for cid in p.hand]
            target_g = Counter(hand_genres).most_common(1)[0][0] if hand_genres else GenreId.AUDITORIO

        opts = _playable_options(room, p)
        best = None
        best_score = -999.0
        for cid, card, slots in opts:
            slot = _pick_slot(p, card, slots)
            if slot is None:
                continue
            sc = (12.0 if card.genre == target_g else 0.0) + card.base_success * 2.5 - card.cost * 0.4
            if sc > best_score:
                best_score = sc
                best = TurnSubmission(action="play", card_id=cid, slot_id=slot)
        if best:
            if not p.trump_used and room.state.turn >= 6:
                best.use_trump = True
                best.trump_genre = target_g if p.broadcaster_id == "globo" else _rival_top_genre(room, p)
            return best
        if len(p.hand) < room.state.hand_limit and room.state.stacks[target_g].cards and p.cash >= 2:
            # Draft a DIFFERENT genre to avoid draining our own stack!
            other = [g for g in GenreId if g != target_g and room.state.stacks[g].cards]
            if other:
                return TurnSubmission(action="draft", genre=random.choice(other))
        return TurnSubmission(action="commercials")

    if strat == "HateDrafter":
        # Actively drain whatever genre rivals have the most shows in, while still filling board
        rival_g = _rival_top_genre(room, p)
        filled = len(p.played_card_ids())
        if (
            filled >= 2
            and len(p.hand) < room.state.hand_limit
            and room.state.stacks[rival_g].cards
            and room.state.turn >= 4
            and random.random() < 0.45
        ):
            sub = TurnSubmission(action="draft", genre=rival_g)
            if not p.trump_used and p.broadcaster_id == "mtv":
                sub.use_trump = True
                sub.trump_genre = rival_g
            return sub
        opts = _playable_options(room, p)
        best = None
        best_score = -999.0
        for cid, card, slots in opts:
            slot = _pick_slot(p, card, slots)
            if slot is None:
                continue
            sc = card.base_success * 2.5 + room.state.stacks[card.genre].demand_size * 0.6 - card.cost
            if sc > best_score:
                best_score = sc
                best = TurnSubmission(action="play", card_id=cid, slot_id=slot)
        if best:
            if not p.trump_used and room.state.turn >= 7:
                best.use_trump = True
                best.trump_genre = rival_g if p.broadcaster_id == "mtv" else _own_top_genre(room, p)
            return best
        return TurnSubmission(action="commercials")

    if strat == "CommercialsRush":
        # Spam commercials turns 1-2 to build huge bankroll, then drop best 3-4$ cards
        if room.state.turn <= 2 and p.cash < 8:
            return TurnSubmission(action="commercials")
        opts = _playable_options(room, p)
        best = None
        best_score = -999.0
        for cid, card, slots in opts:
            slot = _pick_slot(p, card, slots)
            if slot is None:
                continue
            sc = card.base_success * 3.5 + card.cost * 0.8 + room.state.stacks[card.genre].demand_size * 0.5
            if sc > best_score:
                best_score = sc
                best = TurnSubmission(action="play", card_id=cid, slot_id=slot)
        if best:
            if not p.trump_used and room.state.turn >= 4:
                best.use_trump = True
                best.trump_genre = _own_top_genre(room, p)
            return best
        return TurnSubmission(action="commercials")

    if strat == "ComboHunter":
        global_names = {
            CARDS_BY_ID[cid].name
            for pl in room.state.players.values()
            for cid in pl.played_card_ids()
        }
        hand_names = {CARDS_BY_ID[cid].name for cid in p.hand}
        opts = _playable_options(room, p)
        best = None
        best_score = -999.0
        for cid, card, slots in opts:
            slot = _pick_slot(p, card, slots)
            if slot is None:
                continue
            sc = card.base_success * 2.2 + room.state.stacks[card.genre].demand_size * 0.4 - card.cost * 0.4
            if card.ability_type == "combo":
                partner = card.ability_param.get("partner")
                if partner in global_names:
                    sc += 10.0
                elif partner in hand_names:
                    sc += 4.5
            elif card.ability_type in ("piao", "dado", "steal_cash"):
                sc += 3.0
            if sc > best_score:
                best_score = sc
                best = TurnSubmission(action="play", card_id=cid, slot_id=slot)
        if best:
            if not p.trump_used and room.state.turn >= 5:
                best.use_trump = True
                best.trump_genre = _own_top_genre(room, p)
            return best
        if len(p.hand) < room.state.hand_limit and p.cash >= 2:
            non_empty = [g for g in GenreId if room.state.stacks[g].cards]
            if non_empty:
                return TurnSubmission(action="draft", genre=random.choice(non_empty))
        return TurnSubmission(action="commercials")

    return choose_bot_action(room, p)


def pick_injection_for_strategy(room: GameRoom, p: PlayerState, strat: str) -> InjectionSubmission:
    pts = p.pending_success
    if pts <= 0:
        return InjectionSubmission(allocations={})

    if strat == "RandomBaseline":
        alloc: dict[GenreId, int] = defaultdict(int)
        for _ in range(pts):
            alloc[random.choice(list(GenreId))] += 1
        return InjectionSubmission(allocations=dict(alloc))

    if strat in ("MonoGenrePump", "CommercialsRush", "ComboHunter", "HateDrafter"):
        owned = [CARDS_BY_ID[cid].genre for cid in p.played_card_ids()]
        if owned:
            # Put ALL Success into the genre we own the MOST copies of (maximizes N * demand!)
            top_g = Counter(owned).most_common(1)[0][0]
            return InjectionSubmission(allocations={top_g: pts})
        # Before owning any show, pump the genre of our best card in hand
        if p.hand:
            best_c = max((CARDS_BY_ID[cid] for cid in p.hand), key=lambda c: c.base_success)
            return InjectionSubmission(allocations={best_c.genre: pts})
    return choose_bot_injection(room, p)


def _own_top_genre(room: GameRoom, p: PlayerState) -> GenreId:
    owned = [CARDS_BY_ID[cid].genre for cid in p.played_card_ids()]
    if owned:
        return Counter(owned).most_common(1)[0][0]
    return max(GenreId, key=lambda g: room.state.stacks[g].demand_size)


def _rival_top_genre(room: GameRoom, p: PlayerState) -> GenreId:
    counts: Counter = Counter()
    for pl in room.state.players.values():
        if pl.player_id == p.player_id:
            continue
        for cid in pl.played_card_ids():
            counts[CARDS_BY_ID[cid].genre] += 1
    if counts:
        return counts.most_common(1)[0][0]
    return max(GenreId, key=lambda g: room.state.stacks[g].demand_size)


def run_simulation(num_games: int, seed: int = 42) -> dict[str, Any]:
    random.seed(seed)
    t0 = time.perf_counter()

    broadcaster_ids = list(BROADCASTERS.keys())
    bc_stats: dict[str, dict[str, Any]] = {
        b: {"games": 0, "wins": 0, "scores": [], "base": [], "demand": [], "bonus": [], "cash": [], "trump_used": 0}
        for b in broadcaster_ids
    }
    strat_stats: dict[str, dict[str, Any]] = {
        s: {"games": 0, "wins": 0, "scores": [], "slots_filled": [], "actions": Counter()}
        for s in STRATEGIES
    }
    card_stats: dict[int, dict[str, Any]] = {
        c.id: {
            "id": c.id,
            "name": c.name,
            "genre": c.genre.value,
            "age": c.age.value,
            "cost": c.cost,
            "base_success": c.base_success,
            "ability_type": c.ability_type,
            "ended_on_board": 0,
            "winner_board": 0,
            "owner_scores": [],
            "times_played": 0,
        }
        for c in ALL_CARDS
    }
    genre_final_demand: dict[str, list[int]] = {g.value: [] for g in GenreId}
    genre_empty_count: Counter = Counter()
    seat_wins: dict[int, Counter] = {n: Counter() for n in (2, 3, 4, 5)}
    margins_by_n: dict[int, list[int]] = {n: [] for n in (2, 3, 4, 5)}
    score_share = {"base": [], "demand": [], "bonus": [], "cash": []}
    ability_counts = Counter(c.ability_type for c in ALL_CARDS)

    for g_idx in range(num_games):
        n_players = random.choice([2, 3, 4, 5])
        room = GameRoom(f"S{g_idx}")
        chosen_bcs = random.sample(broadcaster_ids, k=n_players)
        chosen_strats = random.sample(STRATEGIES, k=n_players)

        p_strats: dict[str, str] = {}
        seat_map: dict[str, int] = {}
        for seat in range(n_players):
            # Mark is_bot=False so we drive every player via our custom strategy personas!
            p = room.add_player(
                name=f"P{seat}_{chosen_strats[seat]}",
                is_bot=False,
                broadcaster_id=chosen_bcs[seat],
            )
            p_strats[p.player_id] = chosen_strats[seat]
            seat_map[p.player_id] = seat

        room.start_game()

        # Play all 10 turns
        while room.state.phase != "finished":
            if room.state.phase == "action":
                for pid in list(room.state.player_order):
                    p = room.state.players[pid]
                    if p.pending_action is None:
                        sub = pick_action_for_strategy(room, p, p_strats[pid])
                        strat_stats[p_strats[pid]]["actions"][sub.action] += 1
                        if sub.action == "play" and sub.card_id is not None:
                            card_stats[sub.card_id]["times_played"] += 1
                        try:
                            room.submit_action(pid, sub)
                        except ValueError:
                            # Safe fallback if strategy attempted invalid combo
                            room.submit_action(pid, TurnSubmission(action="commercials"))
                        if room.state.phase != "action":
                            break

            elif room.state.phase == "injecting":
                for pid in list(room.state.player_order):
                    p = room.state.players[pid]
                    if p.pending_injection is None and p.pending_success > 0:
                        inj = pick_injection_for_strategy(room, p, p_strats[pid])
                        room.submit_injection(pid, inj)
                        if room.state.phase != "injecting":
                            break

            elif room.state.phase == "reveal":
                for pid in list(room.state.player_order):
                    room.ack_reveal(pid)
                    if room.state.phase != "reveal":
                        break

        # Collect post-game telemetry
        standings = room.state.final_standings
        winner_id = standings[0]["player_id"]
        seat_wins[n_players][seat_map[winner_id]] += 1
        if len(standings) >= 2:
            margins_by_n[n_players].append(standings[0]["total"] - standings[1]["total"])

        for g in GenreId:
            st = room.state.stacks[g]
            genre_final_demand[g.value].append(st.demand_size)
            if len(st.cards) == 0:
                genre_empty_count[g.value] += 1

        for s in standings:
            pid = s["player_id"]
            p = room.state.players[pid]
            bc = p.broadcaster_id
            strat = p_strats[pid]
            is_win = pid == winner_id
            bd = s["breakdown"]
            tot = s["total"]

            bc_stats[bc]["games"] += 1
            bc_stats[bc]["wins"] += 1 if is_win else 0
            bc_stats[bc]["scores"].append(tot)
            bc_stats[bc]["base"].append(bd["base_points"])
            bc_stats[bc]["demand"].append(bd["demand_points"])
            bc_stats[bc]["bonus"].append(bd["bonus_points"])
            bc_stats[bc]["cash"].append(bd["cash_points"])
            bc_stats[bc]["trump_used"] += 1 if p.trump_used else 0

            strat_stats[strat]["games"] += 1
            strat_stats[strat]["wins"] += 1 if is_win else 0
            strat_stats[strat]["scores"].append(tot)
            strat_stats[strat]["slots_filled"].append(len(p.played_card_ids()))

            if tot > 0:
                score_share["base"].append(bd["base_points"] / tot)
                score_share["demand"].append(bd["demand_points"] / tot)
                score_share["bonus"].append(bd["bonus_points"] / tot)
                score_share["cash"].append(bd["cash_points"] / tot)

            for cid in p.played_card_ids():
                card_stats[cid]["ended_on_board"] += 1
                card_stats[cid]["winner_board"] += 1 if is_win else 0
                card_stats[cid]["owner_scores"].append(tot)

    elapsed = time.perf_counter() - t0

    # Aggregate clean summaries
    bc_summary = []
    for bid, d in bc_stats.items():
        g = max(1, d["games"])
        bc_summary.append({
            "id": bid,
            "name": BROADCASTERS[bid].name,
            "champion": BROADCASTERS[bid].champion,
            "games": d["games"],
            "win_rate": round(100.0 * d["wins"] / g, 2),
            "avg_score": round(statistics.mean(d["scores"]), 1),
            "avg_base": round(statistics.mean(d["base"]), 1),
            "avg_demand": round(statistics.mean(d["demand"]), 1),
            "avg_bonus": round(statistics.mean(d["bonus"]), 1),
            "avg_cash": round(statistics.mean(d["cash"]), 1),
            "trump_use_pct": round(100.0 * d["trump_used"] / g, 1),
        })
    bc_summary.sort(key=lambda x: x["win_rate"], reverse=True)

    strat_summary = []
    for sid, d in strat_stats.items():
        g = max(1, d["games"])
        tot_act = sum(d["actions"].values()) or 1
        strat_summary.append({
            "strategy": sid,
            "games": d["games"],
            "win_rate": round(100.0 * d["wins"] / g, 2),
            "avg_score": round(statistics.mean(d["scores"]), 1),
            "avg_slots": round(statistics.mean(d["slots_filled"]), 2),
            "play_pct": round(100.0 * d["actions"]["play"] / tot_act, 1),
            "draft_pct": round(100.0 * d["actions"]["draft"] / tot_act, 1),
            "comm_pct": round(100.0 * d["actions"]["commercials"] / tot_act, 1),
        })
    strat_summary.sort(key=lambda x: x["win_rate"], reverse=True)

    card_summary = []
    for cid, d in card_stats.items():
        eb = d["ended_on_board"]
        card_summary.append({
            "id": cid,
            "name": d["name"],
            "genre": d["genre"],
            "age": d["age"],
            "cost": d["cost"],
            "base_success": d["base_success"],
            "ability_type": d["ability_type"],
            "times_played": d["times_played"],
            "ended_on_board": eb,
            "win_rate": round(100.0 * d["winner_board"] / eb, 2) if eb else 0.0,
            "avg_owner_score": round(statistics.mean(d["owner_scores"]), 1) if eb else 0.0,
        })

    genre_summary = []
    for g in GenreId:
        vals = genre_final_demand[g.value]
        genre_summary.append({
            "genre": g.value,
            "name": GENRE_META[g]["name"],
            "avg_final_demand": round(statistics.mean(vals), 2),
            "median_final_demand": round(statistics.median(vals), 1),
            "max_final_demand": max(vals),
            "empty_deck_pct": round(100.0 * genre_empty_count[g.value] / num_games, 1),
        })
    genre_summary.sort(key=lambda x: x["avg_final_demand"], reverse=True)

    seat_summary = {}
    for n, cnt in seat_wins.items():
        tot = sum(cnt.values()) or 1
        seat_summary[str(n)] = {
            "games": tot,
            "avg_margin": round(statistics.mean(margins_by_n[n]), 1) if margins_by_n[n] else 0.0,
            "seat_win_pcts": [round(100.0 * cnt[i] / tot, 2) for i in range(n)],
        }

    report = {
        "num_games": num_games,
        "elapsed_sec": round(elapsed, 2),
        "games_per_sec": round(num_games / max(elapsed, 0.001), 1),
        "score_composition_pct": {
            k: round(100.0 * statistics.mean(v), 1) for k, v in score_share.items()
        },
        "broadcasters": bc_summary,
        "strategies": strat_summary,
        "genres": genre_summary,
        "seats": seat_summary,
        "cards_by_winrate": sorted(card_summary, key=lambda x: x["win_rate"], reverse=True),
        "cards_by_playcount": sorted(card_summary, key=lambda x: x["times_played"], reverse=True),
        "ability_type_counts": dict(ability_counts),
    }
    return report


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--games", type=int, default=10000)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--out", type=str, default=str(ROOT / "data" / "balance_report.json"))
    args = parser.parse_args()

    rep = run_simulation(args.games, args.seed)
    Path(args.out).write_text(json.dumps(rep, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Simulated {rep['num_games']} matches in {rep['elapsed_sec']}s ({rep['games_per_sec']} games/sec)")
    print("\n=== SCORE COMPOSITION (% of final IBOPE) ===")
    print(rep["score_composition_pct"])
    print("\n=== BROADCASTERS ===")
    for b in rep["broadcasters"]:
        print(f"  {b['name']:<8} ({b['champion']:<17}): WR={b['win_rate']:>5.2f}% | Avg={b['avg_score']:>5.1f} (Base {b['avg_base']}, Dem {b['avg_demand']}, Bon {b['avg_bonus']}, $ {b['avg_cash']}) | Trump={b['trump_use_pct']}%")
    print("\n=== STRATEGIES ===")
    for s in rep["strategies"]:
        print(f"  {s['strategy']:<16}: WR={s['win_rate']:>5.2f}% | Avg={s['avg_score']:>5.1f} | Slots={s['avg_slots']} | Play {s['play_pct']}% Draft {s['draft_pct']}% Comm {s['comm_pct']}%")
    print("\n=== GENRE FINAL DEMAND ===")
    for g in rep["genres"]:
        print(f"  {g['name']:<17}: Avg={g['avg_final_demand']:>5.2f} (Med {g['median_final_demand']}, Max {g['max_final_demand']}) | EmptyDeck={g['empty_deck_pct']}%")
    print("\n=== TOP 10 CARDS BY WIN RATE ===")
    for c in rep["cards_by_winrate"][:10]:
        print(f"  {c['name']:<22} [{c['genre']:<11} C.E.{c['age']:<2} ${c['cost']} ⭐{c['base_success']} {c['ability_type']:<14}]: WR={c['win_rate']:>5.2f}% | Played={c['times_played']} | Board={c['ended_on_board']} | AvgOwner={c['avg_owner_score']}")
    print("\n=== BOTTOM 10 CARDS BY WIN RATE ===")
    for c in rep["cards_by_winrate"][-10:]:
        print(f"  {c['name']:<22} [{c['genre']:<11} C.E.{c['age']:<2} ${c['cost']} ⭐{c['base_success']} {c['ability_type']:<14}]: WR={c['win_rate']:>5.2f}% | Played={c['times_played']} | Board={c['ended_on_board']} | AvgOwner={c['avg_owner_score']}")
    print("\n=== SEAT ORDER BIAS ===")
    for n, s in rep["seats"].items():
        print(f"  {n}P ({s['games']} games, avg margin {s['avg_margin']}): {s['seat_win_pcts']}")


if __name__ == "__main__":
    main()
