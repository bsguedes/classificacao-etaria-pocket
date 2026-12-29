from __future__ import annotations

from fastapi import WebSocket

from .engine import GameRoom, gen_room_code


class RoomManager:
    """In-memory active room registry + WebSocket connection broadcaster."""

    def __init__(self) -> None:
        self.rooms: dict[str, GameRoom] = {}
        self.connections: dict[str, dict[str, WebSocket]] = {}

    def create_room(self, host_name: str, broadcaster_id: str | None = None) -> tuple[GameRoom, str]:
        code = gen_room_code()
        while code in self.rooms:
            code = gen_room_code()
        room = GameRoom(code)
        player = room.add_player(host_name, broadcaster_id=broadcaster_id)
        self.rooms[code] = room
        self.connections[code] = {}
        return room, player.player_id

    def get(self, code: str) -> GameRoom | None:
        return self.rooms.get(code.strip().upper())

    def register_ws(self, code: str, player_id: str, ws: WebSocket) -> None:
        code = code.strip().upper()
        self.connections.setdefault(code, {})[player_id] = ws
        room = self.rooms.get(code)
        if room and player_id in room.state.players:
            room.state.players[player_id].connected = True

    def unregister_ws(self, code: str, player_id: str) -> None:
        code = code.strip().upper()
        self.connections.get(code, {}).pop(player_id, None)
        room = self.rooms.get(code)
        if room and player_id in room.state.players:
            room.state.players[player_id].connected = False

    async def broadcast(self, code: str) -> None:
        code = code.strip().upper()
        room = self.rooms.get(code)
        if not room:
            return
        conns = self.connections.get(code, {})
        dead: list[str] = []
        for pid, ws in list(conns.items()):
            try:
                await ws.send_json({"type": "state", "data": room.state_for_player(pid)})
            except Exception:
                dead.append(pid)
        for pid in dead:
            conns.pop(pid, None)
