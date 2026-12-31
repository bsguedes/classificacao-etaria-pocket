"""Pure unit tests for `ce_engine` (zero FastAPI / HTTP / WebSocket dependencies)."""
from __future__ import annotations

import sys
from pathlib import Path

ENGINE_ROOT = Path(__file__).resolve().parent.parent
if str(ENGINE_ROOT) not in sys.path:
    sys.path.insert(0, str(ENGINE_ROOT))

from ce_engine import (
    ALL_CARDS,
    BROADCASTERS,
    CARDS_BY_ID,
    DraftSubmission,
    GameRoom,
    GenreId,
    MAX_STACK_CARDS,
    SlotId,
    TurnSubmission,
    demand_category,
    demand_multiplier,
)


def assert_physical_card_conservation(room: GameRoom) -> None:
    """Every one of the 100 real cards must exist in exactly ONE physical place (0..12 per stack)."""
    seen: list[int] = []
    for g, st in room.state.stacks.items():
        assert 0 <= len(st.cards) <= MAX_STACK_CARDS, f"Stack {g} out of bounds: {len(st.cards)}"
        seen.extend(st.cards)
        seen.extend(st.reserve)
    for p in room.state.players.values():
        seen.extend(cid for cid in p.hand if not CARDS_BY_ID[cid].is_intern)
        for s in p.schedule.values():
            if s.kind == "attraction" and s.card_id is not None and not CARDS_BY_ID[s.card_id].is_intern:
                seen.append(s.card_id)
    assert len(seen) == len(ALL_CARDS), f"Real card conservation broken! {len(seen)} != {len(ALL_CARDS)}"
    assert len(set(seen)) == len(ALL_CARDS), "Duplicate real card ID detected!"


def test_demand_categories_and_multipliers() -> None:
    assert (demand_multiplier(0), demand_category(0)) == (1, "Muito Baixa")
    assert (demand_multiplier(2), demand_category(2)) == (1, "Muito Baixa")
    assert (demand_multiplier(4), demand_category(4)) == (2, "Baixa")
    assert (demand_multiplier(7), demand_category(7)) == (3, "Normal")
    assert (demand_multiplier(10), demand_category(10)) == (4, "Alta")
    assert (demand_multiplier(12), demand_category(12)) == (5, "Popular")
    print("PASS: test_demand_categories_and_multipliers")


def test_v2_core_rules_contracts_interns_and_conservation() -> None:
    room = GameRoom("TEST")
    p1 = room.add_player("Bruno", broadcaster_id="cultura")
    p2 = room.add_player("Matheus", broadcaster_id="redetv")
    room.start_game()

    assert room.state.phase == "draft"
    ev_cash = int((room.state.current_event or {}).get("cash_all", 0))
    assert p1.cash == BROADCASTERS[p1.broadcaster_id].starting_cash + ev_cash
    assert p2.cash == BROADCASTERS[p2.broadcaster_id].starting_cash + ev_cash
    assert len(p1.hand) == 3 and len(p2.hand) == 3
    assert all(se.kind == "commercial" for se in p1.schedule.values())
    assert_physical_card_conservation(room)

    # Empty-stack fallback -> Estagiário/Influencer without touching demand stack
    room.state.stacks[GenreId.JORNALISMO].reserve.extend(room.state.stacks[GenreId.JORNALISMO].cards)
    room.state.stacks[GenreId.JORNALISMO].cards.clear()
    room.submit_draft(p1.player_id, DraftSubmission(genre=GenreId.JORNALISMO))
    room.submit_draft(p2.player_id, DraftSubmission(genre=GenreId.JORNALISMO))
    assert room.state.phase == "action"
    assert any(CARDS_BY_ID[cid].is_intern for cid in p1.hand), "Expected intern card when stack empty"
    assert len(room.state.stacks[GenreId.JORNALISMO].cards) == 0
    assert_physical_card_conservation(room)

    # Rent time slot with contract lock (RedeTV gets -1 contract turn)
    indie_id = p2.indie_offers[0]
    room.submit_action(p1.player_id, TurnSubmission(action="keep"))
    room.submit_action(p2.player_id, TurnSubmission(action="rent", indie_id=indie_id, slot_id=SlotId.HORARIO_NOBRE))
    assert room.state.phase == "reveal"
    assert p2.schedule[SlotId.HORARIO_NOBRE].kind == "indie"
    assert room.state.last_ibope_summary["total_distributed"] <= room.state.last_ibope_summary["total_cap"]
    assert_physical_card_conservation(room)

    # Random hand discard returns real card to Demand Stack
    lost = room._discard_random_from_hand(p1)
    assert lost is not None
    assert_physical_card_conservation(room)

    # Snapshot round-trip
    snap = room.to_snapshot()
    restored = GameRoom.from_snapshot(snap)
    assert restored.to_snapshot().model_dump() == snap.model_dump()
    print("PASS: test_v2_core_rules_contracts_interns_and_conservation")


