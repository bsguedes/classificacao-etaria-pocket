from __future__ import annotations

from enum import Enum
from typing import Any, Literal

from pydantic import BaseModel, Field


class GenreId(str, Enum):
    JORNALISMO = "jornalismo"
    ESPORTES = "esportes"
    DRAMATURGIA = "dramaturgia"
    AUDITORIO = "auditorio"
    INFANTIL = "infantil"


class AgeRating(str, Enum):
    L = "L"
    A10 = "10"
    A12 = "12"
    A14 = "14"
    A16 = "16"
    A18 = "18"


AGE_ORDER: dict[str, int] = {
    "L": 0,
    "10": 10,
    "12": 12,
    "14": 14,
    "16": 16,
    "18": 18,
}


class SlotId(str, Enum):
    MANHA = "manha"
    TARDE = "tarde"
    NOITE = "noite"
    HORARIO_NOBRE = "horario_nobre"
    MADRUGADA = "madrugada"


SLOT_ORDER: list[SlotId] = [
    SlotId.MANHA,
    SlotId.TARDE,
    SlotId.NOITE,
    SlotId.HORARIO_NOBRE,
    SlotId.MADRUGADA,
]

# 5 time slots: total IBOPE cap per round = 15 + 20 + 20 + 30 + 15 = 100!
SLOT_META: dict[SlotId, dict[str, Any]] = {
    SlotId.MANHA: {
        "id": "manha",
        "name": "Manhã",
        "short": "Manhã",
        "icon": "slot_manha",
        "max_age": 0,
        "max_age_label": "L",
        "ibope_cap": 15,
        "rent_bonus": 0,
    },
    SlotId.TARDE: {
        "id": "tarde",
        "name": "Tarde",
        "short": "Tarde",
        "icon": "slot_tarde",
        "max_age": 12,
        "max_age_label": "12",
        "ibope_cap": 20,
        "rent_bonus": 1,
    },
    SlotId.NOITE: {
        "id": "noite",
        "name": "Noite",
        "short": "Noite",
        "icon": "slot_noite",
        "max_age": 14,
        "max_age_label": "14",
        "ibope_cap": 20,
        "rent_bonus": 1,
    },
    SlotId.HORARIO_NOBRE: {
        "id": "horario_nobre",
        "name": "Horário Nobre",
        "short": "Nobre",
        "icon": "slot_nobre",
        "max_age": 16,
        "max_age_label": "16",
        "ibope_cap": 30,
        "rent_bonus": 2,
    },
    SlotId.MADRUGADA: {
        "id": "madrugada",
        "name": "Madrugada",
        "short": "Madrug.",
        "icon": "slot_madrugada",
        "max_age": 18,
        "max_age_label": "18",
        "ibope_cap": 15,
        "rent_bonus": 0,
    },
}


class Card(BaseModel):
    id: int
    name: str
    genre: GenreId
    label: str
    age: AgeRating
    year: str = ""
    cost: int
    base_success: int
    base_cash: int = 0
    ability_type: str
    ability_param: dict[str, Any] = Field(default_factory=dict)
    ability_text: str
    lore: str = ""
    img: str = ""
    is_intern: bool = False


class IndependentShow(BaseModel):
    """Produção Independente placed into a time slot when renting out airtime."""

    id: str
    name: str
    tagline: str
    contract_turns: int
    upfront_cash: int
    per_turn_cash: int
    effect_type: str
    desc: str
    icon: str = "commercials"
    accent: str = "#d4a853"


class BroadcasterSpec(BaseModel):
    id: str
    name: str
    champion: str
    logo: str
    champion_img: str
    color: str
    starting_cash: int = 5
    passive_title: str
    passive_desc: str
    passive_badge: str
    trump_name: str
    trump_desc: str
    trump_badge: str


MAX_STACK_CARDS = 12
INITIAL_STACK_CARDS = 10


class GenreStack(BaseModel):
    genre: GenreId
    cards: list[int] = Field(default_factory=list)
    reserve: list[int] = Field(default_factory=list)

    @property
    def demand_size(self) -> int:
        """Demand is literally the number of physical cards currently in the draw stack (0..12)."""
        return len(self.cards)


class SlotEntry(BaseModel):
    """What is currently airing in a broadcaster's time slot."""

    kind: Literal["commercial", "indie", "attraction"] = "commercial"
    card_id: int | None = None
    indie_id: str | None = None
    contract_left: int = 0
    turns_on_air: int = 0


class DraftSubmission(BaseModel):
    genre: GenreId


class DiscardCardSubmission(BaseModel):
    card_id: int


class TurnSubmission(BaseModel):
    action: Literal["play", "rent", "keep"]
    card_id: int | None = None
    slot_id: SlotId | None = None
    indie_id: str | None = None
    use_trump: bool = False
    trump_genre: GenreId | None = None
    trump_genre_2: GenreId | None = None


class PlayerState(BaseModel):
    player_id: str
    name: str
    broadcaster_id: str = "globo"
    is_bot: bool = False
    bot_profile_id: str | None = None
    is_host: bool = False
    connected: bool = True
    cash: int = 3
    hand: list[int] = Field(default_factory=list)
    schedule: dict[SlotId, SlotEntry] = Field(
        default_factory=lambda: {s: SlotEntry(kind="commercial") for s in SLOT_ORDER}
    )
    trump_used: bool = False
    ignore_age_this_turn: bool = False
    next_play_discount: int = 0
    shielded: bool = False
    pending_draft: DraftSubmission | None = None
    pending_action: TurnSubmission | None = None
    discarded_genres_until_draft: list[str] = Field(default_factory=list)
    indie_offers: list[str] = Field(default_factory=list)
    total_ibope: int = 0
    round_ibope_history: list[int] = Field(default_factory=list)

    def played_card_ids(self) -> list[int]:
        return [
            e.card_id
            for s in SLOT_ORDER
            if (e := self.schedule.get(s)) is not None
            and e.kind == "attraction"
            and e.card_id is not None
        ]


class RoomSnapshot(BaseModel):
    """Pure serializable room state for future SQLite/SSD persistence & analytics."""

    room_code: str
    phase: Literal["lobby", "draft", "action", "reveal", "finished"] = "lobby"
    turn: int = 1
    max_turns: int = 2  # Temporariamente reduzido para 2 rodadas (padrão: 10)
    first_event_turn: int = 1
    priority_index: int = 0
    player_order: list[str] = Field(default_factory=list)
    players: dict[str, PlayerState] = Field(default_factory=dict)
    stacks: dict[GenreId, GenreStack] = Field(default_factory=dict)
    current_event: dict[str, Any] | None = None
    used_events: list[str] = Field(default_factory=list)
    last_draft_results: list[dict[str, Any]] = Field(default_factory=list)
    last_resolution: list[dict[str, Any]] = Field(default_factory=list)
    last_ibope_summary: dict[str, Any] = Field(default_factory=dict)
    last_stack_changes: dict[str, int] = Field(default_factory=dict)
    match_log: list[dict[str, Any]] = Field(default_factory=list)
    reveal_acks: list[str] = Field(default_factory=list)
    final_standings: list[dict[str, Any]] = Field(default_factory=list)
