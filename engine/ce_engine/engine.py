from __future__ import annotations

import math
import random
import uuid
from typing import Any

from .bots import choose_bot_action, choose_bot_draft
from .catalog import (
    ABILITY_CATEGORIES,
    ABILITY_CONFIG,
    ALL_CARDS,
    BOT_NAMES,
    BOT_PROFILES,
    BROADCASTERS,
    CARDS_BY_ID,
    DEFAULT_FIRST_EVENT_TURN,
    DEFAULT_IBOPE_SCALE,
    DEFAULT_INITIAL_DEMAND,
    DEFAULT_MAX_TURNS,
    GENRE_META,
    INDEPENDENT_SHOWS,
    INTERN_CARDS,
    LOADING_TIPS,
    TIMESLOT_GROUPS,
    TV_EVENTS,
    ab_val,
    b_val,
    card_param,
    slot_matches_timeslot,
)
from .models import (
    AGE_ORDER,
    Card,
    DraftSubmission,
    GenreId,
    GenreStack,
    INITIAL_STACK_CARDS,
    MAX_STACK_CARDS,
    PlayerState,
    RoomSnapshot,
    SLOT_META,
    SLOT_ORDER,
    SlotEntry,
    SlotId,
    TurnSubmission,
)


def gen_room_code() -> str:
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ"
    return "".join(random.choices(alphabet, k=4))


def demand_multiplier(cards_left: int) -> int:
    """Clean integer audience multiplier for each Demand Stack level (0..12)."""
    if cards_left <= 2:
        return 1
    if cards_left <= 5:
        return 2
    if cards_left <= 8:
        return 3
    if cards_left <= 11:
        return 4
    return 5


def demand_category(cards_left: int) -> str:
    """Player-facing demand category mapped 1:1 to the 5 internal multiplier tiers."""
    return {
        1: "Muito Baixa",
        2: "Baixa",
        3: "Normal",
        4: "Alta",
        5: "Popular",
    }[demand_multiplier(cards_left)]


_SLOT_ARTICLES = {
    SlotId.MANHA: "da Manhã",
    SlotId.TARDE: "da Tarde",
    SlotId.NOITE: "da Noite",
    SlotId.HORARIO_NOBRE: "do Horário Nobre",
    SlotId.MADRUGADA: "da Madrugada",
}


def slot_popularity_info(slot_id: SlotId, effective_cap: int) -> dict[str, Any]:
    """Player-facing popularity category & natural phrase for a time-slot cap."""
    art = _SLOT_ARTICLES.get(slot_id, f"de {SLOT_META[slot_id]['name']}")
    if effective_cap <= 12:
        return {
            "popularity_tier": 1,
            "popularity_label": "Muito Baixa",
            "popularity_phrase": f"A faixa {art} está com popularidade muito baixa",
        }
    if effective_cap <= 17:
        return {
            "popularity_tier": 2,
            "popularity_label": "Baixa",
            "popularity_phrase": f"A faixa {art} está com baixa popularidade",
        }
    if effective_cap <= 24:
        return {
            "popularity_tier": 3,
            "popularity_label": "Normal",
            "popularity_phrase": f"A faixa {art} está com popularidade normal",
        }
    if effective_cap <= 32:
        return {
            "popularity_tier": 4,
            "popularity_label": "Muito Popular",
            "popularity_phrase": f"A faixa {art} está muito popular",
        }
    return {
        "popularity_tier": 5,
        "popularity_label": "Audiência Recorde",
        "popularity_phrase": f"A faixa {art} está com audiência recorde",
    }


def _allocate_proportional_ints(weights: dict[str, int], total: int) -> dict[str, int]:
    """Largest-remainder integer allocation that rounds down on remainder ties instead of favoring turn order."""
    if total <= 0 or not weights:
        return {k: 0 for k in weights}
    w_sum = sum(max(0.0, v) for v in weights.values())
    if w_sum <= 0:
        return {k: 0 for k in weights}

    exact = {k: (max(0.0, v) / w_sum) * total for k, v in weights.items()}
    floors = {k: int(math.floor(val)) for k, val in exact.items()}
    rem = total - sum(floors.values())
    if rem <= 0:
        return floors

    groups: dict[tuple[float, int], list[str]] = {}
    for k in weights.keys():
        key = (round(exact[k] - floors[k], 9), int(weights[k]))
        groups.setdefault(key, []).append(k)

    for gkey in sorted(groups.keys(), reverse=True):
        if rem <= 0:
            break
        grp = groups[gkey]
        if len(grp) <= rem:
            for k in grp:
                floors[k] += 1
            rem -= len(grp)
        else:
            # Tied group larger than remaining points -> round down fairly for all tied players
            break
    return floors


