from __future__ import annotations

import logging
import os
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ValidationError

from ce_engine import (
    ALL_CARDS,
    BROADCASTERS,
    DiscardCardSubmission,
    DraftSubmission,
    GENRE_META,
    INDEPENDENT_SHOWS,
    LOADING_TIPS,
    SLOT_META,
    SLOT_ORDER,
    TurnSubmission,
)
from .room_manager import RoomManager

logger = logging.getLogger("ce_pocket")

BACKEND_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BACKEND_DIR.parent / "frontend"

app = FastAPI(title="Classificação Etária Pocket API")

_raw_origins = os.getenv("ALLOWED_ORIGINS", "*").strip()
_allowed_origins = ["*"] if _raw_origins == "*" else [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

manager = RoomManager()


class CreateRoomReq(BaseModel):
    player_name: str
    broadcaster_id: str | None = None


class JoinRoomReq(BaseModel):
    player_name: str
    broadcaster_id: str | None = None


class RoomCommandReq(BaseModel):
    type: str
    broadcaster_id: str | None = None
    target_id: str | None = None
    payload: dict[str, Any] = {}


async def _dispatch_room_command(room: Any, player_id: str, msg: dict[str, Any]) -> bool:
    """Apply a room command from either WebSocket or HTTP fallback and broadcast updated state."""
    mtype = msg.get("type")
    if player_id not in room.state.players:
        raise ValueError("Jogador não encontrado nesta mesa.")

    changed = False
    if mtype == "set_broadcaster":
        room.set_broadcaster(player_id, msg.get("broadcaster_id") or "globo")
        changed = True
    elif mtype == "add_bot":
        if room.state.players[player_id].is_host:
            room.add_bot()
            changed = True
        else:
            raise ValueError("Apenas o host pode adicionar bots.")
    elif mtype == "remove_player":
        target_id = msg.get("target_id")
        if room.state.players[player_id].is_host and target_id and target_id != player_id:
            room.remove_player(target_id)
            changed = True
    elif mtype == "start_game":
        if not room.state.players[player_id].is_host:
            raise ValueError("Apenas o host pode iniciar a partida.")
        if room.state.phase == "lobby":
            room.start_game()
            changed = True
    elif mtype == "discard_card":
        dcard = DiscardCardSubmission.model_validate(msg.get("payload", {}))
        room.discard_hand_card(player_id, dcard.card_id)
        changed = True
    elif mtype == "submit_draft":
        dsub = DraftSubmission.model_validate(msg.get("payload", {}))
        room.submit_draft(player_id, dsub)
        changed = True
    elif mtype == "submit_action":
        sub = TurnSubmission.model_validate(msg.get("payload", {}))
        room.submit_action(player_id, sub)
        changed = True
    elif mtype == "ack_reveal":
        room.ack_reveal(player_id)
        changed = True
    elif mtype == "play_again":
        if room.state.players[player_id].is_host:
            room.state.phase = "lobby"
            room.state.final_standings = []
            room.state.last_resolution = []
            room.state.last_ibope_summary = {}
            manager.reset_match_recording(room.code)
            changed = True

    if changed:
        await manager.broadcast(room.code)
    return changed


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


@app.post("/api/rooms/{code}/players/{player_id}/command")
async def room_command_http(code: str, player_id: str, req: RoomCommandReq) -> dict[str, Any]:
    """HTTP fallback so room actions work reliably even while WebSocket is connecting or reconnecting."""
    room = manager.get(code)
    if not room or player_id not in room.state.players:
        raise HTTPException(status_code=404, detail="Sala ou jogador não encontrado.")
    try:
        await _dispatch_room_command(room, player_id, req.model_dump())
    except (ValueError, ValidationError) as err:
        raise HTTPException(status_code=400, detail=str(err))
    except Exception as err:
        logger.exception("Unexpected error in HTTP command %s for room %s", req.type, code)
        raise HTTPException(status_code=500, detail=f"Erro interno ao processar comando: {err}")
    return {"ok": True, "state": room.state_for_player(player_id)}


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
            try:
                await _dispatch_room_command(room, player_id, msg)
            except (ValueError, ValidationError) as err:
                await websocket.send_json({"type": "error", "message": str(err)})
            except Exception as err:
                logger.exception("Unexpected error in WS command %s for room %s", msg.get("type"), code)
                await websocket.send_json({"type": "error", "message": f"Erro ao processar jogada: {err}"})
    except WebSocketDisconnect:
        manager.unregister_ws(room.code, player_id)


@app.get("/api/stats/summary")
async def get_stats_summary() -> dict[str, Any]:
    """Aggregated stats for completed matches involving human players."""
    return manager.stats_store.summary()


@app.get("/health")
async def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "ce-pocket-api",
        "card_count": len(ALL_CARDS),
        "active_rooms": len(manager.rooms),
        "recorded_human_matches": manager.stats_store.summary()["total_human_matches"],
    }


@app.get("/favicon.ico", include_in_schema=False)
async def favicon() -> Response:
    return Response(status_code=204)


_serve_frontend_mode = os.getenv("SERVE_FRONTEND", "auto").strip().lower()
_should_serve_frontend = (
    _serve_frontend_mode not in ("0", "false", "no", "off")
    and (FRONTEND_DIR / "index.html").is_file()
)

if _should_serve_frontend:

    @app.get("/")
    async def index() -> FileResponse:
        return FileResponse(
            FRONTEND_DIR / "index.html",
            headers={"Cache-Control": "no-store, must-revalidate"},
        )

    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR)), name="frontend")
else:

    @app.get("/")
    async def api_root() -> dict[str, Any]:
        return {
            "service": "Classificação Etária Pocket API",
            "status": "ok",
            "endpoints": ["/health", "/api/meta", "/api/rooms", "/ws/{code}/{player_id}"],
        }
