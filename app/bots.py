from __future__ import annotations

import random
from typing import TYPE_CHECKING

from .catalog import CARDS_BY_ID, INDEPENDENT_SHOWS
from .models import (
    DraftSubmission,
    GenreId,
    PlayerState,
    SLOT_META,
    SLOT_ORDER,
    SlotId,
    TurnSubmission,
)

if TYPE_CHECKING:
    from .engine import GameRoom


def choose_bot_draft(room: GameRoom, bot: PlayerState) -> DraftSubmission:
    """Pick a genre stack to hire a talent from (for free, no hand limit)."""
    best_g = max(
        GenreId,
        key=lambda g: _score_draft_genre(room, bot, g),
    )
    return DraftSubmission(genre=best_g)


def _score_draft_genre(room: GameRoom, bot: PlayerState, g: GenreId) -> float:
    st = room.state.stacks[g]
    if not st.cards:
        return -5.0 + random.random() * 0.2
    score = st.demand_size * 1.15 + random.random() * 1.8
    # Broadcaster affinities
    if bot.broadcaster_id == "record" and g in (GenreId.DRAMATURGIA, GenreId.INFANTIL):
        score += 2.2
    if bot.broadcaster_id == "cultura" and g == GenreId.JORNALISMO:
        score += 2.2
    if bot.broadcaster_id == "sbt" and g in (GenreId.AUDITORIO, GenreId.INFANTIL):
        score += 1.6
    # Hate-drafting rival's dominant genre if it's high demand
    rival_count = sum(
        1
        for pl in room.state.players.values()
        if pl.player_id != bot.player_id
        for cid in pl.played_card_ids()
        if CARDS_BY_ID[cid].genre == g
    )
    if rival_count >= 2 and st.demand_size >= 7:
        score += 1.4
    return score