class GameRoom:
    """Pure Python deterministic engine for Classificação Etária Pocket v2."""

    def __init__(self, code: str, snapshot: RoomSnapshot | None = None) -> None:
        if snapshot is not None:
            self.state = snapshot.model_copy(deep=True)
        else:
            self.state = RoomSnapshot(
                room_code=code,
                max_turns=DEFAULT_MAX_TURNS,
                first_event_turn=DEFAULT_FIRST_EVENT_TURN,
                stacks={g: GenreStack(genre=g) for g in GenreId},
            )

    @property
    def code(self) -> str:
        return self.state.room_code

    def to_snapshot(self) -> RoomSnapshot:
        return self.state.model_copy(deep=True)

    @classmethod
    def from_snapshot(cls, snapshot: RoomSnapshot) -> GameRoom:
        return cls(code=snapshot.room_code, snapshot=snapshot)

    # ---------------- Lobby Management ----------------
    def add_player(
        self,
        name: str,
        is_bot: bool = False,
        broadcaster_id: str | None = None,
        bot_profile_id: str | None = None,
    ) -> PlayerState:
        if self.state.phase != "lobby":
            raise ValueError("A partida já começou!")
        if len(self.state.players) >= 6:
            raise ValueError("Sala lotada (máximo 6 emissoras).")

        pid = str(uuid.uuid4())[:8]
        used = {p.broadcaster_id for p in self.state.players.values()}
        if not broadcaster_id or broadcaster_id not in BROADCASTERS:
            avail = [b for b in BROADCASTERS if b not in used]
            broadcaster_id = avail[0] if avail else random.choice(list(BROADCASTERS.keys()))

        is_host = len(self.state.players) == 0 and not is_bot
        player = PlayerState(
            player_id=pid,
            name=name.strip()[:18] or f"Emissora {len(self.state.players) + 1}",
            broadcaster_id=broadcaster_id,
            is_bot=is_bot,
            bot_profile_id=bot_profile_id,
            is_host=is_host,
        )
        self.state.players[pid] = player
        self.state.player_order.append(pid)
        return player

    def add_bot(self, profile_id: str | None = None) -> PlayerState:
        used_names = {p.name for p in self.state.players.values()}
        cands = [n for n in BOT_NAMES if n not in used_names]
        name = cands[0] if cands else f"Bot TV {len(self.state.players) + 1}"
        if not profile_id and BOT_PROFILES:
            active_profiles = [bp for bp in BOT_PROFILES if bp.get("use_in_game", True)] or BOT_PROFILES
            used_profs = {p.bot_profile_id for p in self.state.players.values() if p.is_bot}
            unused = [bp["id"] for bp in active_profiles if bp["id"] not in used_profs]
            profile_id = random.choice(unused) if unused else random.choice([bp["id"] for bp in active_profiles])
        return self.add_player(name=name, is_bot=True, bot_profile_id=profile_id)

    def remove_player(self, pid: str) -> None:
        if pid in self.state.players:
            was_host = self.state.players[pid].is_host
            del self.state.players[pid]
            self.state.player_order = [p for p in self.state.player_order if p != pid]
            if was_host:
                for other_id in self.state.player_order:
                    if not self.state.players[other_id].is_bot:
                        self.state.players[other_id].is_host = True
                        break

    def set_broadcaster(self, pid: str, broadcaster_id: str) -> None:
        if self.state.phase == "lobby" and pid in self.state.players and broadcaster_id in BROADCASTERS:
            self.state.players[pid].broadcaster_id = broadcaster_id

    # ---------------- Physical Stack & Card Helpers (100% Conservation) ----------------
    def _init_stacks(self) -> None:
        self.state.stacks = {g: GenreStack(genre=g, cards=[], reserve=[]) for g in GenreId}
        by_g: dict[GenreId, list[int]] = {g: [] for g in GenreId}
        for c in ALL_CARDS:
            by_g[c.genre].append(c.id)
        for g, cids in by_g.items():
            random.shuffle(cids)
            init_n = max(0, min(MAX_STACK_CARDS, len(cids), int(DEFAULT_INITIAL_DEMAND.get(g, INITIAL_STACK_CARDS))))
            self.state.stacks[g].cards = cids[:init_n]
            self.state.stacks[g].reserve = cids[init_n:]

    def _draw_from_stack(self, genre: GenreId) -> int | None:
        """Draw 1 physical card directly from a Demand Stack (reduces its demand by 1)."""
        stack = self.state.stacks[genre]
        if stack.cards:
            return stack.cards.pop()
        return None

    def _draw_random(self) -> int | None:
        non_empty = [g for g in GenreId if self.state.stacks[g].cards]
        if not non_empty:
            return None
        return self.state.stacks[random.choice(non_empty)].cards.pop()

    def _return_overwritten_to_demand_stack(self, cid: int) -> bool:
        """When a real attraction is replaced/discarded, return it to its Demand Stack & shuffle!"""
        card = CARDS_BY_ID[cid]
        if card.is_intern:
            return False  # Interns/influencers never enter physical stacks
        st = self.state.stacks[card.genre]
        if len(st.cards) < MAX_STACK_CARDS:
            st.cards.append(cid)
            random.shuffle(st.cards)
            return True
        st.reserve.append(cid)
        return False

    def _discard_random_from_hand(self, player: PlayerState) -> Card | None:
        """Discard 1 random card from a player's hand, returning real cards to their Demand Stack."""
        if not player.hand:
            return None
        cid = random.choice(player.hand)
        player.hand.remove(cid)
        self._return_overwritten_to_demand_stack(cid)
        return CARDS_BY_ID[cid]

    def _adjust_demand_tokens(self, genre: GenreId, delta: int) -> int:
        """Physically move cards between Reserve and Demand Stack (strictly 0..12 cards!)."""
        st = self.state.stacks[genre]
        old = len(st.cards)
        if delta > 0:
            space = max(0, MAX_STACK_CARDS - len(st.cards))
            move = min(delta, space, len(st.reserve))
            if move > 0:
                random.shuffle(st.reserve)
                for _ in range(move):
                    st.cards.insert(0, st.reserve.pop())
        elif delta < 0:
            move = min(-delta, len(st.cards))
            for _ in range(move):
                st.reserve.append(st.cards.pop(0))
        return len(st.cards) - old

    def effective_card_cost(self, player: PlayerState, card: Card) -> int:
        cost = card.cost
        if player.broadcaster_id == "record" and card.genre in (GenreId.DRAMATURGIA, GenreId.INFANTIL):
            cost -= b_val("record", "genre_discount", 1)
        ev = self.state.current_event or {}
        if ev.get("discount_genre") == card.genre.value:
            cost -= 1
        if ev.get("discount_all"):
            cost -= int(ev["discount_all"])
        if player.next_play_discount > 0:
            cost -= player.next_play_discount
        return max(0, cost)

    def can_place_in_slot(
        self, player: PlayerState, card: Card, slot_id: SlotId, use_trump: bool = False
    ) -> bool:
        entry = player.schedule[slot_id]
        if entry.contract_left > 0 and card.ability_type != "break_contract":
            return False
        ev = self.state.current_event or {}
        if ev.get("ignore_age") or player.ignore_age_this_turn:
            return True
        if use_trump and not player.trump_used and player.broadcaster_id == "record":
            return True
        return AGE_ORDER[card.age.value] <= SLOT_META[slot_id]["max_age"]

    def valid_slots_for_card(
        self, player: PlayerState, card: Card, use_trump: bool = False
    ) -> list[SlotId]:
        return [s for s in SLOT_ORDER if self.can_place_in_slot(player, card, s, use_trump)]

    def priority_order(self) -> list[str]:
        order = self.state.player_order
        if not order:
            return []
        idx = self.state.priority_index % len(order)
        return order[idx:] + order[:idx]

    # ---------------- Match Lifecycle ----------------
    def start_game(self) -> None:
        if len(self.state.players) < 2:
            self.add_bot()

        self._init_stacks()
        self.state.turn = 1
        self.state.priority_index = 0
        self.state.used_events = []
        self.state.last_draft_results = []
        self.state.last_resolution = []
        self.state.last_ibope_summary = {}
        self.state.last_stack_changes = {}
        self.state.match_log = []
        self.state.final_standings = []
        self.state.reveal_acks = []

        for pid in self.state.player_order:
            p = self.state.players[pid]
            p.cash = BROADCASTERS[p.broadcaster_id].starting_cash
            p.hand = []
            # Start with all 5 slots airing basic Intervalo Comercial!
            p.schedule = {s: SlotEntry(kind="commercial") for s in SLOT_ORDER}
            p.trump_used = False
            p.ignore_age_this_turn = False
            p.next_play_discount = 0
            p.shielded = False
            p.pending_draft = None
            p.pending_action = None
            p.discarded_genres_until_draft = []
            p.indie_offers = []
            p.total_ibope = 0
            p.round_ibope_history = []
            # Deal 3 starting cards from random stacks (no hand limit!)
            for _ in range(3):
                cid = self._draw_random()
                if cid is not None:
                    p.hand.append(cid)

        self._begin_turn()

    def _begin_turn(self) -> None:
        # Determine who has a Shield currently airing (or Rede Vida permanent shield!)
        shielded_pids = {
            pid
            for pid, pl in self.state.players.items()
            if pl.broadcaster_id == "redevida"
            or any(
                se.kind == "attraction" and se.card_id and CARDS_BY_ID[se.card_id].ability_type == "shield"
                for se in pl.schedule.values()
            )
        }

        event: dict[str, Any] | None = None
        if self.state.turn >= self.state.first_event_turn and TV_EVENTS:
            pool = [
                e
                for e in TV_EVENTS
                if e.get("enabled", True)
                and e["id"] not in self.state.used_events
                and self.state.turn >= int(e.get("min_turn", 1))
            ]
            if not pool:
                pool = [e for e in TV_EVENTS if e.get("enabled", True) and self.state.turn >= int(e.get("min_turn", 1))]
            if pool:
                event = dict(random.choice(pool))
                self.state.used_events.append(event["id"])

                for g_str, delta in event.get("stack_deltas", {}).items():
                    self._adjust_demand_tokens(GenreId(g_str), int(delta))

        for pid in self.state.player_order:
            p = self.state.players[pid]
            p.pending_draft = None
            p.pending_action = None
            p.ignore_age_this_turn = False
            p.shielded = pid in shielded_pids
            if event and event.get("cash_all"):
                p.cash += int(event["cash_all"])
            if event and p.broadcaster_id == "tvbrasil":
                p.cash += b_val("tvbrasil", "event_cash", 1)

        # Event-driven random hand discards (returning real cards to Demand Stacks!)
        d_rule = event.get("discard_rule") if event else None
        discard_notes: list[str] = []
        if d_rule and self.state.player_order:
            if d_rule == "over_2":
                for pid in self.priority_order():
                    p = self.state.players[pid]
                    if len(p.hand) > 2 and not p.shielded:
                        lost = self._discard_random_from_hand(p)
                        if lost:
                            discard_notes.append(f"{p.name} perdeu {lost.name}")
            elif d_rule == "non_last":
                min_ib = min(p.total_ibope for p in self.state.players.values())
                last_pids = {pid for pid, pl in self.state.players.items() if pl.total_ibope == min_ib}
                for pid in self.priority_order():
                    p = self.state.players[pid]
                    if pid in last_pids:
                        p.cash += 2
                        discard_notes.append(f"{p.name} recebeu +2$ (último lugar)")
                    elif p.hand and not p.shielded:
                        lost = self._discard_random_from_hand(p)
                        if lost:
                            discard_notes.append(f"{p.name} perdeu {lost.name}")
            elif d_rule == "hoarders_4":
                for pid in self.priority_order():
                    p = self.state.players[pid]
                    if len(p.hand) >= 4 and not p.shielded:
                        lost = self._discard_random_from_hand(p)
                        if lost:
                            discard_notes.append(f"{p.name} perdeu {lost.name}")
        if event is not None and discard_notes:
            event["discard_notes"] = discard_notes

        self.state.current_event = event

        self.state.last_draft_results = []
        self.state.phase = "draft"
        self._schedule_bot_drafts()
        if self._all_drafts_submitted():
            self._resolve_drafts_and_open_action()

    # ---------------- Voluntary Hand Discard Back to Demand Stack ----------------
    def discard_hand_card(self, pid: str, card_id: int) -> dict[str, Any]:
        """Return a real card from hand back into its genre Demand Stack & shuffle.

        If the player then drafts from the same stack, they receive an Estagiário/Influencer
        and that stack's demand is NOT reduced.
        """
        if self.state.phase not in ("draft", "action"):
            raise ValueError("Só é possível devolver cartas da mão durante a contratação ou programação.")
        p = self.state.players.get(pid)
        if not p:
            raise ValueError("Jogador não encontrado.")
        if self.state.phase == "draft" and p.pending_draft is not None:
            raise ValueError("Você já confirmou sua contratação nesta rodada.")
        if self.state.phase == "action" and p.pending_action is not None:
            raise ValueError("Você já confirmou sua programação nesta rodada.")
        if card_id not in p.hand:
            raise ValueError("Essa carta não está na sua mão.")

        card = CARDS_BY_ID[card_id]
        if card.is_intern:
            raise ValueError("Estagiários/Influencers não pertencem aos baralhos de demanda.")

        p.hand.remove(card_id)
        returned_to_stack = self._return_overwritten_to_demand_stack(card_id)
        if card.genre.value not in p.discarded_genres_until_draft:
            p.discarded_genres_until_draft.append(card.genre.value)

        return {
            "card_id": card.id,
            "card_name": card.name,
            "genre": card.genre.value,
            "returned_to_stack": returned_to_stack,
        }

    # ---------------- Phase 1: Simultaneous Free Draft ----------------
    def submit_draft(self, pid: str, sub: DraftSubmission) -> bool:
        if self.state.phase != "draft":
            raise ValueError("Não estamos na fase de contratação de talentos.")
        p = self.state.players.get(pid)
        if not p:
            raise ValueError("Jogador não encontrado.")
        p.pending_draft = sub
        if self._all_drafts_submitted():
            self._resolve_drafts_and_open_action()
            return True
        return False

    def _schedule_bot_drafts(self) -> None:
        for pid in self.state.player_order:
            p = self.state.players[pid]
            if p.is_bot and p.pending_draft is None:
                p.pending_draft = choose_bot_draft(self, p)

    def _all_drafts_submitted(self) -> bool:
        return all(p.pending_draft is not None for p in self.state.players.values())

    def _resolve_drafts_and_open_action(self) -> None:
        order = self.priority_order()
        draft_results: list[dict[str, Any]] = []
        all_indie_ids = list(INDEPENDENT_SHOWS.keys())

        for pid in order:
            p = self.state.players[pid]
            dsub = p.pending_draft or DraftSubmission(genre=GenreId.AUDITORIO)
            p.pending_draft = None

            discarded_same = dsub.genre.value in p.discarded_genres_until_draft
            p.discarded_genres_until_draft = []

            was_intern = False
            intern_reason: str | None = None
            if discarded_same:
                # Player discarded a card to this same stack -> receives Estagiário without touching demand!
                cid = INTERN_CARDS[dsub.genre].id
                was_intern = True
                intern_reason = "discarded_same_stack"
            else:
                cid = self._draw_from_stack(dsub.genre)
                if cid is None:
                    # Stack could not supply -> grant weak Estagiário/Influencer without touching stack!
                    cid = INTERN_CARDS[dsub.genre].id
                    was_intern = True
                    intern_reason = "empty_stack"
            p.hand.append(cid)
            card = CARDS_BY_ID[cid]
            draft_results.append(
                {
                    "player_id": p.player_id,
                    "player_name": p.name,
                    "genre": dsub.genre.value,
                    "card_id": card.id,
                    "card_name": card.name,
                    "was_intern": was_intern,
                    "intern_reason": intern_reason,
                }
            )
            # Roll 2 distinct Independent Show proposals for Phase 2 ("Alugar Horário")
            p.indie_offers = random.sample(all_indie_ids, k=min(2, len(all_indie_ids)))

        self.state.last_draft_results = draft_results
        self.state.phase = "action"
        self._schedule_bot_actions()
        if self._all_actions_submitted():
            self._resolve_actions_and_compute_ibope()

    # ---------------- Phase 2: Simultaneous Program Action ----------------
    def submit_action(self, pid: str, sub: TurnSubmission) -> bool:
        if self.state.phase != "action":
            raise ValueError("Não estamos na fase de programação.")
        p = self.state.players.get(pid)
        if not p:
            raise ValueError("Jogador não encontrado.")

        if sub.use_trump and p.trump_used:
            raise ValueError("Você já usou o trunfo da sua emissora nesta partida!")

        if sub.action == "play":
            if sub.card_id is None or sub.card_id not in p.hand:
                raise ValueError("Carta inválida ou não está na sua mão.")
            if sub.slot_id is None:
                raise ValueError("Escolha um horário da grade (Manhã a Madrugada).")
            card = CARDS_BY_ID[sub.card_id]
            entry = p.schedule[sub.slot_id]
            if entry.contract_left > 0 and card.ability_type != "break_contract":
                raise ValueError(
                    f"Horário travado em contrato! Restam {entry.contract_left} rodada(s)."
                )
            if not self.can_place_in_slot(p, card, sub.slot_id, use_trump=sub.use_trump):
                max_lbl = SLOT_META[sub.slot_id]["max_age_label"]
                raise ValueError(
                    f"{card.name} (C.E. {card.age.value}) não pode passar em {SLOT_META[sub.slot_id]['name']} (máx. {max_lbl})!"
                )
            projected_cash = p.cash + (6 if sub.use_trump and p.broadcaster_id == "sbt" else (2 if sub.use_trump and p.broadcaster_id == "record" else 0))
            cost = self.effective_card_cost(p, card)
            if projected_cash < cost:
                raise ValueError(f"Dinheiro insuficiente! Precisa de {cost}.")

        elif sub.action == "rent":
            if sub.slot_id is None:
                raise ValueError("Escolha um horário para alugar.")
            if not sub.indie_id or sub.indie_id not in INDEPENDENT_SHOWS:
                raise ValueError("Proposta de Produção Independente inválida.")
            if p.indie_offers and sub.indie_id not in p.indie_offers:
                raise ValueError("Essa proposta não está disponível nesta rodada.")
            entry = p.schedule[sub.slot_id]
            if entry.contract_left > 0:
                raise ValueError(
                    f"Esse horário já está sob contrato ({entry.contract_left} rodada(s) restantes)."
                )

        p.pending_action = sub
        if self._all_actions_submitted():
            self._resolve_actions_and_compute_ibope()
            return True
        return False

    def _schedule_bot_actions(self) -> None:
        for pid in self.state.player_order:
            p = self.state.players[pid]
            if p.is_bot and p.pending_action is None:
                p.pending_action = choose_bot_action(self, p)

    def _all_actions_submitted(self) -> bool:
        return all(p.pending_action is not None for p in self.state.players.values())

    # ---------------- Phase 3: Joint Resolution + Schedule Run + Per-Slot IBOPE ----------------
    def _resolve_actions_and_compute_ibope(self) -> None:
        order = self.priority_order()
        ev = self.state.current_event or {}
        demand_before = {g.value: self.state.stacks[g].demand_size for g in GenreId}
        resolution_logs: dict[str, dict[str, Any]] = {}
        active_trumps: dict[str, dict[str, Any]] = {}
        kept_players: set[str] = set()
        played_this_turn: dict[str, tuple[SlotId, int, bool]] = {}  # pid -> (slot, cid, broke_contract)

        # Pass A: Trumps & Main Actions in deterministic priority order
        for pid in order:
            p = self.state.players[pid]
            sub = p.pending_action or TurnSubmission(action="keep")
            p.pending_action = None

            entry: dict[str, Any] = {
                "player_id": p.player_id,
                "player_name": p.name,
                "broadcaster_id": p.broadcaster_id,
                "action": sub.action,
                "card": None,
                "indie": None,
                "slot_id": sub.slot_id.value if sub.slot_id else None,
                "headline": "",
                "effects": [],
                "cash_earned": 0,
                "ibope_earned": 0,
                "special_fx": None,
            }

            # 1. Once-per-game Broadcaster Trump (driven by engine/data/broadcasters.json!)
            if sub.use_trump and not p.trump_used:
                p.trump_used = True
                spec = BROADCASTERS[p.broadcaster_id]
                target_g = sub.trump_genre or GenreId.AUDITORIO
                if p.broadcaster_id == "globo":
                    add_n = b_val("globo", "trump_stack_add", 3)
                    gb = b_val("globo", "trump_genre_bonus", 6)
                    self._adjust_demand_tokens(target_g, add_n)
                    active_trumps[pid] = {"kind": "globo", "genre": target_g}
                    entry["effects"].append(
                        {"icon": "trump", "text": f"Trunfo {spec.trump_name}: +{add_n} {GENRE_META[target_g]['name']} e +{gb} pts"}
                    )
                elif p.broadcaster_id == "sbt":
                    tc = b_val("sbt", "trump_cash", 6)
                    gb = b_val("sbt", "trump_genre_bonus", 8)
                    p.cash += tc
                    active_trumps[pid] = {"kind": "sbt"}
                    entry["effects"].append({"icon": "cash", "text": f"Trunfo {spec.trump_name}: +{tc}$ e +{gb} pts Audit./Humor"})
                elif p.broadcaster_id == "record":
                    tc = b_val("record", "trump_cash", 2)
                    pb = b_val("record", "trump_played_bonus", 14)
                    p.ignore_age_this_turn = True
                    p.cash += tc
                    active_trumps[pid] = {"kind": "record"}
                    entry["effects"].append({"icon": "unlock", "text": f"Trunfo {spec.trump_name}: C.E. livre, +{tc}$ e +{pb} pts na carta"})
                elif p.broadcaster_id == "band":
                    tc = b_val("band", "trump_cash", 3)
                    p.cash += tc
                    active_trumps[pid] = {"kind": "band"}
                    entry["effects"].append({"icon": "slot_madrugada", "text": f"Trunfo {spec.trump_name}: 2x audiência na Madrugada e +{tc}$"})
                elif p.broadcaster_id == "mtv":
                    dr = b_val("mtv", "trump_drain", 4)
                    ab = b_val("mtv", "trump_adult_bonus", 8)
                    self._adjust_demand_tokens(target_g, -dr)
                    active_trumps[pid] = {"kind": "mtv"}
                    entry["effects"].append(
                        {"icon": "trend_down", "text": f"Trunfo {spec.trump_name}: -{dr} {GENRE_META[target_g]['name']} e +{ab} pts 16/18"}
                    )
                elif p.broadcaster_id == "cultura":
                    g2 = sub.trump_genre_2 or (
                        GenreId.JORNALISMO if target_g != GenreId.JORNALISMO else GenreId.INFANTIL
                    )
                    add_n = b_val("cultura", "trump_stack_add", 2)
                    db = b_val("cultura", "trump_day_bonus", 12)
                    self._adjust_demand_tokens(target_g, add_n)
                    self._adjust_demand_tokens(g2, add_n)
                    active_trumps[pid] = {"kind": "cultura"}
                    entry["effects"].append(
                        {
                            "icon": "trend_up",
                            "text": f"Trunfo {spec.trump_name}: +{add_n} {GENRE_META[target_g]['short']}, +{add_n} {GENRE_META[g2]['short']} e +{db} pts Manhã/Tarde",
                        }
                    )
                elif p.broadcaster_id == "redetv":
                    tc = b_val("redetv", "trump_cash", 3)
                    st_n = b_val("redetv", "trump_steal", 12)
                    p.cash += tc
                    active_trumps[pid] = {"kind": "redetv"}
                    entry["effects"].append(
                        {"icon": "steal", "text": f"Trunfo {spec.trump_name}: rouba +{st_n} pts de cada rival e ganha +{tc}$!"}
                    )
                elif p.broadcaster_id == "manchete":
                    add_n = b_val("manchete", "trump_stack_add", 2)
                    bb = b_val("manchete", "trump_best_bonus", 14)
                    self._adjust_demand_tokens(GenreId.DRAMATURGIA, add_n)
                    self._adjust_demand_tokens(GenreId.INFANTIL, add_n)
                    active_trumps[pid] = {"kind": "manchete"}
                    entry["effects"].append(
                        {"icon": "trump", "text": f"Trunfo {spec.trump_name}: +{bb} pts Drama/Humor e +{add_n} nos baralhos!"}
                    )
                elif p.broadcaster_id == "redevida":
                    tc = b_val("redevida", "trump_cash", 3)
                    lb = b_val("redevida", "trump_livre_bonus", 8)
                    p.cash += tc
                    active_trumps[pid] = {"kind": "redevida"}
                    entry["effects"].append(
                        {"icon": "shield", "text": f"Trunfo {spec.trump_name}: +{lb} pts em todas C.E. Livre e +{tc}$!"}
                    )
                elif p.broadcaster_id == "tvbrasil":
                    add_n = b_val("tvbrasil", "trump_lowest_add", 2)
                    ab = b_val("tvbrasil", "trump_all_bonus", 6)
                    low_g = min(GenreId, key=lambda g: self.state.stacks[g].demand_size)
                    self._adjust_demand_tokens(low_g, add_n)
                    active_trumps[pid] = {"kind": "tvbrasil"}
                    entry["effects"].append(
                        {"icon": "tv", "text": f"Trunfo {spec.trump_name}: +{ab} pts em todas atrações e +{add_n} {GENRE_META[low_g]['short']}!"}
                    )

            # 2. Main Action
            if sub.action == "play" and sub.card_id is not None and sub.slot_id is not None:
                card = CARDS_BY_ID[sub.card_id]
                cost = self.effective_card_cost(p, card)
                p.cash = max(0, p.cash - cost)
                p.next_play_discount = 0
                if sub.card_id in p.hand:
                    p.hand.remove(sub.card_id)

                old_slot = p.schedule[sub.slot_id]
                broke_contract = False
                if old_slot.kind == "attraction" and old_slot.card_id is not None:
                    old_card = CARDS_BY_ID[old_slot.card_id]
                    returned = self._return_overwritten_to_demand_stack(old_slot.card_id)
                    suffix = " (voltou pro baralho)" if returned else ""
                    entry["effects"].append({"icon": "swap", "text": f"Substituiu {old_card.name}{suffix}"})
                elif old_slot.kind == "indie" and old_slot.contract_left > 0:
                    broke_contract = True
                    ind_name = INDEPENDENT_SHOWS[old_slot.indie_id].name if old_slot.indie_id in INDEPENDENT_SHOWS else "Contrato"
                    entry["effects"].append({"icon": "unlock", "text": f"Quebrou contrato de {ind_name} (+8 pts!)"})

                p.schedule[sub.slot_id] = SlotEntry(
                    kind="attraction", card_id=card.id, contract_left=0, turns_on_air=0
                )
                played_this_turn[pid] = (sub.slot_id, card.id, broke_contract)
                entry["card"] = card.model_dump()
                entry["headline"] = f"{card.name} em {SLOT_META[sub.slot_id]['name']}"
                if p.broadcaster_id == "manchete" and card.genre == GenreId.DRAMATURGIA:
                    rep = b_val("manchete", "drama_play_replenish", 1)
                    if rep > 0:
                        self._adjust_demand_tokens(GenreId.DRAMATURGIA, rep)
                        entry["effects"].append({"icon": "trend_up", "text": f"Manchete: +{rep} carta em Drama"})
                self._resolve_on_play_ability(p, card, entry)

            elif sub.action == "rent" and sub.slot_id is not None and sub.indie_id in INDEPENDENT_SHOWS:
                indie = INDEPENDENT_SHOWS[sub.indie_id]
                old_slot = p.schedule[sub.slot_id]
                if old_slot.kind == "attraction" and old_slot.card_id is not None:
                    old_card = CARDS_BY_ID[old_slot.card_id]
                    self._return_overwritten_to_demand_stack(old_slot.card_id)
                    entry["effects"].append({"icon": "swap", "text": f"Substituiu {old_card.name} (voltou pro baralho)"})

                contract_dur = max(1, indie.contract_turns - (1 if p.broadcaster_id == "redetv" else 0))
                rent_bonus = int(SLOT_META[sub.slot_id]["rent_bonus"])
                redetv_bonus = b_val("redetv", "rent_extra_cash", 2) if p.broadcaster_id == "redetv" else 0
                ev_indie_bonus = int(ev.get("extra_indie_cash", 0))
                upfront = indie.upfront_cash + rent_bonus + redetv_bonus + ev_indie_bonus
                p.cash += upfront
                entry["cash_earned"] += upfront

                p.schedule[sub.slot_id] = SlotEntry(
                    kind="indie",
                    indie_id=indie.id,
                    contract_left=contract_dur,
                    turns_on_air=0,
                )
                entry["indie"] = indie.model_dump()
                entry["headline"] = f"Alugou {SLOT_META[sub.slot_id]['name']}: {indie.name}"
                entry["effects"].append(
                    {
                        "icon": "commercials",
                        "text": f"Assinatura +{upfront}$ · Contrato {contract_dur} rodada(s)",
                    }
                )
                # Upfront Independent Show perks
                if indie.effect_type == "draw_one":
                    top_g = max(GenreId, key=lambda g: self.state.stacks[g].demand_size)
                    drawn_cid = self._draw_from_stack(top_g)
                    if drawn_cid is not None:
                        p.hand.append(drawn_cid)
                        entry["effects"].append({"icon": "draw", "text": f"Polishop: +1 carta de {GENRE_META[top_g]['short']}"})
                elif indie.effect_type == "next_discount":
                    p.next_play_discount += 2
                    entry["effects"].append({"icon": "cash", "text": "Tekpix: próxima atração custa -2$"})
                elif indie.effect_type == "piao_cash":
                    roll = random.randint(1, 6)
                    eff = min(6, roll + (1 if p.broadcaster_id == "sbt" else 0))
                    bonus = 3 if eff >= 4 else 1
                    p.cash += bonus
                    entry["cash_earned"] += bonus
                    entry["special_fx"] = {"kind": "piao", "roll": roll, "success": eff >= 4}
                    entry["effects"].append({"icon": "piao", "text": f"Pião Tele Sena ({roll}): +{bonus}$ extra!"})

            else:
                kept_players.add(pid)
                no_fat = p.broadcaster_id == "cultura" or bool(ev.get("no_fatigue"))
                entry["headline"] = "Manteve a Grade Atual"
                entry["effects"].append(
                    {
                        "icon": "clock",
                        "text": "Sem fadiga (Acervo Clássico!)" if no_fat else "Fadiga de reprise (-4 pts por atração nesta rodada)",
                    }
                )

            resolution_logs[pid] = entry

        # Pass B: Recurring Schedule Effects (Cash, Shield, Demand Updates, Turns-on-Air)
        slot_cash: dict[str, dict[SlotId, int]] = {pid: {s: 0 for s in SLOT_ORDER} for pid in order}
        slot_fx: dict[str, dict[SlotId, list[dict[str, Any]]]] = {pid: {s: [] for s in SLOT_ORDER} for pid in order}
        for pid in order:
            p = self.state.players[pid]
            entry = resolution_logs[pid]
            turn_cash = 0
            sbt_first_comm = False
            teleton_cash_given = False

            if pid in played_this_turn:
                p_sid, _, broke_c = played_this_turn[pid]
                slot_fx[pid][p_sid].append(
                    {"kind": "debut", "icon": "unlock" if broke_c else "play", "text": "Quebrou Contrato!" if broke_c else "Estreia!"}
                )
            elif entry.get("action") == "rent" and entry.get("slot_id"):
                slot_fx[pid][SlotId(entry["slot_id"])].append(
                    {"kind": "debut", "icon": "contract", "text": "Novo Contrato!"}
                )

            for slot_id in SLOT_ORDER:
                se = p.schedule[slot_id]
                if se.kind == "commercial":
                    gain = int(DEFAULT_IBOPE_SCALE.get("commercial_cash", 1)) + int(ev.get("extra_commercial_cash", 0))
                    if p.broadcaster_id == "sbt" and not sbt_first_comm:
                        gain += b_val("sbt", "first_comm_cash", 1)
                        sbt_first_comm = True
                    turn_cash += gain
                    slot_cash[pid][slot_id] += gain
                elif se.kind == "indie" and se.indie_id in INDEPENDENT_SHOWS:
                    indie = INDEPENDENT_SHOWS[se.indie_id]
                    gain = indie.per_turn_cash + int(ev.get("extra_commercial_cash", 0))
                    if indie.effect_type == "prime_recurring" and slot_id in (
                        SlotId.NOITE,
                        SlotId.HORARIO_NOBRE,
                        SlotId.MADRUGADA,
                    ):
                        gain += 1
                    elif indie.effect_type == "rival_tax":
                        rivals_airing = sum(
                            1
                            for other in self.state.players.values()
                            if other.player_id != pid and other.schedule[slot_id].kind == "attraction"
                        )
                        if rivals_airing > 0:
                            gain += rivals_airing
                            slot_fx[pid][slot_id].append(
                                {"kind": "cash", "icon": "steal", "text": f"Quiz 0900 +{rivals_airing}$"}
                            )
                            entry["effects"].append(
                                {"icon": "steal", "text": f"Quiz 0900: +{rivals_airing}$ nas ligações dos rivais!"}
                            )
                    elif indie.effect_type == "replenish_lowest":
                        low_g = min(GenreId, key=lambda g: self.state.stacks[g].demand_size)
                        if self._adjust_demand_tokens(low_g, 1) > 0:
                            slot_fx[pid][slot_id].append(
                                {"kind": "demand_up", "icon": "trend_up", "text": f"+1 {GENRE_META[low_g]['short']}"}
                            )
                            entry["effects"].append(
                                {"icon": "trend_up", "text": f"Top Therm: +1 {GENRE_META[low_g]['short']}"}
                            )
                    turn_cash += gain
                    slot_cash[pid][slot_id] += gain
                elif se.kind == "attraction" and se.card_id is not None:
                    se.turns_on_air += 1
                    card = CARDS_BY_ID[se.card_id]
                    s_cash = 0
                    if card.base_cash:
                        s_cash += card.base_cash
                    if card.ability_type == "merchan":
                        d = self.state.stacks[card.genre].demand_size
                        m_thr = int(card_param(card, "demand_threshold", 8))
                        m_cash = (
                            int(card_param(card, "high_cash", 2))
                            if d >= m_thr
                            else int(card_param(card, "base_cash", 1))
                        )
                        s_cash += m_cash
                        slot_fx[pid][slot_id].append({"kind": "cash", "icon": "cash", "text": f"Merchan +{m_cash}$"})
                    if card.ability_type == "shield":
                        p.shielded = True
                        slot_fx[pid][slot_id].append({"kind": "shield", "icon": "shield", "text": "Blindagem"})
                    if p.broadcaster_id == "band" and slot_id == SlotId.MADRUGADA:
                        b_lc = b_val("band", "late_cash", 1)
                        s_cash += b_lc
                        if b_lc > 0:
                            slot_fx[pid][slot_id].append({"kind": "cash", "icon": "cash", "text": f"Band +{b_lc}$"})
                    if ev.get("livre_bonus_cash") and card.age.value == "L" and not teleton_cash_given:
                        t_c = int(ev["livre_bonus_cash"])
                        s_cash += t_c
                        teleton_cash_given = True
                        slot_fx[pid][slot_id].append({"kind": "cash", "icon": "cash", "text": f"Teleton +{t_c}$"})
                    if card.ability_type == "sabotage_rival_genre":
                        rival_genres: dict[GenreId, int] = {}
                        for other in self.state.players.values():
                            if other.player_id == pid:
                                continue
                            ose = other.schedule[slot_id]
                            if ose.kind == "attraction" and ose.card_id is not None:
                                og = CARDS_BY_ID[ose.card_id].genre
                                rival_genres[og] = rival_genres.get(og, 0) + 1
                        s_drain = int(card_param(card, "drain_amount", 1))
                        if rival_genres and s_drain > 0:
                            victim_g = max(rival_genres.keys(), key=lambda g: rival_genres[g])
                            if self._adjust_demand_tokens(victim_g, -s_drain) < 0:
                                slot_fx[pid][slot_id].append(
                                    {"kind": "demand_down", "icon": "trend_down", "text": f"-{s_drain} {GENRE_META[victim_g]['short']}"}
                                )
                                entry["effects"].append(
                                    {"icon": "trend_down", "text": f"{card.name}: -{s_drain} {GENRE_META[victim_g]['short']} rival"}
                                )
                    if card.ability_type == "steal_cash":
                        if pid in played_this_turn and played_this_turn[pid][1] == card.id:
                            rivals = [
                                pl
                                for pl in self.state.players.values()
                                if pl.player_id != pid and not pl.shielded and pl.cash > 0
                            ]
                            sc_amt = int(card_param(card, "steal_amount", 3))
                            if rivals and sc_amt > 0:
                                target = max(rivals, key=lambda pl: pl.cash)
                                amt = min(sc_amt, target.cash)
                                target.cash -= amt
                                s_cash += amt
                                slot_fx[pid][slot_id].append(
                                    {"kind": "steal", "icon": "steal", "text": f"Roubou {amt}$!"}
                                )
                                entry["effects"].append(
                                    {"icon": "steal", "text": f"{card.name} roubou {amt}$ de {target.name}"}
                                )
                    if s_cash > 0:
                        turn_cash += s_cash
                        slot_cash[pid][slot_id] += s_cash

            if turn_cash > 0:
                p.cash += turn_cash
                entry["cash_earned"] += turn_cash
                entry["effects"].append({"icon": "cash", "text": f"Caixa da grade: +{turn_cash}$"})

        # Global names in play across all schedules for cross-board Brazilian TV combos!
        global_names = {
            CARDS_BY_ID[cid].name
            for pl in self.state.players.values()
            for cid in pl.played_card_ids()
        }

        # Pass C: Compute Pure-Integer Per-Slot Audience (Manhã -> Madrugada) + Dev Breakdown
        slot_power: dict[str, dict[SlotId, int]] = {pid: {} for pid in order}
        slot_components: dict[str, dict[SlotId, list[dict[str, Any]]]] = {pid: {} for pid in order}
        steal_share_slots: list[tuple[str, SlotId, str]] = []

        for pid in order:
            p = self.state.players[pid]
            b_spec = BROADCASTERS[p.broadcaster_id]
            entry = resolution_logs[pid]
            played_ids = p.played_card_ids()
            genre_counts: dict[GenreId, int] = {}
            for cid in played_ids:
                g = CARDS_BY_ID[cid].genre
                genre_counts[g] = genre_counts.get(g, 0) + 1

            prev_power = 0
            for idx, slot_id in enumerate(SLOT_ORDER):
                se = p.schedule[slot_id]
                comps: list[dict[str, Any]] = []
                if se.kind == "commercial":
                    power = int(DEFAULT_IBOPE_SCALE.get("commercial_power", 2))
                    comps.append({"label": "Intervalo Comercial", "value": power})
                elif se.kind == "indie":
                    indie = INDEPENDENT_SHOWS.get(se.indie_id or "")
                    power = 18 if (indie and indie.effect_type == "late_cult" and slot_id == SlotId.MADRUGADA) else 2
                    comps.append({"label": indie.name if indie else "Produção Independente", "value": power})
                    if p.broadcaster_id == "redetv":
                        rtv_b = b_val("redetv", "indie_power_bonus", 12)
                        power += rtv_b
                        comps.append({"label": f"Passiva {b_spec.name}", "value": rtv_b})
                elif se.kind == "attraction" and se.card_id is not None:
                    card = CARDS_BY_ID[se.card_id]
                    st_cards = self.state.stacks[card.genre].demand_size
                    mult = demand_multiplier(st_cards)
                    dem_cat = demand_category(st_cards)
                    raw_base = card.base_success * mult
                    power = raw_base
                    if card.is_intern:
                        power = min(power, 5)
                        comps.append(
                            {
                                "label": f"Estagiário ({card.base_success}×{mult}, máx. 5)",
                                "value": power,
                            }
                        )
                    else:
                        comps.append(
                            {
                                "label": f"Base {card.base_success} × {dem_cat} (×{mult})",
                                "value": raw_base,
                            }
                        )

                    # Card Abilities — 18 Pure, Per-Card Parameterized Archetypes (100% pure integers!)
                    ab = card.ability_type
                    param = card.ability_param
                    ab_before = power
                    if ab == "combo":
                        partner = param.get("partner")
                        if partner and partner in global_names:
                            c_base = int(card_param(card, "combo_bonus", 14))
                            c_boost = c_base * 2 if ev.get("double_combos") else c_base
                            power += c_boost
                            entry["special_fx"] = {"kind": "combo", "card": card.name, "partner": partner}
                            entry["effects"].append(
                                {"icon": "combo", "text": f"Combo {card.name} + {partner} (+{c_boost} pts!)"}
                            )
                        else:
                            power += int(card_param(card, "solo_bonus", 2))
                    elif ab == "evergreen":
                        max_st = int(card_param(card, "max_streak", 4))
                        per_t = int(card_param(card, "per_turn", 2))
                        streak = min(max_st, max(0, se.turns_on_air - 1))
                        if streak > 0:
                            power += per_t * streak
                    elif ab == "prev_slot_bonus":
                        if idx > 0 and p.schedule[SLOT_ORDER[idx - 1]].kind == "attraction":
                            hi_b = int(card_param(card, "high_bonus", 0))
                            thr = int(card_param(card, "prev_threshold", 20))
                            base_b = int(card_param(card, "audience_bonus", 7))
                            power += hi_b if (hi_b > 0 and prev_power >= thr) else base_b
                    elif ab == "timeslot_bonus":
                        ts_key = str(card_param(card, "timeslot", "noite_nobre_madrugada"))
                        if slot_matches_timeslot(slot_id.value, ts_key):
                            power += int(card_param(card, "audience_bonus", 8))
                    elif ab == "steal_share":
                        power += int(card_param(card, "audience_bonus", 2))
                        steal_share_slots.append((pid, slot_id, card.name, int(card_param(card, "steal_per_rival", 2))))
                    elif ab == "break_contract":
                        # Pure Debut: huge bonus ONLY on the debut turn when it broke an active contract!
                        if pid in played_this_turn and played_this_turn[pid][0] == slot_id and played_this_turn[pid][2]:
                            power += int(card_param(card, "break_bonus", 14))
                    elif ab == "sabotage_rival_genre":
                        power += int(card_param(card, "audience_bonus", 6))
                    elif ab == "bonus_genre_count":
                        g_val = param.get("genre", card.genre.value)
                        others = max(0, genre_counts.get(GenreId(g_val), 0) - 1)
                        power += int(card_param(card, "bonus_per_other", 7)) * others
                    elif ab == "shield":
                        power += int(card_param(card, "audience_bonus", 4))
                    elif ab == "piao":
                        roll = random.randint(1, 6)
                        eff = min(6, roll + (1 if p.broadcaster_id == "sbt" else 0))
                        thr = int(card_param(card, "threshold", 3))
                        win = eff > thr
                        disc = bool(card_param(card, "discard_rivals", False))
                        entry["special_fx"] = {"kind": "piao", "roll": roll, "success": win}
                        if win:
                            wb = int(card_param(card, "win_bonus", 11))
                            power += wb
                            if disc:
                                victims: list[str] = []
                                for other_pid in order:
                                    if other_pid == pid:
                                        continue
                                    opl = self.state.players[other_pid]
                                    if not opl.shielded and opl.hand:
                                        lost = self._discard_random_from_hand(opl)
                                        if lost:
                                            victims.append(f"{opl.name} ({lost.name})")
                                if victims:
                                    entry["effects"].append(
                                        {"icon": "piao", "text": f"Pião ({card.name}): {roll} -> +{wb} pts e descartou: {', '.join(victims)}"}
                                    )
                                else:
                                    entry["effects"].append({"icon": "piao", "text": f"Pião ({card.name}): {roll} -> +{wb} pts!"})
                            else:
                                entry["effects"].append({"icon": "piao", "text": f"Pião ({card.name}): {roll} -> +{wb} pts!"})
                        else:
                            mb = int(card_param(card, "miss_bonus", 3))
                            power += mb
                            entry["effects"].append({"icon": "piao", "text": f"Pião ({card.name}): {roll} (+{mb} pts)"})
                    elif ab == "dado":
                        roll = random.randint(1, 6)
                        eff = min(6, roll + (1 if p.broadcaster_id == "sbt" else 0))
                        thr = int(card_param(card, "win_threshold", 3))
                        win = eff >= thr
                        disc = bool(card_param(card, "discard_rival", False))
                        entry["special_fx"] = {"kind": "dado", "roll": roll, "success": win}
                        if win:
                            wb = int(card_param(card, "win_bonus", 9))
                            power += wb
                            if disc:
                                cands = [
                                    self.state.players[opid]
                                    for opid in order
                                    if opid != pid and not self.state.players[opid].shielded and self.state.players[opid].hand
                                ]
                                if cands:
                                    target = max(cands, key=lambda pl: len(pl.hand))
                                    lost = self._discard_random_from_hand(target)
                                    if lost:
                                        entry["effects"].append(
                                            {"icon": "dado", "text": f"Dado ({card.name}): {roll} -> +{wb} pts e {target.name} descartou {lost.name}!"}
                                        )
                                else:
                                    entry["effects"].append({"icon": "dado", "text": f"Dado ({card.name}): {roll} -> +{wb} pts!"})
                            else:
                                entry["effects"].append({"icon": "dado", "text": f"Dado ({card.name}): {roll} -> +{wb} pts!"})
                        else:
                            mb = int(card_param(card, "miss_bonus", 0))
                            power += mb
                            entry["effects"].append(
                                {"icon": "dado", "text": f"Dado ({card.name}): {roll} (+{mb} pts)" if mb > 0 else f"Dado ({card.name}): {roll} (Errou!)"}
                            )

                    if power != ab_before:
                        comps.append({"label": f"Habilidade ({ab})", "value": power - ab_before})
                        if ab == "combo" and param.get("partner") and param.get("partner") in global_names:
                            slot_fx[pid][slot_id].append(
                                {"kind": "combo", "icon": "combo", "text": f"COMBO + {param.get('partner')}!"}
                            )
                        elif ab == "piao":
                            sfx_r = entry.get("special_fx") or {}
                            slot_fx[pid][slot_id].append(
                                {"kind": "piao", "icon": "piao", "text": f"Pião: {sfx_r.get('roll', '?')}!", "success": bool(sfx_r.get("success"))}
                            )
                        elif ab == "dado":
                            sfx_r = entry.get("special_fx") or {}
                            slot_fx[pid][slot_id].append(
                                {"kind": "dado", "icon": "dado", "text": f"Dado: {sfx_r.get('roll', '?')}!" if sfx_r.get("success") else f"Dado: {sfx_r.get('roll', '?')}", "success": bool(sfx_r.get("success"))}
                            )
                        elif ab == "evergreen":
                            slot_fx[pid][slot_id].append({"kind": "buff", "icon": "evergreen", "text": f"Clássico {se.turns_on_air}x"})
                        elif ab in ("prev_slot_bonus", "timeslot_bonus", "bonus_genre_count", "break_contract"):
                            fx_names = {
                                "prev_slot_bonus": "Carona!",
                                "timeslot_bonus": f"Especialista ({SLOT_META[slot_id]['short']})!",
                                "bonus_genre_count": "Grade Temática!",
                                "break_contract": "Quebra de Contrato!",
                            }
                            slot_fx[pid][slot_id].append({"kind": "buff", "icon": "ibope", "text": fx_names[ab]})

                    # Broadcaster Passives (driven by engine/data/broadcasters.json — 100% pure integers!)
                    pas_before = power
                    if p.broadcaster_id == "globo" and slot_id == SlotId.HORARIO_NOBRE:
                        power += b_val("globo", "prime_bonus", 7)
                    elif p.broadcaster_id == "sbt" and card.genre == GenreId.AUDITORIO:
                        power += b_val("sbt", "auditorio_bonus", 1)
                    elif p.broadcaster_id == "record" and card.age.value == "L":
                        power += b_val("record", "livre_bonus", 3)
                    elif p.broadcaster_id == "band" and slot_id == SlotId.MADRUGADA:
                        power += (
                            b_val("band", "late_bonus_final", 7)
                            if self.state.turn >= 7
                            else b_val("band", "late_bonus_early", 4)
                        )
                    elif p.broadcaster_id == "mtv":
                        if card.age.value in ("16", "18"):
                            power += b_val("mtv", "adult_bonus", 7)
                        elif card.age.value == "14":
                            power += b_val("mtv", "age14_bonus", 3)
                    elif (
                        p.broadcaster_id == "cultura"
                        and slot_id in (SlotId.MANHA, SlotId.TARDE)
                        and (card.age.value == "L" or card.genre == GenreId.JORNALISMO)
                    ):
                        power += b_val("cultura", "day_bonus", 3)
                    elif (
                        p.broadcaster_id == "manchete"
                        and slot_id in (SlotId.TARDE, SlotId.NOITE)
                        and card.genre in (GenreId.DRAMATURGIA, GenreId.INFANTIL)
                    ):
                        power += b_val("manchete", "slot_genre_bonus", 4)
                    elif p.broadcaster_id == "redevida" and card.age.value == "L":
                        power += b_val("redevida", "livre_bonus", 4)
                    elif p.broadcaster_id == "tvbrasil" and card.genre in (GenreId.JORNALISMO, GenreId.ESPORTES):
                        power += b_val("tvbrasil", "genre_bonus", 4)

                    if power != pas_before:
                        comps.append({"label": f"Passiva {b_spec.name}", "value": power - pas_before})
                        slot_fx[pid][slot_id].append({"kind": "passive", "icon": "success", "text": f"Passiva {b_spec.name}"})

                    # Active Turn Trumps (pure integers!)
                    tr_before = power
                    tr = active_trumps.get(pid)
                    if tr:
                        if tr["kind"] == "globo" and card.genre == tr["genre"]:
                            power += b_val("globo", "trump_genre_bonus", 6)
                        elif tr["kind"] == "sbt" and card.genre in (GenreId.AUDITORIO, GenreId.INFANTIL):
                            power += b_val("sbt", "trump_genre_bonus", 8)
                        elif (
                            tr["kind"] == "record"
                            and pid in played_this_turn
                            and played_this_turn[pid][0] == slot_id
                        ):
                            power += b_val("record", "trump_played_bonus", 14)
                        elif tr["kind"] == "band" and slot_id == SlotId.MADRUGADA:
                            power *= 2
                        elif tr["kind"] == "mtv" and card.age.value in ("16", "18"):
                            power += b_val("mtv", "trump_adult_bonus", 8)
                        elif tr["kind"] == "redevida" and card.age.value == "L":
                            power += b_val("redevida", "trump_livre_bonus", 8)
                        elif tr["kind"] == "tvbrasil":
                            power += b_val("tvbrasil", "trump_all_bonus", 6)
                    if power != tr_before:
                        comps.append({"label": f"Trunfo {b_spec.trump_name}", "value": power - tr_before})
                        slot_fx[pid][slot_id].append({"kind": "trump", "icon": "trump", "text": f"Trunfo: {b_spec.trump_name}"})

                    # Event Audience Modifiers (pure integers!)
                    ev_before = power
                    b_map = ev.get("boost_genre_flat", {})
                    if card.genre.value in b_map:
                        power += int(b_map[card.genre.value])
                    if ev.get("adult_power_bonus") and card.age.value in ("16", "18"):
                        power += int(ev["adult_power_bonus"])
                    if ev.get("livre_power_bonus") and card.age.value == "L":
                        power += int(ev["livre_power_bonus"])
                    if (
                        ev.get("prime_jornalismo_double")
                        and slot_id == SlotId.HORARIO_NOBRE
                        and card.genre == GenreId.JORNALISMO
                    ):
                        power *= 2
                    if power != ev_before:
                        comps.append({"label": f"Evento ({ev.get('title', 'TV')})", "value": power - ev_before})
                        slot_fx[pid][slot_id].append({"kind": "event", "icon": ev.get("icon", "event_plantao"), "text": ev.get("title", "Evento")})

                    # Fatigue penalty if player chose "Manter Grade" (keep)
                    if (
                        pid in kept_players
                        and p.broadcaster_id != "cultura"
                        and ab != "evergreen"
                        and not ev.get("no_fatigue")
                    ):
                        fat_before = power
                        fat_pen = int(DEFAULT_IBOPE_SCALE.get("fatigue_penalty", 4))
                        power = max(1, power - fat_pen)
                        comps.append({"label": "Fadiga (Manter Grade)", "value": power - fat_before})
                        slot_fx[pid][slot_id].append({"kind": "fatigue", "icon": "clock", "text": "Fadiga de reprise"})
                else:
                    power = int(DEFAULT_IBOPE_SCALE.get("commercial_power", 2))
                    comps.append({"label": "Base", "value": power})

                slot_power[pid][slot_id] = max(0, int(power)) if se.kind == "commercial" and power == 0 else max(1, int(power))
                slot_components[pid][slot_id] = comps
                prev_power = slot_power[pid][slot_id]

            # Cultura Trump: +day_bonus on best slot in Manhã or Tarde
            if active_trumps.get(pid, {}).get("kind") == "cultura":
                best_mt = max((SlotId.MANHA, SlotId.TARDE), key=lambda s: slot_power[pid][s])
                c_tb = b_val("cultura", "trump_day_bonus", 12)
                slot_power[pid][best_mt] += c_tb
                slot_components[pid][best_mt].append({"label": f"Trunfo {b_spec.trump_name}", "value": c_tb})
                slot_fx[pid][best_mt].append({"kind": "trump", "icon": "trump", "text": f"Trunfo: {b_spec.trump_name}"})
            # Manchete Trump: +best_bonus on best Drama/Humor attraction slot
            if active_trumps.get(pid, {}).get("kind") == "manchete":
                dh_slots = [
                    s
                    for s in SLOT_ORDER
                    if p.schedule[s].kind == "attraction"
                    and p.schedule[s].card_id is not None
                    and CARDS_BY_ID[p.schedule[s].card_id].genre in (GenreId.DRAMATURGIA, GenreId.INFANTIL)
                ]
                if dh_slots:
                    best_dh = max(dh_slots, key=lambda s: slot_power[pid][s])
                    m_tb = b_val("manchete", "trump_best_bonus", 14)
                    slot_power[pid][best_dh] += m_tb
                    slot_components[pid][best_dh].append({"label": f"Trunfo {b_spec.trump_name}", "value": m_tb})
                    slot_fx[pid][best_dh].append({"kind": "trump", "icon": "trump", "text": f"Trunfo: {b_spec.trump_name}"})

        # Direct Share Steal pass (steal_share cards + RedeTV! trump — pure integers!)
        for thief_pid, s_id, cname, steal_amt in steal_share_slots:
            stolen_total = 0
            for other_pid in order:
                if other_pid == thief_pid:
                    continue
                other_p = self.state.players[other_pid]
                if other_p.shielded or other_p.schedule[s_id].kind != "attraction":
                    continue
                take = min(steal_amt, max(0, slot_power[other_pid][s_id] - 2))
                if take > 0:
                    slot_power[other_pid][s_id] -= take
                    slot_components[other_pid][s_id].append({"label": f"Guerra ({cname})", "value": -take})
                    slot_fx[other_pid][s_id].append({"kind": "fatigue", "icon": "steal", "text": f"Sofreu guerra ({cname})"})
                stolen_total += take
            if stolen_total > 0:
                slot_power[thief_pid][s_id] += stolen_total
                slot_components[thief_pid][s_id].append({"label": "Guerra de Audiência", "value": stolen_total})
                slot_fx[thief_pid][s_id].append({"kind": "steal", "icon": "steal", "text": "Guerra de Audiência!"})
                resolution_logs[thief_pid]["effects"].append(
                    {"icon": "steal", "text": f"{cname}: roubou +{stolen_total} pts em {SLOT_META[s_id]['name']}!"}
                )

        for pid, tr in active_trumps.items():
            if tr["kind"] == "redetv":
                p = self.state.players[pid]
                attr_slots = [s for s in SLOT_ORDER if p.schedule[s].kind == "attraction" and p.schedule[s].card_id]
                if attr_slots:
                    target_slot = max(
                        attr_slots,
                        key=lambda s: (AGE_ORDER[CARDS_BY_ID[p.schedule[s].card_id].age.value], SLOT_META[s]["ibope_cap"]),
                    )
                    rtv_steal = b_val("redetv", "trump_steal", 12)
                    stolen_total = 0
                    for other_pid in order:
                        if other_pid == pid:
                            continue
                        if self.state.players[other_pid].shielded:
                            continue
                        take = min(rtv_steal, max(0, slot_power[other_pid][target_slot] - 2))
                        if take > 0:
                            slot_power[other_pid][target_slot] -= take
                            slot_components[other_pid][target_slot].append({"label": "Trunfo RedeTV!", "value": -take})
                            slot_fx[other_pid][target_slot].append({"kind": "fatigue", "icon": "steal", "text": "Sofreu Trunfo RedeTV!"})
                        stolen_total += take
                    if stolen_total > 0:
                        slot_power[pid][target_slot] += stolen_total
                        slot_components[pid][target_slot].append({"label": "Trunfo RedeTV!", "value": stolen_total})
                        slot_fx[pid][target_slot].append({"kind": "trump", "icon": "trump", "text": "Trunfo RedeTV! Roubou share"})

        # Pass D: Distribute IBOPE per slot (default caps: 15+20+20+30+15 = 100!)
        n_players = max(1, len(order))
        ramp_base = float(DEFAULT_IBOPE_SCALE.get("turn_ramp_base", 0.25))
        ramp_step = float(DEFAULT_IBOPE_SCALE.get("turn_ramp_step", 0.025))
        norm_base = float(DEFAULT_IBOPE_SCALE.get("player_norm_base", 3.0))
        norm_fac = float(DEFAULT_IBOPE_SCALE.get("player_norm_factor", 0.80))
        turn_ramp = ramp_base + ramp_step * self.state.turn
        n_scale = (norm_base / max(norm_base, n_players * norm_fac)) * turn_ramp
        slot_caps_override = ev.get("slot_caps", {})
        cap_mult = float(ev.get("cap_multiplier", 1.0))

        round_ibope_by_player: dict[str, int] = {pid: 0 for pid in order}
        slot_breakdown: list[dict[str, Any]] = []
        total_cap_round = 0
        total_distributed_round = 0

        for slot_id in SLOT_ORDER:
            base_cap = int(slot_caps_override.get(slot_id.value, SLOT_META[slot_id]["ibope_cap"]))
            cap = max(5, int(round(base_cap * cap_mult)))
            pop_info = slot_popularity_info(slot_id, cap)
            total_cap_round += cap

            weights = {pid: slot_power[pid][slot_id] for pid in order}
            raw_sum = sum(weights.values())
            target_distributed = min(cap, int(round(raw_sum * n_scale)))
            alloc = _allocate_proportional_ints(weights, target_distributed)
            distributed = sum(alloc.values())
            tvs_off = max(0, cap - distributed)
            total_distributed_round += distributed

            # Troféu Imprensa bonus for slot leader!
            winner_pid = max(order, key=lambda pid: (alloc[pid], weights[pid])) if order else None
            bonus_winner = 0
            if ev.get("slot_winner_bonus") and winner_pid and alloc[winner_pid] >= 3:
                bonus_winner = int(ev["slot_winner_bonus"])
                round_ibope_by_player[winner_pid] += bonus_winner
                resolution_logs[winner_pid]["effects"].append(
                    {"icon": "crown", "text": f"Troféu Imprensa ({SLOT_META[slot_id]['name']}): +{bonus_winner} pts!"}
                )

            slot_players_detail = []
            for pid in order:
                round_ibope_by_player[pid] += alloc[pid]
                p = self.state.players[pid]
                se = p.schedule[slot_id]
                card_img = ""
                card_genre = None
                card_age = None
                indie_icon = None
                indie_accent = None
                if se.kind == "attraction" and se.card_id is not None:
                    c_obj = CARDS_BY_ID[se.card_id]
                    show_name = c_obj.name
                    card_img = c_obj.img
                    card_genre = c_obj.genre.value
                    card_age = c_obj.age.value
                elif se.kind == "indie" and se.indie_id in INDEPENDENT_SHOWS:
                    i_obj = INDEPENDENT_SHOWS[se.indie_id]
                    show_name = i_obj.name
                    indie_icon = i_obj.icon
                    indie_accent = i_obj.accent
                else:
                    show_name = "Intervalo Comercial"
                l_bonus = bonus_winner if pid == winner_pid else 0
                fx_list = list(slot_fx[pid][slot_id])
                if l_bonus > 0:
                    fx_list.append({"kind": "crown", "icon": "crown", "text": f"Troféu Imprensa +{l_bonus}!"})
                slot_players_detail.append(
                    {
                        "player_id": pid,
                        "player_name": p.name,
                        "broadcaster_id": p.broadcaster_id,
                        "show_name": show_name,
                        "kind": se.kind,
                        "card_img": card_img,
                        "card_genre": card_genre,
                        "card_age": card_age,
                        "indie_icon": indie_icon,
                        "indie_accent": indie_accent,
                        "contract_left": se.contract_left,
                        "slot_cash": slot_cash[pid][slot_id],
                        "slot_fx": fx_list,
                        "raw_power": weights[pid],
                        "share_pct": round((weights[pid] / max(1, raw_sum)) * 100.0, 1),
                        "slot_ibope": alloc[pid],
                        "leader_bonus": l_bonus,
                        "ibope": alloc[pid] + l_bonus,
                        "is_leader": pid == winner_pid and alloc[pid] > 0,
                        "components": slot_components[pid][slot_id],
                    }
                )
            slot_players_detail.sort(key=lambda x: (x["ibope"], x["raw_power"]), reverse=True)
            slot_breakdown.append(
                {
                    "slot_id": slot_id.value,
                    "slot_name": SLOT_META[slot_id]["name"],
                    "icon": SLOT_META[slot_id]["icon"],
                    "base_cap": SLOT_META[slot_id]["ibope_cap"],
                    "cap": cap,
                    "distributed": distributed,
                    "tvs_off": tvs_off,
                    "raw_sum": raw_sum,
                    "n_scale": round(n_scale, 4),
                    "popularity_tier": pop_info["popularity_tier"],
                    "popularity_label": pop_info["popularity_label"],
                    "popularity_phrase": pop_info["popularity_phrase"],
                    "players": slot_players_detail,
                }
            )

        # Decrement active contracts & accumulate player IBOPE
        player_round_summary: list[dict[str, Any]] = []
        for pid in order:
            p = self.state.players[pid]
            for slot_id in SLOT_ORDER:
                se = p.schedule[slot_id]
                if se.contract_left > 0:
                    se.contract_left -= 1
            earned = round_ibope_by_player[pid]
            prev_total = p.total_ibope
            p.total_ibope += earned
            p.round_ibope_history.append(earned)
            resolution_logs[pid]["ibope_earned"] = earned
            player_round_summary.append(
                {
                    "player_id": pid,
                    "player_name": p.name,
                    "broadcaster_id": p.broadcaster_id,
                    "prev_total_ibope": prev_total,
                    "round_ibope": earned,
                    "total_ibope": p.total_ibope,
                    "cash_after": p.cash,
                }
            )
        player_round_summary.sort(key=lambda x: (x["round_ibope"], x["total_ibope"]), reverse=True)

        self.state.last_resolution = [resolution_logs[pid] for pid in order]
        self.state.last_stack_changes = {
            g.value: self.state.stacks[g].demand_size - demand_before[g.value]
            for g in GenreId
            if self.state.stacks[g].demand_size != demand_before[g.value]
        }
        self.state.last_ibope_summary = {
            "turn": self.state.turn,
            "total_cap": total_cap_round,
            "total_distributed": total_distributed_round,
            "tvs_off": max(0, total_cap_round - total_distributed_round),
            "turn_ramp": round(turn_ramp, 4),
            "n_scale": round(n_scale, 4),
            "priority_order": [self.state.players[pid].name for pid in order],
            "players": player_round_summary,
            "slots": slot_breakdown,
        }

        self._open_reveal()

    def _resolve_on_play_ability(
        self, p: PlayerState, card: Card, entry: dict[str, Any]
    ) -> None:
        ab = card.ability_type
        param = card.ability_param
        if ab == "draw":
            cnt = int(card_param(card, "count", 2))
            drawn = 0
            for _ in range(cnt):
                cid = self._draw_random()
                if cid is not None:
                    p.hand.append(cid)
                    drawn += 1
            entry["effects"].append({"icon": "draw", "text": f"{card.name}: +{drawn} carta(s) extra"})
        elif ab == "all_draw":
            d_all = int(card_param(card, "draw_all", 1))
            for pl in self.state.players.values():
                for _ in range(d_all):
                    cid = self._draw_random()
                    if cid is not None:
                        pl.hand.append(cid)
            ec = int(card_param(card, "entry_cash", 3))
            p.cash += ec
            entry["cash_earned"] += ec
            entry["effects"].append({"icon": "users", "text": f"{card.name}: todos +{d_all} carta(s) e você +{ec}$"})
        elif ab == "boost_genre":
            g_val = param.get("genre", card.genre.value)
            add_n = int(card_param(card, "add_cards", 3))
            self._adjust_demand_tokens(GenreId(g_val), add_n)
            entry["effects"].append(
                {"icon": "trend_up", "text": f"{card.name}: +{add_n} cartas em {GENRE_META[GenreId(g_val)]['short']}"}
            )
        elif ab == "drain_top":
            d_amt = int(card_param(card, "drain_amount", 3))
            top_g = max(GenreId, key=lambda g: self.state.stacks[g].demand_size)
            self._adjust_demand_tokens(top_g, -d_amt)
            entry["effects"].append(
                {"icon": "trend_down", "text": f"{card.name}: -{d_amt} cartas em {GENRE_META[top_g]['short']}"}
            )

    def _open_reveal(self) -> None:
        self.state.match_log.append(
            {
                "turn": self.state.turn,
                "event": self.state.current_event,
                "drafts": [dict(d) for d in self.state.last_draft_results],
                "entries": [dict(e) for e in self.state.last_resolution],
                "ibope_summary": dict(self.state.last_ibope_summary),
                "stack_changes": dict(self.state.last_stack_changes),
            }
        )
        self.state.reveal_acks = [p.player_id for p in self.state.players.values() if p.is_bot]
        self.state.phase = "reveal"

    def ack_reveal(self, pid: str) -> bool:
        if self.state.phase != "reveal":
            return False
        if pid not in self.state.reveal_acks:
            self.state.reveal_acks.append(pid)
        human_ids = {p.player_id for p in self.state.players.values() if not p.is_bot}
        if human_ids.issubset(set(self.state.reveal_acks)):
            self._advance_turn()
            return True
        return False

    def _advance_turn(self) -> None:
        if self.state.turn >= self.state.max_turns:
            self._finish_game()
            return
        self.state.turn += 1
        if self.state.player_order:
            self.state.priority_index = (self.state.priority_index + 1) % len(self.state.player_order)
        self._begin_turn()

    # ---------------- Scoring (Pure Accumulated IBOPE — No End-Game Bonus!) ----------------
    def _serialize_schedule(self, p: PlayerState) -> dict[str, Any]:
        out: dict[str, Any] = {}
        for s in SLOT_ORDER:
            se = p.schedule[s]
            item: dict[str, Any] = {
                "kind": se.kind,
                "contract_left": se.contract_left,
                "turns_on_air": se.turns_on_air,
                "card": None,
                "indie": None,
            }
            if se.kind == "attraction" and se.card_id is not None:
                item["card"] = CARDS_BY_ID[se.card_id].model_dump()
            elif se.kind == "indie" and se.indie_id in INDEPENDENT_SHOWS:
                item["indie"] = INDEPENDENT_SHOWS[se.indie_id].model_dump()
            out[s.value] = item
        return out

    def _finish_game(self) -> None:
        self.state.phase = "finished"
        standings = []
        for pid in self.state.player_order:
            p = self.state.players[pid]
            last_round = p.round_ibope_history[-1] if p.round_ibope_history else 0
            avg_ibope = round(p.total_ibope / max(1, len(p.round_ibope_history)), 1)
            standings.append(
                {
                    "player_id": p.player_id,
                    "name": p.name,
                    "broadcaster": BROADCASTERS[p.broadcaster_id].model_dump(),
                    "is_bot": p.is_bot,
                    "total": p.total_ibope,
                    "avg_ibope": avg_ibope,
                    "last_round_ibope": last_round,
                    "round_history": list(p.round_ibope_history),
                    "cash": p.cash,
                    "hand_count": len(p.hand),
                    "schedule": self._serialize_schedule(p),
                }
            )
        standings.sort(key=lambda s: (s["total"], s["last_round_ibope"], s["cash"]), reverse=True)
        for rank, s in enumerate(standings, start=1):
            s["rank"] = rank
            if rank == 1:
                s["headline"] = "LÍDER ISOLADO NO IBOPE"
            elif rank == 2:
                s["headline"] = "VICE-LÍDER NO HORÁRIO NOBRE"
            elif s["avg_ibope"] >= 20:
                s["headline"] = "BOMBOU NAS REDES SOCIAIS"
            else:
                s["headline"] = "TRAÇO DE AUDIÊNCIA NA MADRUGADA"
        self.state.final_standings = standings

    # ---------------- Player View Serialization ----------------
    def state_for_player(self, pid: str | None) -> dict[str, Any]:
        me = self.state.players.get(pid) if pid else None
        priority_pid = self.priority_order()[0] if self.state.player_order else None

        players_pub = []
        for p_id in self.state.player_order:
            p = self.state.players[p_id]
            players_pub.append(
                {
                    "player_id": p.player_id,
                    "name": p.name,
                    "broadcaster": BROADCASTERS[p.broadcaster_id].model_dump(),
                    "is_bot": p.is_bot,
                    "bot_strategy": p.bot_profile_id if p.is_bot else None,
                    "is_host": p.is_host,
                    "has_priority": p.player_id == priority_pid,
                    "cash": p.cash,
                    "hand_count": len(p.hand),
                    "trump_used": p.trump_used,
                    "draft_locked": p.pending_draft is not None,
                    "locked_in": p.pending_action is not None,
                    "acked_reveal": p.player_id in self.state.reveal_acks,
                    "live_ibope": p.total_ibope,
                    "round_history": list(p.round_ibope_history),
                    "schedule": self._serialize_schedule(p),
                }
            )

        my_hand = []
        my_indie_offers = []
        if me:
            for cid in me.hand:
                c = CARDS_BY_ID[cid]
                d = c.model_dump()
                d["effective_cost"] = self.effective_card_cost(me, c)
                d["valid_slots"] = [s.value for s in self.valid_slots_for_card(me, c, use_trump=False)]
                d["valid_slots_with_trump"] = [
                    s.value for s in self.valid_slots_for_card(me, c, use_trump=True)
                ]
                my_hand.append(d)
            for iid in me.indie_offers:
                if iid in INDEPENDENT_SHOWS:
                    ind = INDEPENDENT_SHOWS[iid].model_dump()
                    ind["effective_contract"] = max(
                        1,
                        INDEPENDENT_SHOWS[iid].contract_turns
                        - (1 if me.broadcaster_id == "redetv" else 0),
                    )
                    my_indie_offers.append(ind)

        stacks_pub = {
            g.value: {
                "genre": g.value,
                "meta": GENRE_META[g],
                "cards_left": len(self.state.stacks[g].cards),
                "reserve_left": len(self.state.stacks[g].reserve),
                "max_cards": MAX_STACK_CARDS,
                "demand_size": self.state.stacks[g].demand_size,
                "demand_tier": demand_multiplier(self.state.stacks[g].demand_size),
                "demand_label": demand_category(self.state.stacks[g].demand_size),
                "multiplier": demand_multiplier(self.state.stacks[g].demand_size),
            }
            for g in GenreId
        }

        my_draft_result = None
        if me:
            for dr in self.state.last_draft_results:
                if dr["player_id"] == me.player_id:
                    my_draft_result = dr
                    break

        ev_now = self.state.current_event or {}
        ev_caps = ev_now.get("slot_caps", {})
        ev_cap_mult = float(ev_now.get("cap_multiplier", 1.0))
        slots_pub = []
        for s in SLOT_ORDER:
            meta = dict(SLOT_META[s])
            base_cap = int(meta["ibope_cap"])
            eff_cap = max(5, int(round(int(ev_caps.get(s.value, base_cap)) * ev_cap_mult)))
            pop = slot_popularity_info(s, eff_cap)
            meta["effective_cap"] = eff_cap
            meta["cap_changed"] = eff_cap != base_cap
            meta.update(pop)
            slots_pub.append(meta)

        return {
            "room_code": self.code,
            "phase": self.state.phase,
            "turn": self.state.turn,
            "max_turns": self.state.max_turns,
            "priority_player_id": priority_pid,
            "slots": slots_pub,
            "stacks": stacks_pub,
            "genres": {g.value: GENRE_META[g] for g in GenreId},
            "broadcasters": {k: v.model_dump() for k, v in BROADCASTERS.items()},
            "ability_categories": ABILITY_CATEGORIES,
            "ability_category_map": {ab_id: cfg.get("category", "on_run") for ab_id, cfg in ABILITY_CONFIG.items()},
            "abilities": {
                ab_id: {
                    "id": ab_id,
                    "name": cfg.get("name", ab_id),
                    "category": cfg.get("category", "on_run"),
                    "desc": cfg.get("desc", ""),
                    "values": cfg.get("values") or {},
                    "params": cfg.get("params") or [],
                }
                for ab_id, cfg in ABILITY_CONFIG.items()
            },
            "current_event": self.state.current_event,
            "players": players_pub,
            "me": {
                "player_id": me.player_id,
                "name": me.name,
                "broadcaster_id": me.broadcaster_id,
                "is_host": me.is_host,
                "cash": me.cash,
                "next_play_discount": me.next_play_discount,
                "hand": my_hand,
                "indie_offers": my_indie_offers,
                "free_rent_slots": [
                    s.value for s in SLOT_ORDER if me.schedule[s].contract_left == 0
                ],
                "trump_used": me.trump_used,
                "draft_locked": me.pending_draft is not None,
                "locked_in": me.pending_action is not None,
                "discarded_genres_until_draft": list(me.discarded_genres_until_draft),
                "last_draft": my_draft_result,
            }
            if me
            else None,
            "last_draft_results": self.state.last_draft_results,
            "last_resolution": self.state.last_resolution,
            "last_ibope_summary": self.state.last_ibope_summary,
            "last_stack_changes": self.state.last_stack_changes,
            "match_log": self.state.match_log,
            "final_standings": self.state.final_standings,
            "loading_tip": random.choice(LOADING_TIPS),
        }