def test_ten_broadcasters_and_first_event_turn() -> None:
    assert len(BROADCASTERS) == 10, f"Expected 10 broadcasters, got {len(BROADCASTERS)}"
    for bid in ("manchete", "redevida", "tvbrasil"):
        assert bid in BROADCASTERS, f"Missing broadcaster {bid}"

    room = GameRoom("EV01")
    room.state.first_event_turn = 2
    p1 = room.add_player("A", broadcaster_id="manchete")
    p2 = room.add_player("B", broadcaster_id="redevida")
    p3 = room.add_player("C", broadcaster_id="tvbrasil")
    room.start_game()

    # Turn 1 < first_event_turn (2) -> NO event drawn!
    assert room.state.current_event is None, "Expected no event on turn 1 when first_event_turn=2"
    assert p2.shielded is True, "Rede Vida must have permanent shield"

    # Advance to Turn 2 -> Event MUST be drawn!
    for pid in (p1.player_id, p2.player_id, p3.player_id):
        room.submit_draft(pid, DraftSubmission(genre=GenreId.DRAMATURGIA))
    for pid in (p1.player_id, p2.player_id, p3.player_id):
        room.submit_action(pid, TurnSubmission(action="keep", use_trump=True))
    for pid in (p1.player_id, p2.player_id, p3.player_id):
        room.ack_reveal(pid)

    assert room.state.turn == 2
    assert room.state.current_event is not None, "Expected event on turn 2 when first_event_turn=2"
    assert_physical_card_conservation(room)
    print("PASS: test_ten_broadcasters_and_first_event_turn")


