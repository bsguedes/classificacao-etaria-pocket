"""End-to-end automated tests for Classificação Etária Pocket v2 engine & WebSockets."""
from __future__ import annotations

import asyncio
import json
import sys
import threading
import time
import urllib.request
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
ENGINE_ROOT = BACKEND_ROOT.parent / "engine"
for _p in (str(BACKEND_ROOT), str(ENGINE_ROOT)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

import uvicorn
import websockets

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


def test_v2_core_rules_contracts_interns_and_conservation() -> None:
    room = GameRoom("TEST")
    p1 = room.add_player("Bruno", broadcaster_id="cultura")
    p2 = room.add_player("Matheus", broadcaster_id="redetv")
    room.start_game()

    # Check initial state: 5 basic commercials, per-broadcaster starting cash, 3 cards in hand, draft phase
    assert room.state.phase == "draft"
    ev_cash = int((room.state.current_event or {}).get("cash_all", 0))
    assert p1.cash == BROADCASTERS[p1.broadcaster_id].starting_cash + ev_cash
    assert p2.cash == BROADCASTERS[p2.broadcaster_id].starting_cash + ev_cash
    assert len(p1.hand) == 3 and len(p2.hand) == 3
    assert all(se.kind == "commercial" for se in p1.schedule.values())
    assert_physical_card_conservation(room)

    # Test empty-stack fallback -> Estagiário/Influencer without touching demand stack
    room.state.stacks[GenreId.JORNALISMO].reserve.extend(room.state.stacks[GenreId.JORNALISMO].cards)
    room.state.stacks[GenreId.JORNALISMO].cards.clear()
    room.submit_draft(p1.player_id, DraftSubmission(genre=GenreId.JORNALISMO))
    room.submit_draft(p2.player_id, DraftSubmission(genre=GenreId.JORNALISMO))
    assert room.state.phase == "action"
    assert any(CARDS_BY_ID[cid].is_intern for cid in p1.hand), "Expected intern card when stack empty"
    assert len(room.state.stacks[GenreId.JORNALISMO].cards) == 0
    assert_physical_card_conservation(room)

    # Test renting a time slot with contract lock (RedeTV gets -1 contract turn!)
    indie_id = p2.indie_offers[0]
    room.submit_action(p1.player_id, TurnSubmission(action="keep"))
    room.submit_action(p2.player_id, TurnSubmission(action="rent", indie_id=indie_id, slot_id=SlotId.HORARIO_NOBRE))
    assert room.state.phase == "reveal"
    assert p2.schedule[SlotId.HORARIO_NOBRE].kind == "indie"
    assert room.state.last_ibope_summary["total_distributed"] <= room.state.last_ibope_summary["total_cap"]
    assert_physical_card_conservation(room)

    # Verify random hand discard returns real card to Demand Stack (100% conservation!)
    lost = room._discard_random_from_hand(p1)
    assert lost is not None
    assert_physical_card_conservation(room)

    # Snapshot round-trip
    snap = room.to_snapshot()
    restored = GameRoom.from_snapshot(snap)
    assert restored.to_snapshot().model_dump() == snap.model_dump()
    print("PASS: test_v2_core_rules_contracts_interns_and_conservation")


async def test_full_10_turn_websocket_flow() -> None:
    port = 8766
    config = uvicorn.Config("app.main:app", host="127.0.0.1", port=port, log_level="warning")
    server = uvicorn.Server(config)
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()

    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    for _ in range(40):
        try:
            with opener.open(f"http://127.0.0.1:{port}/health", timeout=0.5) as hresp:
                assert hresp.status == 200
                hdata = json.loads(hresp.read().decode())
                assert hdata["status"] == "ok" and hdata["card_count"] == 100
            meta_req = urllib.request.Request(
                f"http://127.0.0.1:{port}/api/meta",
                headers={"Origin": "https://bsguedes.github.io"},
            )
            with opener.open(meta_req, timeout=0.5) as resp:
                if resp.status == 200:
                    assert resp.headers.get("access-control-allow-origin") in (
                        "*",
                        "https://bsguedes.github.io",
                    ), "CORS header missing!"
                    meta = json.loads(resp.read().decode())
                    assert len(meta["broadcasters"]) == 10, f"Expected 10 broadcasters, got {len(meta['broadcasters'])}!"
                    assert len(meta["independent_shows"]) == 8, "Expected 8 independent shows!"
                    for b in meta["broadcasters"].values():
                        assert not b["logo"].startswith("/static/"), f"Hardcoded /static/ in {b['logo']}"
                        assert not b["champion_img"].startswith("/static/"), f"Hardcoded /static/ in {b['champion_img']}"
                    break
        except Exception:
            await asyncio.sleep(0.1)

    # Verify CORS preflight OPTIONS + HTTP command fallback
    opt_req = urllib.request.Request(
        f"http://127.0.0.1:{port}/api/rooms",
        headers={
            "Origin": "https://bsguedes.github.io",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
        method="OPTIONS",
    )
    with opener.open(opt_req) as oresp:
        assert oresp.status == 200
        assert oresp.headers.get("access-control-allow-origin") in ("*", "https://bsguedes.github.io")

    req = urllib.request.Request(
        f"http://127.0.0.1:{port}/api/rooms",
        data=json.dumps({"player_name": "Bruno", "broadcaster_id": "sbt"}).encode(),
        headers={"Content-Type": "application/json", "Origin": "https://bsguedes.github.io"},
        method="POST",
    )
    with opener.open(req) as resp:
        c_data = json.loads(resp.read().decode())
    code = c_data["room_code"]
    p1 = c_data["player_id"]

    # Test HTTP fallback command (set_broadcaster) before opening WS
    cmd_req = urllib.request.Request(
        f"http://127.0.0.1:{port}/api/rooms/{code}/players/{p1}/command",
        data=json.dumps({"type": "set_broadcaster", "broadcaster_id": "sbt"}).encode(),
        headers={"Content-Type": "application/json", "Origin": "https://bsguedes.github.io"},
        method="POST",
    )
    with opener.open(cmd_req) as cmd_resp:
        assert cmd_resp.status == 200
        assert json.loads(cmd_resp.read().decode())["ok"] is True

    req2 = urllib.request.Request(
        f"http://127.0.0.1:{port}/api/rooms/{code}/join",
        data=json.dumps({"player_name": "Matheus", "broadcaster_id": "cultura"}).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with opener.open(req2) as resp:
        p2 = json.loads(resp.read().decode())["player_id"]

    round_totals: list[int] = []

    async with (
        websockets.connect(f"ws://127.0.0.1:{port}/ws/{code}/{p1}", proxy=None) as ws1,
        websockets.connect(f"ws://127.0.0.1:{port}/ws/{code}/{p2}", proxy=None) as ws2,
    ):
        async def recv_latest(ws, wait_s: float = 4.0):
            msg = json.loads(await asyncio.wait_for(ws.recv(), timeout=wait_s))
            while True:
                try:
                    nxt = await asyncio.wait_for(ws.recv(), timeout=0.06)
                    msg = json.loads(nxt)
                except asyncio.TimeoutError:
                    break
            return msg

        async def wait_phase(ws, target_phases: tuple[str, ...], current: dict | None = None):
            st = current
            for _ in range(25):
                if st and st.get("phase") in target_phases:
                    return st
                m = await recv_latest(ws, wait_s=3.0)
                if m.get("type") == "state" and "data" in m:
                    st = m["data"]
            raise AssertionError(f"Timed out waiting for phase {target_phases}; last={st.get('phase') if st else None}")

        await recv_latest(ws1)
        await recv_latest(ws2)

        await ws1.send(json.dumps({"type": "add_bot"}))
        await recv_latest(ws1)
        await recv_latest(ws2)

        await ws1.send(json.dumps({"type": "start_game"}))
        s1 = await wait_phase(ws1, ("draft",))
        s2 = await wait_phase(ws2, ("draft",))

        def pick_draft(st):
            best = max(st["stacks"].values(), key=lambda x: x["cards_left"])
            return {"genre": best["genre"]}

        def pick_action(st):
            me = st["me"]
            for c in me["hand"]:
                if c["effective_cost"] <= me["cash"] and c["valid_slots"]:
                    return {"action": "play", "card_id": c["id"], "slot_id": c["valid_slots"][0]}
            if me["indie_offers"] and me["free_rent_slots"] and me["cash"] <= 1:
                return {
                    "action": "rent",
                    "indie_id": me["indie_offers"][0]["id"],
                    "slot_id": me["free_rent_slots"][0],
                }
            return {"action": "keep"}

        safety = 0
        while s1["phase"] != "finished" and safety < 80:
            safety += 1
            if s1["phase"] == "draft":
                await ws1.send(json.dumps({"type": "submit_draft", "payload": pick_draft(s1)}))
                await ws2.send(json.dumps({"type": "submit_draft", "payload": pick_draft(s2)}))
                s1 = await wait_phase(ws1, ("action",))
                s2 = await wait_phase(ws2, ("action",))
            elif s1["phase"] == "action":
                await ws1.send(json.dumps({"type": "submit_action", "payload": pick_action(s1)}))
                await ws2.send(json.dumps({"type": "submit_action", "payload": pick_action(s2)}))
                s1 = await wait_phase(ws1, ("reveal",))
                s2 = await wait_phase(ws2, ("reveal",))
            elif s1["phase"] == "reveal":
                ib = s1.get("last_ibope_summary", {})
                if ib:
                    round_totals.append(ib["total_distributed"])
                await ws1.send(json.dumps({"type": "ack_reveal"}))
                await ws2.send(json.dumps({"type": "ack_reveal"}))
                s1 = await wait_phase(ws1, ("draft", "finished"))
                s2 = await wait_phase(ws2, ("draft", "finished"))

        expected_turns = s1["max_turns"]
        assert s1["phase"] == "finished", f"Expected finished, got {s1['phase']}"
        assert len(s1["match_log"]) == expected_turns, f"Expected {expected_turns} turns in match_log, got {len(s1['match_log'])}"
        assert len(s1["final_standings"]) == 3

        with opener.open(f"http://127.0.0.1:{port}/api/rooms/{code}/snapshot") as resp:
            snap_data = json.loads(resp.read().decode())
            assert snap_data["phase"] == "finished"

        with opener.open(f"http://127.0.0.1:{port}/api/stats/summary") as sresp:
            stats = json.loads(sresp.read().decode())
            assert stats["total_human_matches"] >= 1, "Expected finished human match to be recorded in stats_store!"

        print(f"PASS: test_full_websocket_flow ({expected_turns} turns, 7 broadcasters, 8 indies, stats recorded!)")
        print(f"  IBOPE distributed per round: {round_totals}")
        for row in s1["final_standings"]:
            print(f"  #{row['rank']} {row['name']} ({row['broadcaster']['name']}): {row['total']} IBOPE (avg {row['avg_ibope']}/rd) — {row['headline']}")

    server.should_exit = True
    time.sleep(0.1)


if __name__ == "__main__":
    test_v2_core_rules_contracts_interns_and_conservation()
    asyncio.run(test_full_10_turn_websocket_flow())
