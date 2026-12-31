from __future__ import annotations

import random
from typing import TYPE_CHECKING, Any

from .catalog import (
    BOT_PROFILES,
    BOT_PROFILES_BY_ID,
    CARDS_BY_ID,
    INDEPENDENT_SHOWS,
    b_val,
    card_param,
    slot_matches_timeslot,
)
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


DEFAULT_BOT_PARAMS: dict[str, float] = {
    "draft_demand_w": 1.25,
    "draft_hate_w": 1.1,
    "draft_affinity_w": 2.0,
    "play_base_w": 1.0,
    "play_cost_w": 1.15,
    "play_cap_exp": 1.0,
    "replace_comm_bonus": 9.0,
    "replace_gain_min": 4.0,
    "w_evergreen": 4.5,
    "w_combo": 5.5,
    "w_steal_share": 5.0,
    "w_merchan": 4.0,
    "w_lead_in": 3.5,
    "w_discard_roll": 3.0,
    "rent_broke_mult": 2.2,
    "rent_normal_mult": 0.65,
    "keep_late_bonus": 3.0,
    "trump_min_turn": 5,
    "noise": 0.6,
}


def get_bot_params(bot: PlayerState) -> dict[str, float]:
    """Resolve strategy parameters from `engine/data/bots.json` for this bot."""
    prof: dict[str, Any] | None = None
    if bot.bot_profile_id and bot.bot_profile_id in BOT_PROFILES_BY_ID:
        prof = BOT_PROFILES_BY_ID[bot.bot_profile_id]
    elif BOT_PROFILES:
        prof = BOT_PROFILES[0]
    merged = dict(DEFAULT_BOT_PARAMS)
    if prof and isinstance(prof.get("params"), dict):
        for k, v in prof["params"].items():
            merged[k] = float(v)
    return merged


def choose_bot_draft(room: GameRoom, bot: PlayerState) -> DraftSubmission:
    """Pick a genre stack to hire a talent from (driven by `engine/data/bots.json`)."""
    cfg = get_bot_params(bot)
    best_g = max(GenreId, key=lambda g: _score_draft_genre(room, bot, g, cfg))
    return DraftSubmission(genre=best_g)


def _score_draft_genre(room: GameRoom, bot: PlayerState, g: GenreId, cfg: dict[str, float]) -> float:
    st = room.state.stacks[g]
    if not st.cards:
        return -15.0 + random.random() * 0.2
    score = st.demand_size * cfg["draft_demand_w"] + random.random() * max(0.1, cfg["noise"] * 1.4)

    aff = cfg["draft_affinity_w"]
    if bot.broadcaster_id == "record" and g in (GenreId.DRAMATURGIA, GenreId.INFANTIL):
        score += aff
    elif bot.broadcaster_id == "cultura" and g == GenreId.JORNALISMO:
        score += aff
    elif bot.broadcaster_id == "sbt" and g in (GenreId.AUDITORIO, GenreId.INFANTIL):
        score += aff * 0.8
    elif bot.broadcaster_id == "manchete" and g in (GenreId.DRAMATURGIA, GenreId.INFANTIL):
        score += aff
    elif bot.broadcaster_id == "tvbrasil" and g in (GenreId.JORNALISMO, GenreId.ESPORTES):
        score += aff

    rival_count = sum(
        1
        for pl in room.state.players.values()
        if pl.player_id != bot.player_id
        for cid in pl.played_card_ids()
        if CARDS_BY_ID[cid].genre == g
    )
    if rival_count >= 2 and st.demand_size >= 7:
        score += cfg["draft_hate_w"] * rival_count * 0.65
    return score