def test_voluntary_discard_to_stack_and_intern_rule() -> None:
    room = GameRoom("DISC")
    room.state.max_turns = 3
    p1 = room.add_player("Bruno", broadcaster_id="globo")
    p2 = room.add_player("Matheus", broadcaster_id="sbt")
    room.start_game()

    # Phase 1 (draft): p1 discards a real card back to its genre stack
    card_id = p1.hand[0]
    card = CARDS_BY_ID[card_id]
    genre = card.genre
    before_stack = len(room.state.stacks[genre].cards)

    info = room.discard_hand_card(p1.player_id, card_id)
    assert info["genre"] == genre.value
    assert card_id not in p1.hand
    assert genre.value in p1.discarded_genres_until_draft
    if before_stack < MAX_STACK_CARDS:
        assert len(room.state.stacks[genre].cards) == before_stack + 1
        assert card_id in room.state.stacks[genre].cards
    assert_physical_card_conservation(room)

    # Now p1 drafts from the SAME stack -> MUST receive Estagiário & stack demand NOT reduced!
    stack_size_after_discard = len(room.state.stacks[genre].cards)
    other_genre = next(g for g in GenreId if g != genre)
    room.submit_draft(p1.player_id, DraftSubmission(genre=genre))
    room.submit_draft(p2.player_id, DraftSubmission(genre=other_genre))

    assert room.state.phase == "action"
    assert len(room.state.stacks[genre].cards) == stack_size_after_discard, "Demand must NOT be affected when drafting from discarded stack!"
    assert any(CARDS_BY_ID[cid].is_intern and CARDS_BY_ID[cid].genre == genre for cid in p1.hand), "Expected genre Estagiário in hand!"
    assert p1.discarded_genres_until_draft == [], "Discard lock should reset after draft resolves"
    assert_physical_card_conservation(room)

    # Trying to discard the Estagiário must fail cleanly
    intern_cid = next(cid for cid in p1.hand if CARDS_BY_ID[cid].is_intern)
    try:
        room.discard_hand_card(p1.player_id, intern_cid)
        raise AssertionError("Should not allow discarding an Estagiário to a demand stack")
    except ValueError:
        pass

    # Phase 2 (action): p1 discards another real card -> boosts demand now & locks next round's draft for that genre
    real_cid2 = next(cid for cid in p1.hand if not CARDS_BY_ID[cid].is_intern)
    g2 = CARDS_BY_ID[real_cid2].genre
    room.discard_hand_card(p1.player_id, real_cid2)
    assert g2.value in p1.discarded_genres_until_draft
    room.submit_action(p1.player_id, TurnSubmission(action="keep"))
    room.submit_action(p2.player_id, TurnSubmission(action="keep"))
    room.ack_reveal(p1.player_id)
    room.ack_reveal(p2.player_id)

    # Round 2 Phase 1: drafting from g2 gives Estagiário without touching g2 stack!
    g2_size_r2 = len(room.state.stacks[g2].cards)
    other_g2 = next(g for g in GenreId if g != g2)
    room.submit_draft(p1.player_id, DraftSubmission(genre=g2))
    room.submit_draft(p2.player_id, DraftSubmission(genre=other_g2))
    assert len(room.state.stacks[g2].cards) == g2_size_r2
    assert p1.discarded_genres_until_draft == []
    assert_physical_card_conservation(room)
    print("PASS: test_voluntary_discard_to_stack_and_intern_rule")


def test_slot_popularity_and_dev_ibope_breakdown():
    room = GameRoom("DEV1")
    p1 = room.add_player("Bruno", broadcaster_id="globo")
    p2 = room.add_player("Matheus", broadcaster_id="sbt")
    room.start_game()

    st = room.state_for_player(p1.player_id)
    assert len(st["slots"]) == 5
    for sl in st["slots"]:
        assert sl["popularity_label"] in ("Muito Baixa", "Baixa", "Normal", "Muito Popular", "Audiência Recorde")
        assert sl["popularity_phrase"].startswith("A faixa ")
        assert sl["effective_cap"] >= 5

    room.submit_draft(p1.player_id, DraftSubmission(genre=GenreId.JORNALISMO))
    room.submit_draft(p2.player_id, DraftSubmission(genre=GenreId.AUDITORIO))
    room.submit_action(p1.player_id, TurnSubmission(action="keep"))
    room.submit_action(p2.player_id, TurnSubmission(action="keep"))

    ib = room.state.last_ibope_summary
    assert ib["n_scale"] > 0
    assert len(ib["priority_order"]) == 2
    assert len(ib["slots"]) == 5
    for sl in ib["slots"]:
        assert "raw_sum" in sl and "popularity_phrase" in sl
        for sp in sl["players"]:
            assert sp["raw_power"] >= 1
            assert isinstance(sp["components"], list) and len(sp["components"]) >= 1
            assert "share_pct" in sp
    print("PASS: test_slot_popularity_and_dev_ibope_breakdown")


