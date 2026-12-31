from __future__ import annotations

from fastapi import WebSocket

from ce_engine import GameRoom, gen_room_code

from .stats_store import InMemoryMatchStatsStore, MatchStatsStore


class RoomManager:
    """In-memory active room registry, WebSocket broadcaster, and completed-match stats hook."""

    def __init__(self, stats_store: MatchStatsStore | None = None) -> None:
        self.rooms: dict[str, GameRoom] = {}
        self.connections: dict[str, dict[str, WebSocket]] = {}
        self.stats_store: MatchStatsStore = stats_store or InMemoryMatchStatsStore()
        self._recorded_match_tokens: set[tuple[str, int]] = set()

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

    def reset_match_recording(self, code: str) -> None:
        """Allow recording a fresh match when a room restarts via play_again."""
        code = code.strip().upper()
        self._recorded_match_tokens = {tok for tok in self._recorded_match_tokens if tok[0] != code}

    def maybe_record_finished_match(self, room: GameRoom) -> None:
        if room.state.phase != "finished":
            return
        token = (room.code, id(room.state.final_standings))
        if token in self._recorded_match_tokens:
            return
        self._recorded_match_tokens.add(token)
        self.stats_store.record_match(room.to_snapshot())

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
        self.maybe_record_finished_match(room)
        conns = self.connections.get(code, {})
        dead: list[str] = []
        for pid, ws in list(conns.items()):
            payload = {"type": "state", "data": room.state_for_player(pid)}
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(pid)
        for pid in dead:
            conns.pop(pid, None)
