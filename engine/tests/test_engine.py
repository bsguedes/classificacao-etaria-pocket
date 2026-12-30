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


if __name__ == "__main__":
    test_demand_categories_and_multipliers()
    test_v2_core_rules_contracts_interns_and_conservation()
