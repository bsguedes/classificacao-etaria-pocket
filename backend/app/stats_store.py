"""Match statistics persistence boundary for human-played games.

Keep all analytics / DB persistence concerns here inside `backend/` so `engine/`
remains 100% pure game logic with zero storage dependencies.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Protocol

from ce_engine import RoomSnapshot


class MatchStatsStore(Protocol):
    """Interface for storing completed human matches (swap with SQLite/Postgres later)."""

    def record_match(self, snapshot: RoomSnapshot) -> dict[str, Any] | None: ...

    def summary(self) -> dict[str, Any]: ...


class InMemoryMatchStatsStore:
    """Lightweight in-memory stats collector ready to be backed by SQLite on Raspberry Pi."""

    def __init__(self) -> None:
        self.matches: list[dict[str, Any]] = []

    def record_match(self, snapshot: RoomSnapshot) -> dict[str, Any] | None:
        if snapshot.phase != "finished" or not snapshot.final_standings:
            return None

        humans = [p for p in snapshot.players.values() if not p.is_bot]
        if not humans:
            return None  # Only track matches that include at least 1 human player

        record = {
            "room_code": snapshot.room_code,
            "finished_at": datetime.now(timezone.utc).isoformat(),
            "turns_played": snapshot.turn,
            "max_turns": snapshot.max_turns,
            "player_count": len(snapshot.players),
            "human_count": len(humans),
            "bot_count": len(snapshot.players) - len(humans),
            "winner": {
                "player_id": snapshot.final_standings[0]["player_id"],
                "name": snapshot.final_standings[0]["name"],
                "broadcaster_id": snapshot.final_standings[0]["broadcaster"]["id"],
                "is_bot": snapshot.final_standings[0]["is_bot"],
                "total_ibope": snapshot.final_standings[0]["total"],
            },
            "standings": [
                {
                    "rank": row["rank"],
                    "player_id": row["player_id"],
                    "name": row["name"],
                    "broadcaster_id": row["broadcaster"]["id"],
                    "is_bot": row["is_bot"],
                    "total_ibope": row["total"],
                    "cash": row["cash"],
                }
                for row in snapshot.final_standings
            ],
        }
        self.matches.append(record)
        return record

    def summary(self) -> dict[str, Any]:
        broadcaster_wins: dict[str, int] = {}
        broadcaster_picks: dict[str, int] = {}
        for m in self.matches:
            w_bid = m["winner"]["broadcaster_id"]
            broadcaster_wins[w_bid] = broadcaster_wins.get(w_bid, 0) + 1
            for row in m["standings"]:
                bid = row["broadcaster_id"]
                broadcaster_picks[bid] = broadcaster_picks.get(bid, 0) + 1
        return {
            "total_human_matches": len(self.matches),
            "broadcaster_picks": broadcaster_picks,
            "broadcaster_wins": broadcaster_wins,
            "recent_matches": self.matches[-10:],
        }