def choose_bot_action(room: GameRoom, bot: PlayerState) -> TurnSubmission:
    """Pick a smart simultaneous Action (play attraction, rent slot, or keep schedule)."""
    candidates: list[tuple[float, TurnSubmission]] = []
    turn = room.state.turn

    # 1. Evaluate playing each card in hand into each valid slot
    for cid in bot.hand:
        card = CARDS_BY_ID[cid]
        cost = room.effective_card_cost(bot, card)
        can_afford_normal = bot.cash >= cost
        can_afford_sbt_trump = (
            not bot.trump_used and bot.broadcaster_id == "sbt" and (bot.cash + 5) >= cost
        )
        if not can_afford_normal and not can_afford_sbt_trump:
            continue

        use_trump_for_cash = not can_afford_normal and can_afford_sbt_trump
        valid_slots = room.valid_slots_for_card(bot, card, use_trump=False)
        for slot in valid_slots:
            entry = bot.schedule[slot]
            if entry.contract_left > 0 and card.ability_type != "break_contract":
                continue

            cap = SLOT_META[slot]["ibope_cap"]
            demand = room.state.stacks[card.genre].demand_size
            mult = 1 if demand <= 2 else (2 if demand <= 5 else (3 if demand <= 8 else (4 if demand <= 11 else 5)))
            val = card.base_success * mult * (cap / 20.0) - cost * 0.65

            if card.is_intern:
                val -= 3.5

            if entry.kind == "commercial":
                val += 4.5  # Replacing basic commercial is high priority
            elif entry.kind == "indie":
                val += 5.0 if card.ability_type == "break_contract" else 3.5
            elif entry.kind == "attraction" and entry.card_id is not None:
                old_c = CARDS_BY_ID[entry.card_id]
                old_d = room.state.stacks[old_c.genre].demand_size
                old_mult = 1 if old_d <= 2 else (2 if old_d <= 5 else (3 if old_d <= 8 else (4 if old_d <= 11 else 5)))
                old_val = old_c.base_success * old_mult * (cap / 20.0)
                if val - old_val < 2.2:
                    continue
                val = (val - old_val) - 1.0

            # Slot-specific synergies
            if slot == SlotId.HORARIO_NOBRE and bot.broadcaster_id == "globo":
                val += 3.0
            if slot == SlotId.MADRUGADA and bot.broadcaster_id == "band":
                val += 2.5
            if card.ability_type == "night_bonus" and slot in (
                SlotId.NOITE,
                SlotId.HORARIO_NOBRE,
                SlotId.MADRUGADA,
            ):
                val += 2.5
            if card.ability_type == "morning_bonus" and slot in (SlotId.MANHA, SlotId.TARDE):
                val += 2.5
            if card.ability_type in ("merchan", "cash") and turn <= 5:
                val += 1.8

            sub = TurnSubmission(
                action="play",
                card_id=cid,
                slot_id=slot,
                use_trump=use_trump_for_cash,
            )
            candidates.append((val + random.random() * 0.6, sub))

    # 2. Evaluate Renting a Time Slot (Produção Independente) when low on cash or early/mid game
    free_slots = [s for s in SLOT_ORDER if bot.schedule[s].contract_left == 0]
    if bot.indie_offers and free_slots and turn <= 8:
        commercial_slots = [s for s in free_slots if bot.schedule[s].kind == "commercial"]
        target_slots = commercial_slots if commercial_slots else free_slots
        # Prefer low-cap slot (Manhã/Madrugada) or Nobre if RedeTV! / broke
        for indie_id in bot.indie_offers:
            indie = INDEPENDENT_SHOWS.get(indie_id)
            if not indie:
                continue
            for slot in target_slots:
                rent_bonus = SLOT_META[slot]["rent_bonus"]
                cash_gain = indie.upfront_cash + rent_bonus + indie.per_turn_cash * 1.5
                # Stronger incentive when broke or RedeTV!
                desire = cash_gain * (1.6 if bot.cash <= 1 else 0.7)
                if bot.broadcaster_id == "redetv":
                    desire += 4.5
                if bot.schedule[slot].kind == "attraction":
                    desire -= 8.0
                if slot == SlotId.HORARIO_NOBRE and bot.cash >= 2:
                    desire -= 3.5
                if turn >= 8:
                    desire -= 5.0
                candidates.append(
                    (desire, TurnSubmission(action="rent", indie_id=indie_id, slot_id=slot))
                )

    # 3. Evaluate Keeping Schedule (Manter Grade)
    filled_shows = len(bot.played_card_ids())
    keep_score = 0.5
    if filled_shows >= 4 and turn >= 7:
        keep_score = 4.5 if bot.broadcaster_id == "cultura" else 1.5
    candidates.append((keep_score, TurnSubmission(action="keep")))

    candidates.sort(key=lambda x: x[0], reverse=True)
    chosen = candidates[0][1]

    # Fire once-per-game Broadcaster Trump at a strong moment
    if not bot.trump_used and not chosen.use_trump and turn >= 5 and random.random() < 0.35:
        chosen.use_trump = True
        fav = _pick_bot_fav_genre(room, bot)
        chosen.trump_genre = fav
        if bot.broadcaster_id == "mtv":
            # Sabotage the highest-demand genre used by rivals
            chosen.trump_genre = _pick_rival_top_genre(room, bot)
        elif bot.broadcaster_id == "cultura":
            others = [g for g in GenreId if g != fav]
            chosen.trump_genre_2 = max(others, key=lambda g: room.state.stacks[g].demand_size)

    return chosen


def _pick_bot_fav_genre(room: GameRoom, bot: PlayerState) -> GenreId:
    owned = [CARDS_BY_ID[cid].genre for cid in bot.played_card_ids()]
    if owned:
        return max(set(owned), key=lambda g: owned.count(g))
    return max(GenreId, key=lambda g: room.state.stacks[g].demand_size)


def _pick_rival_top_genre(room: GameRoom, bot: PlayerState) -> GenreId:
    counts: dict[GenreId, int] = {g: 0 for g in GenreId}
    for pl in room.state.players.values():
        if pl.player_id == bot.player_id:
            continue
        for cid in pl.played_card_ids():
            counts[CARDS_BY_ID[cid].genre] += 1
    best = max(GenreId, key=lambda g: (counts[g], room.state.stacks[g].demand_size))
    return best
