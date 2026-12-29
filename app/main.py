from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ValidationError

from .catalog import ALL_CARDS, BROADCASTERS, GENRE_META, INDEPENDENT_SHOWS, LOADING_TIPS
from .models import DraftSubmission, SLOT_META, SLOT_ORDER, TurnSubmission
from .room_manager import RoomManager

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(title="Classificação Etária Pocket")
manager = RoomManager()


class CreateRoomReq(BaseModel):
    player_name: str
    broadcaster_id: str | None = None


class JoinRoomReq(BaseModel):
    player_name: str
    broadcaster_id: str | None = None


@app.get("/api/meta")
async def get_meta() -> dict[str, Any]:
    return {
        "broadcasters": {k: v.model_dump() for k, v in BROADCASTERS.items()},
        "genres": {g.value: m for g, m in GENRE_META.items()},
        "slots": [SLOT_META[s] for s in SLOT_ORDER],
        "independent_shows": {k: v.model_dump() for k, v in INDEPENDENT_SHOWS.items()},
        "loading_tips": LOADING_TIPS,
        "card_count": len(ALL_CARDS),
    }


@app.post("/api/rooms")
async def create_room(req: CreateRoomReq) -> dict[str, Any]:
    room, pid = manager.create_room(req.player_name, broadcaster_id=req.broadcaster_id)
    return {
        "room_code": room.code,
        "player_id": pid,
        "state": room.state_for_player(pid),
    }


@app.post("/api/rooms/{code}/join")
async def join_room(code: str, req: JoinRoomReq) -> dict[str, Any]:
    room = manager.get(code)
    if not room:
        raise HTTPException(status_code=404, detail="Sala não encontrada! Confira o código de 4 letras.")
    try:
        player = room.add_player(req.player_name, broadcaster_id=req.broadcaster_id)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))
    await manager.broadcast(room.code)
    return {
        "room_code": room.code,
        "player_id": player.player_id,
        "state": room.state_for_player(player.player_id),
    }


@app.get("/api/rooms/{code}/snapshot")
async def get_snapshot(code: str) -> dict[str, Any]:
    room = manager.get(code)
    if not room:
        raise HTTPException(status_code=404, detail="Sala não encontrada.")
    return room.to_snapshot().model_dump(mode="json")


@app.websocket("/ws/{code}/{player_id}")
async def ws_endpoint(websocket: WebSocket, code: str, player_id: str) -> None:
    room = manager.get(code)
    if not room or player_id not in room.state.players:
        await websocket.close(code=4004)
        return

    await websocket.accept()
    manager.register_ws(room.code, player_id, websocket)
    await websocket.send_json({"type": "state", "data": room.state_for_player(player_id)})

    try:
        while True:
            msg = await websocket.receive_json()
            mtype = msg.get("type")
            try:
                if mtype == "set_broadcaster":
                    room.set_broadcaster(player_id, msg.get("broadcaster_id", "globo"))
                    await manager.broadcast(room.code)
                elif mtype == "add_bot":
                    if room.state.players[player_id].is_host:
                        room.add_bot()
                        await manager.broadcast(room.code)
                elif mtype == "remove_player":
                    target_id = msg.get("target_id")
                    if room.state.players[player_id].is_host and target_id and target_id != player_id:
                        room.remove_player(target_id)
                        await manager.broadcast(room.code)
                elif mtype == "start_game":
                    if room.state.players[player_id].is_host:
                        room.start_game()
                        await manager.broadcast(room.code)
                elif mtype == "submit_draft":
                    dsub = DraftSubmission.model_validate(msg.get("payload", {}))
                    room.submit_draft(player_id, dsub)
                    await manager.broadcast(room.code)
                elif mtype == "submit_action":
                    sub = TurnSubmission.model_validate(msg.get("payload", {}))
                    room.submit_action(player_id, sub)
                    await manager.broadcast(room.code)
                elif mtype == "ack_reveal":
                    room.ack_reveal(player_id)
                    await manager.broadcast(room.code)
                elif mtype == "play_again":
                    if room.state.players[player_id].is_host:
                        room.state.phase = "lobby"
                        room.state.final_standings = []
                        room.state.last_resolution = []
                        room.state.last_ibope_summary = {}
                        await manager.broadcast(room.code)
            except (ValueError, ValidationError) as err:
                await websocket.send_json({"type": "error", "message": str(err)})
    except WebSocketDisconnect:
        manager.unregister_ws(room.code, player_id)


STATIC_DIR.mkdir(parents=True, exist_ok=True)
(STATIC_DIR / "cards").mkdir(parents=True, exist_ok=True)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/")
async def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")