def choose_bot_action(room: GameRoom, bot: PlayerState) -> TurnSubmission:
    """Pick a simultaneous Action (play attraction, rent slot, or keep schedule) via profile params."""
    cfg = get_bot_params(bot)
    candidates: list[tuple[float, TurnSubmission]] = []
    turn = room.state.turn
    global_names = {
        CARDS_BY_ID[cid].name
        for pl in room.state.players.values()
        for cid in pl.played_card_ids()
    }
    sbt_trump_cash = b_val("sbt", "trump_cash", 6)

    # 1. Evaluate playing each card in hand into each valid slot
    for cid in bot.hand:
        card = CARDS_BY_ID[cid]
        cost = room.effective_card_cost(bot, card)
        can_afford_normal = bot.cash >= cost
        can_afford_sbt_trump = (
            not bot.trump_used and bot.broadcaster_id == "sbt" and (bot.cash + sbt_trump_cash) >= cost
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
            cap_factor = (cap / 20.0) ** cfg["play_cap_exp"]
            demand = room.state.stacks[card.genre].demand_size
            mult = 1 if demand <= 2 else (2 if demand <= 5 else (3 if demand <= 8 else (4 if demand <= 11 else 5)))
            val = card.base_success * mult * cfg["play_base_w"] * cap_factor - cost * cfg["play_cost_w"]

            if card.is_intern:
                val -= 5.0

            # Ability-specific strategy weights
            ab = card.ability_type
            if ab == "evergreen":
                val += cfg["w_evergreen"]
            elif ab == "combo":
                partner = card.ability_param.get("partner")
                val += cfg["w_combo"] * (1.8 if partner and partner in global_names else 0.4)
            elif ab == "steal_share":
                val += cfg["w_steal_share"]
            elif ab in ("merchan", "cash") and turn <= 6:
                val += cfg["w_merchan"]
            elif ab == "prev_slot_bonus" and SLOT_ORDER.index(slot) > 0:
                prev_s = SLOT_ORDER[SLOT_ORDER.index(slot) - 1]
                if bot.schedule[prev_s].kind == "attraction":
                    val += cfg["w_lead_in"] * (int(card_param(card, "audience_bonus", 7)) / 7.0)
            elif ab in ("piao", "dado"):
                val += cfg["w_discard_roll"]

            if entry.kind == "commercial":
                val += cfg["replace_comm_bonus"]
            elif entry.kind == "indie":
                val += cfg["replace_comm_bonus"] * (1.15 if ab == "break_contract" else 0.7)
            elif entry.kind == "attraction" and entry.card_id is not None:
                old_c = CARDS_BY_ID[entry.card_id]
                old_d = room.state.stacks[old_c.genre].demand_size
                old_mult = 1 if old_d <= 2 else (2 if old_d <= 5 else (3 if old_d <= 8 else (4 if old_d <= 11 else 5)))
                old_val = old_c.base_success * old_mult * cfg["play_base_w"] * cap_factor
                if val - old_val < cfg["replace_gain_min"]:
                    continue
                val = (val - old_val) - 1.0

            # Broadcaster & slot synergies
            if slot == SlotId.HORARIO_NOBRE and bot.broadcaster_id == "globo":
                val += 3.5
            if slot == SlotId.MADRUGADA and bot.broadcaster_id == "band":
                val += 3.0
            if bot.broadcaster_id == "manchete" and slot in (SlotId.TARDE, SlotId.NOITE) and card.genre in (GenreId.DRAMATURGIA, GenreId.INFANTIL):
                val += 3.0
            if bot.broadcaster_id == "redevida" and card.age.value == "L":
                val += 2.5
            if bot.broadcaster_id == "tvbrasil" and card.genre in (GenreId.JORNALISMO, GenreId.ESPORTES):
                val += 2.5
            if ab == "timeslot_bonus":
                ts_key = str(card_param(card, "timeslot", "noite_nobre_madrugada"))
                if slot_matches_timeslot(slot.value, ts_key):
                    val += int(card_param(card, "audience_bonus", 8)) * 0.45

            sub = TurnSubmission(
                action="play",
                card_id=cid,
                slot_id=slot,
                use_trump=use_trump_for_cash,
            )
            candidates.append((val + random.random() * max(0.05, cfg["noise"]), sub))

    # 2. Evaluate Renting a Time Slot (Produção Independente)
    free_slots = [s for s in SLOT_ORDER if bot.schedule[s].contract_left == 0]
    if bot.indie_offers and free_slots and turn <= max(1, room.state.max_turns - 1):
        commercial_slots = [s for s in free_slots if bot.schedule[s].kind == "commercial"]
        target_slots = commercial_slots if commercial_slots else free_slots
        for indie_id in bot.indie_offers:
            indie = INDEPENDENT_SHOWS.get(indie_id)
            if not indie:
                continue
            for slot in target_slots:
                rent_bonus = SLOT_META[slot]["rent_bonus"]
                cash_gain = indie.upfront_cash + rent_bonus + indie.per_turn_cash * 1.5
                desire = cash_gain * (cfg["rent_broke_mult"] if bot.cash <= 1 else cfg["rent_normal_mult"])
                if bot.broadcaster_id == "redetv":
                    desire += 5.0
                if bot.schedule[slot].kind == "attraction":
                    desire -= 9.0
                if slot == SlotId.HORARIO_NOBRE and bot.cash >= 2:
                    desire -= 3.5
                if turn >= 8:
                    desire -= 5.0
                candidates.append(
                    (desire + random.random() * max(0.05, cfg["noise"] * 0.5), TurnSubmission(action="rent", indie_id=indie_id, slot_id=slot))
                )

    # 3. Evaluate Keeping Schedule (Manter Grade)
    filled_shows = len(bot.played_card_ids())
    keep_score = 0.5
    if filled_shows >= 4 and turn >= 7:
        keep_score = cfg["keep_late_bonus"] * (1.8 if bot.broadcaster_id == "cultura" else 0.7)
    candidates.append((keep_score, TurnSubmission(action="keep")))

    candidates.sort(key=lambda x: x[0], reverse=True)
    chosen = candidates[0][1]

    # Fire once-per-game Broadcaster Trump at a strong moment
    if not bot.trump_used and not chosen.use_trump and turn >= int(cfg["trump_min_turn"]) and random.random() < 0.4:
        chosen.use_trump = True
        fav = _pick_bot_fav_genre(room, bot)
        chosen.trump_genre = fav
        if bot.broadcaster_id == "mtv":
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
    return max(GenreId, key=lambda g: (counts[g], room.state.stacks[g].demand_size))