def test_tied_remainder_rounds_down_fairly():
    from ce_engine.engine import _allocate_proportional_ints

    # 3 tied players (e.g., all Commercials) splitting 2 points -> all get 0 (round down, no turn-order bias)
    alloc = _allocate_proportional_ints({"a": 2, "b": 2, "c": 2}, 2)
    assert alloc == {"a": 0, "b": 0, "c": 0}, f"Expected all 0 on 3-way tie for 2 pts, got {alloc}"

    # 3 tied players splitting 3 points -> all get 1
    alloc3 = _allocate_proportional_ints({"a": 2, "b": 2, "c": 2}, 3)
    assert alloc3 == {"a": 1, "b": 1, "c": 1}, f"Expected all 1, got {alloc3}"

    # 2 tied leaders + 1 weak splitting 6 points -> both tied leaders get +1 (rem=2, len=2)
    alloc_pair = _allocate_proportional_ints({"a": 10, "b": 10, "c": 2}, 6)
    assert alloc_pair == {"a": 3, "b": 3, "c": 0}, f"Expected fair pair split, got {alloc_pair}"

    # 2 tied leaders + 1 weak splitting 3 points -> top tied group (len=2 > rem=1) rounds down
    alloc_tie = _allocate_proportional_ints({"a": 10, "b": 10, "c": 2}, 3)
    assert alloc_tie == {"a": 1, "b": 1, "c": 0}, f"Expected round down on tied pair, got {alloc_tie}"
    print("PASS: test_tied_remainder_rounds_down_fairly")


def test_pure_parameterized_abilities():
    from ce_engine import ABILITY_METADATA, ALL_CARDS, TIMESLOT_GROUPS, card_param, slot_matches_timeslot

    assert len(ABILITY_METADATA) == 18
    valid_ids = {a["id"] for a in ABILITY_METADATA}
    for c in ALL_CARDS:
        assert c.ability_type in valid_ids, f"Unknown ability {c.ability_type} on {c.name}"

    ts_cards = [c for c in ALL_CARDS if c.ability_type == "timeslot_bonus"]
    assert len(ts_cards) >= 5
    bonuses = {int(card_param(c, "audience_bonus", 8)) for c in ts_cards}
    slots = {str(card_param(c, "timeslot", "")) for c in ts_cards}
    assert len(bonuses) >= 2, f"Expected varied per-card audience_bonus, got {bonuses}"
    assert len(slots) >= 2, f"Expected varied per-card timeslot, got {slots}"
    assert slot_matches_timeslot("madrugada", "madrugada")
    assert not slot_matches_timeslot("manha", "madrugada")
    assert slot_matches_timeslot("manha", "manha_tarde")
    assert "horario_nobre" in TIMESLOT_GROUPS

    # Verify #{placeholder} templates resolve cleanly for every ability & card
    from ce_engine import render_ability_desc

    for c in ALL_CARDS:
        rendered = render_ability_desc(c.ability_type, c.ability_param, c.genre.value)
        assert rendered, f"Empty rendered ability desc for {c.name}"
        assert "#{" not in rendered, f"Unresolved placeholder in {c.name}: {rendered}"

    ze = next(c for c in ALL_CARDS if c.name == "Zé do Caixão")
    ze_txt = render_ability_desc(ze.ability_type, ze.ability_param, ze.genre.value)
    assert "+12 IBOPE" in ze_txt and "Madrugada" in ze_txt, f"Unexpected Zé desc: {ze_txt}"

    # Verify #{audience} alias works too
    alias_txt = render_ability_desc("timeslot_bonus", {"timeslot": "manha", "audience_bonus": 9}, template_override="Bônus #{audience} na #{timeslot}")
    assert "+9 IBOPE" in alias_txt and "Manhã" in alias_txt, f"Unexpected alias desc: {alias_txt}"
    print(f"PASS: test_pure_parameterized_abilities (18 abilities, {len(ts_cards)} timeslot_bonus cards, 100/100 placeholder templates)")


if __name__ == "__main__":
    test_demand_categories_and_multipliers()
    test_v2_core_rules_contracts_interns_and_conservation()
    test_ten_broadcasters_and_first_event_turn()
    test_voluntary_discard_to_stack_and_intern_rule()
    test_slot_popularity_and_dev_ibope_breakdown()
    test_tied_remainder_rounds_down_fairly()
    test_pure_parameterized_abilities()
