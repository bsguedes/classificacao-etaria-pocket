from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .models import AgeRating, BroadcasterSpec, Card, GenreId, INITIAL_STACK_CARDS, IndependentShow, MAX_STACK_CARDS

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

GENRE_META: dict[GenreId, dict[str, str]] = {
    GenreId.JORNALISMO: {
        "id": "jornalismo",
        "name": "Jornalismo",
        "short": "Jornal",
        "icon": "genre_jornalismo",
        "color": "#3b82f6",
    },
    GenreId.ESPORTES: {
        "id": "esportes",
        "name": "Esportes",
        "short": "Esporte",
        "icon": "genre_esportes",
        "color": "#10b981",
    },
    GenreId.DRAMATURGIA: {
        "id": "dramaturgia",
        "name": "Dramaturgia",
        "short": "Drama",
        "icon": "genre_dramaturgia",
        "color": "#8b5cf6",
    },
    GenreId.AUDITORIO: {
        "id": "auditorio",
        "name": "Auditório",
        "short": "Audit.",
        "icon": "genre_auditorio",
        "color": "#ec4899",
    },
    GenreId.INFANTIL: {
        "id": "infantil",
        "name": "Humor & Infantil",
        "short": "Humor",
        "icon": "genre_infantil",
        "color": "#f59e0b",
    },
}

LEGACY_GENRE_MAP: dict[str, GenreId] = {
    "jornalismo": GenreId.JORNALISMO,
    "esporte": GenreId.ESPORTES,
    "esportes": GenreId.ESPORTES,
    "novela_show": GenreId.DRAMATURGIA,
    "dramaturgia": GenreId.DRAMATURGIA,
    "entretenimento": GenreId.AUDITORIO,
    "auditorio": GenreId.AUDITORIO,
    "humor": GenreId.INFANTIL,
    "infantil": GenreId.INFANTIL,
}


TIMESLOT_GROUPS: dict[str, dict[str, Any]] = {
    "manha": {"id": "manha", "label": "Manhã", "short": "Manhã", "slots": ["manha"]},
    "tarde": {"id": "tarde", "label": "Tarde", "short": "Tarde", "slots": ["tarde"]},
    "noite": {"id": "noite", "label": "Noite", "short": "Noite", "slots": ["noite"]},
    "horario_nobre": {"id": "horario_nobre", "label": "Horário Nobre", "short": "Nobre", "slots": ["horario_nobre"]},
    "madrugada": {"id": "madrugada", "label": "Madrugada", "short": "Madrug.", "slots": ["madrugada"]},
    "manha_tarde": {"id": "manha_tarde", "label": "Manhã ou Tarde", "short": "Dia", "slots": ["manha", "tarde"]},
    "noite_nobre_madrugada": {
        "id": "noite_nobre_madrugada",
        "label": "Noite, Nobre ou Madrugada",
        "short": "Noite+",
        "slots": ["noite", "horario_nobre", "madrugada"],
    },
    "nobre_madrugada": {
        "id": "nobre_madrugada",
        "label": "Horário Nobre ou Madrugada",
        "short": "Nobre+",
        "slots": ["horario_nobre", "madrugada"],
    },
}


def slot_matches_timeslot(slot_val: str, timeslot_key: str) -> bool:
    grp = TIMESLOT_GROUPS.get(timeslot_key)
    if grp:
        return slot_val in grp["slots"]
    return slot_val == timeslot_key


def card_param(card: Card, key: str, default: Any) -> Any:
    """Read a per-card ability_param override, falling back to abilities.json global default."""
    p = card.ability_param or {}
    if key in p and p[key] is not None and p[key] != "":
        val = p[key]
        if isinstance(default, bool):
            if isinstance(val, str):
                return val.strip().lower() in ("1", "true", "yes", "sim")
            return bool(val)
        if isinstance(default, int):
            try:
                return int(val)
            except (TypeError, ValueError):
                return default
        return val
    if isinstance(default, int) and not isinstance(default, bool):
        return ab_val(card.ability_type, key, default)
    return default


ABILITY_CATEGORIES: dict[str, dict[str, str]] = {
    "on_run": {
        "id": "on_run",
        "name": "Ao Rodar a Grade",
        "short": "Rodar",
        "desc": "Dispara toda rodada enquanto a atração está no ar.",
        "icon": "cat_on_run",
        "color": "#d97706",
        "bg": "#2b1c0b",
        "text": "#fde68a",
    },
    "debut": {
        "id": "debut",
        "name": "Estreia",
        "short": "Estreia",
        "desc": "Dispara quando a atração entra na grade pela primeira vez.",
        "icon": "cat_debut",
        "color": "#06b6d4",
        "bg": "#0b242c",
        "text": "#a5f3fc",
    },
    "slot_passive": {
        "id": "slot_passive",
        "name": "Passiva de Horário",
        "short": "Horário",
        "desc": "Ativa conforme o horário ou posição onde a atração está escalada.",
        "icon": "cat_slot_passive",
        "color": "#6366f1",
        "bg": "#161836",
        "text": "#c7d2fe",
    },
    "partner_passive": {
        "id": "partner_passive",
        "name": "Passiva de Parceiro",
        "short": "Parceiro",
        "desc": "Ativa conforme a presença de parceiro(s) ou elenco no ar.",
        "icon": "cat_partner_passive",
        "color": "#c026d3",
        "bg": "#2c1033",
        "text": "#f5d0fe",
    },
}


def load_abilities() -> list[dict[str, Any]]:
    """Load tunable card ability definitions & numeric parameters from `engine/data/abilities.json`."""
    path = DATA_DIR / "abilities.json"
    if not path.is_file():
        return []
    return json.loads(path.read_text(encoding="utf-8"))


ABILITY_METADATA: list[dict[str, Any]] = load_abilities()
ABILITY_CONFIG: dict[str, dict[str, Any]] = {a["id"]: a for a in ABILITY_METADATA}


def ab_val(ab_id: str, key: str, default: int) -> int:
    """Read a configured integer parameter for an ability from `abilities.json`."""
    cfg = ABILITY_CONFIG.get(ab_id)
    if not cfg:
        return default
    vals = cfg.get("values") or {}
    if key not in vals:
        return default
    return int(vals[key])


_AUDIENCE_PLUS_KEYS = {
    "per_turn",
    "max_total",
    "audience_bonus",
    "win_bonus",
    "miss_bonus",
    "break_bonus",
    "high_bonus",
    "combo_bonus",
    "solo_bonus",
    "bonus_per_other",
}
_AUDIENCE_RAW_KEYS = {"steal_per_rival"}
_CASH_PLUS_KEYS = {"cash_gain", "base_cash", "high_cash", "entry_cash"}
_CASH_RAW_KEYS = {"steal_amount"}


def _resolve_template_params(
    ab_id: str,
    card_params: dict[str, Any] | None = None,
    card_genre: str | None = None,
) -> dict[str, Any]:
    cfg = ABILITY_CONFIG.get(ab_id) or {}
    merged: dict[str, Any] = {}
    for pdef in cfg.get("params") or []:
        if "default" in pdef:
            merged[pdef["key"]] = pdef["default"]
    for k, v in (cfg.get("values") or {}).items():
        merged[k] = v
    for k, v in (card_params or {}).items():
        if v is not None and v != "":
            merged[k] = v
    if card_genre and not merged.get("genre"):
        merged["genre"] = card_genre
    if "per_turn" in merged and "max_streak" in merged:
        try:
            merged["max_total"] = int(merged["per_turn"]) * int(merged["max_streak"])
        except (TypeError, ValueError):
            pass
    # Friendly aliases: #{audience} and #{cash}
    if "audience" not in merged:
        for ak in ("audience_bonus", "win_bonus", "combo_bonus", "per_turn", "break_bonus", "bonus_per_other"):
            if ak in merged:
                merged["audience"] = merged[ak]
                break
    if "cash" not in merged:
        for ck in ("cash_gain", "entry_cash", "base_cash", "steal_amount"):
            if ck in merged:
                merged["cash"] = merged[ck]
                break
    return merged


def _eval_conditionals(text: str, params: dict[str, Any]) -> str:
    """Resolve `#{?key:body}` conditional blocks with balanced braces."""
    out: list[str] = []
    i = 0
    n = len(text)
    while i < n:
        if text[i : i + 3] == "#{?":
            colon = text.find(":", i + 3)
            if colon == -1:
                out.append(text[i:])
                break
            key = text[i + 3 : colon].strip()
            depth = 1
            j = colon + 1
            while j < n and depth > 0:
                if text[j : j + 2] == "#{":
                    depth += 1
                    j += 2
                    continue
                if text[j] == "}":
                    depth -= 1
                    if depth == 0:
                        break
                j += 1
            if depth == 0:
                body = text[colon + 1 : j]
                val = params.get(key)
                truthy = bool(val) if isinstance(val, bool) else (val not in (None, "", 0, "0", False))
                if truthy:
                    out.append(_eval_conditionals(body, params))
                i = j + 1
                continue
        out.append(text[i])
        i += 1
    return "".join(out)


def render_ability_desc(
    ab_id: str,
    card_params: dict[str, Any] | None = None,
    card_genre: str | None = None,
    template_override: str | None = None,
) -> str:
    """Render an ability's `#{param}` template into readable Portuguese text/Markdown."""
    cfg = ABILITY_CONFIG.get(ab_id) or {}
    tpl = template_override if template_override is not None else str(cfg.get("desc") or "")
    if not tpl:
        return ""
    params = _resolve_template_params(ab_id, card_params, card_genre)
    text = _eval_conditionals(tpl, params)

    def fmt_token(key: str) -> str:
        if key not in params:
            return f"#{{{key}}}"
        val = params[key]
        if key == "timeslot":
            tg = TIMESLOT_GROUPS.get(str(val))
            return f"**{tg['label']}**" if tg else f"**{val}**"
        if key == "genre":
            try:
                gm = GENRE_META[GenreId(str(val))]
                return f"**{gm['name']}**"
            except Exception:
                return f"**{val}**"
        if key == "partner":
            return f"**{val or 'seu parceiro'}**"
        if key in _AUDIENCE_PLUS_KEYS or key == "audience":
            return f"**+{val} IBOPE**"
        if key in _AUDIENCE_RAW_KEYS:
            return f"**{val} IBOPE**"
        if key in _CASH_PLUS_KEYS or key == "cash":
            return f"**+{val} dinheiro**"
        if key in _CASH_RAW_KEYS:
            return f"**{val} dinheiro**"
        return f"**{val}**"

    import re

    return re.sub(r"#\{([a-zA-Z0-9_]+)\}", lambda m: fmt_token(m.group(1)), text)


def load_broadcasters() -> tuple[list[dict[str, Any]], dict[str, BroadcasterSpec]]:
    """Load all Brazilian TV Broadcasters from `engine/data/broadcasters.json`."""
    path = DATA_DIR / "broadcasters.json"
    raw = json.loads(path.read_text(encoding="utf-8"))
    specs: dict[str, BroadcasterSpec] = {}
    for item in raw:
        specs[item["id"]] = BroadcasterSpec(
            id=item["id"],
            name=item["name"],
            champion=item["champion"],
            logo=item["logo"],
            champion_img=item["champion_img"],
            color=item["color"],
            starting_cash=int(item.get("starting_cash", 5)),
            passive_title=item["passive_title"],
            passive_desc=item["passive_desc"],
            passive_badge=item["passive_badge"],
            trump_name=item["trump_name"],
            trump_desc=item["trump_desc"],
            trump_badge=item["trump_badge"],
        )
    return raw, specs


BROADCASTER_METADATA, BROADCASTERS = load_broadcasters()
BROADCASTER_CONFIG: dict[str, dict[str, Any]] = {b["id"]: b for b in BROADCASTER_METADATA}


def b_val(bid: str, key: str, default: int) -> int:
    """Read a configured integer parameter for a broadcaster from `broadcasters.json`."""
    cfg = BROADCASTER_CONFIG.get(bid)
    if not cfg:
        return default
    vals = cfg.get("values") or {}
    if key not in vals:
        return default
    return int(vals[key])


# ---------------- 8 Independent Shows (Alugar Horário / Produção Independente) ----------------
INDEPENDENT_SHOWS: dict[str, IndependentShow] = {
    "show_da_fe": IndependentShow(
        id="show_da_fe",
        name="Show da Fé",
        tagline="Fé e faturamento garantido na grade",
        contract_turns=3,
        upfront_cash=1,
        per_turn_cash=2,
        effect_type="prime_recurring",
        desc="Contrato de 3 rodadas. Rende +2 dinheiro por turno (+3 na Noite, Horário Nobre ou Madrugada).",
        icon="commercials",
        accent="#eab308",
    ),
    "tapete_persa": IndependentShow(
        id="tapete_persa",
        name="Feirão de Tapetes Persas",
        tagline="Última semana! Queima total de estoque!",
        contract_turns=2,
        upfront_cash=4,
        per_turn_cash=1,
        effect_type="big_upfront",
        desc="Contrato de 2 rodadas. Paga +4 dinheiro na assinatura (+ bônus do horário) e +1 dinheiro por turno.",
        icon="cash",
        accent="#d97706",
    ),
    "quiz_0900": IndependentShow(
        id="quiz_0900",
        name="Ligue Já! Quiz 0900",
        tagline="Qual fruta tem 4 letras? R$ 4,99/min!",
        contract_turns=2,
        upfront_cash=2,
        per_turn_cash=1,
        effect_type="rival_tax",
        desc="Contrato de 2 rodadas. Paga +2 na assinatura (+ bônus do horário) e fatura +1 dinheiro extra por rival passando atração neste horário.",
        icon="steal",
        accent="#ec4899",
    ),
    "polishop": IndependentShow(
        id="polishop",
        name="Polishop — Grill Elétrico",
        tagline="Mas espera que tem mais!",
        contract_turns=2,
        upfront_cash=3,
        per_turn_cash=1,
        effect_type="draw_one",
        desc="Contrato de 2 rodadas. Paga +3 na assinatura (+ bônus do horário), +1/turno e compra 1 carta grátis do maior baralho.",
        icon="draw",
        accent="#ef4444",
    ),
    "tekpix": IndependentShow(
        id="tekpix",
        name="Tekpix — A Mais Vendida",
        tagline="A filmadora digital 7 em 1 do Brasil!",
        contract_turns=2,
        upfront_cash=3,
        per_turn_cash=1,
        effect_type="next_discount",
        desc="Contrato de 2 rodadas. Paga +3 na assinatura (+ bônus do horário) e sua próxima atração custa -2 dinheiro.",
        icon="tv",
        accent="#3b82f6",
    ),
    "top_therm": IndependentShow(
        id="top_therm",
        name="Ômega 3 da Top Therm",
        tagline="Aracy garante: dá um gás na grade!",
        contract_turns=3,
        upfront_cash=2,
        per_turn_cash=2,
        effect_type="replenish_lowest",
        desc="Contrato de 3 rodadas. Paga +2 na assinatura (+ bônus do horário), +2/turno e repõe +1 carta no menor baralho toda rodada.",
        icon="trend_up",
        accent="#10b981",
    ),
    "tele_sena": IndependentShow(
        id="tele_sena",
        name="Carnê do Baú / Tele Sena",
        tagline="Quem não arrisca não fatura!",
        contract_turns=2,
        upfront_cash=2,
        per_turn_cash=1,
        effect_type="piao_cash",
        desc="Contrato de 2 rodadas. Paga +2 na assinatura (+ bônus do horário) e gira o Pião do Baú (+1 ou +3 dinheiro extra!).",
        icon="piao",
        accent="#f59e0b",
    ),
    "taro_0900": IndependentShow(
        id="taro_0900",
        name="Disque-Tarô da Madrugada",
        tagline="Ligue agora e descubra seu destino!",
        contract_turns=2,
        upfront_cash=2,
        per_turn_cash=1,
        effect_type="late_cult",
        desc="Contrato de 2 rodadas. Paga +2 na assinatura (+ bônus do horário), +1/turno e gera audiência cult na Madrugada.",
        icon="slot_madrugada",
        accent="#8b5cf6",
    ),
}

# ---------------- 5 Estagiário / Influencer Fallback Cards (Empty Stack) ----------------
INTERN_CARDS: dict[GenreId, Card] = {
    GenreId.JORNALISMO: Card(
        id=901,
        name="Estagiário de Redação",
        genre=GenreId.JORNALISMO,
        label="Estagiário",
        age=AgeRating.L,
        year="2026",
        cost=1,
        base_success=1,
        base_cash=0,
        ability_type="intern",
        ability_param={},
        ability_text="Entregue quando o baralho de Jornalismo secou. Tapa-buraco barato sem habilidade especial.",
        lore="Cobra só um vale-transporte e café requentado da redação.",
        img="",
        is_intern=True,
    ),
    GenreId.ESPORTES: Card(
        id=902,
        name="Influencer Fitness",
        genre=GenreId.ESPORTES,
        label="Influencer",
        age=AgeRating.L,
        year="2026",
        cost=1,
        base_success=1,
        base_cash=0,
        ability_type="intern",
        ability_param={},
        ability_text="Entregue quando o baralho de Esportes secou. Tapa-buraco barato sem habilidade especial.",
        lore="Faz publipost de whey ao vivo entre um lance e outro.",
        img="",
        is_intern=True,
    ),
    GenreId.DRAMATURGIA: Card(
        id=903,
        name="Figurante de Novela",
        genre=GenreId.DRAMATURGIA,
        label="Figurante",
        age=AgeRating.L,
        year="2026",
        cost=1,
        base_success=1,
        base_cash=0,
        ability_type="intern",
        ability_param={},
        ability_text="Entregue quando o baralho de Dramaturgia secou. Tapa-buraco barato sem habilidade especial.",
        lore="Passa no fundo da padaria cenográfica tomando café de mentira.",
        img="",
        is_intern=True,
    ),
    GenreId.AUDITORIO: Card(
        id=904,
        name="Coach de Plateia",
        genre=GenreId.AUDITORIO,
        label="Influencer",
        age=AgeRating.L,
        year="2026",
        cost=1,
        base_success=1,
        base_cash=0,
        ability_type="intern",
        ability_param={},
        ability_text="Entregue quando o baralho de Auditório secou. Tapa-buraco barato sem habilidade especial.",
        lore="Manda o auditório levantar a mão e gritar o próprio nome.",
        img="",
        is_intern=True,
    ),
    GenreId.INFANTIL: Card(
        id=905,
        name="TikToker de Dancinha",
        genre=GenreId.INFANTIL,
        label="Influencer",
        age=AgeRating.L,
        year="2026",
        cost=1,
        base_success=1,
        base_cash=0,
        ability_type="intern",
        ability_param={},
        ability_text="Entregue quando o baralho de Humor & Infantil secou. Tapa-buraco barato sem habilidade especial.",
        lore="Grava challenge de 15 segundos no corredor do estúdio.",
        img="",
        is_intern=True,
    ),
}


def load_events() -> list[dict[str, Any]]:
    """Load all Brazilian TV Events from `engine/data/events.json`."""
    path = DATA_DIR / "events.json"
    if not path.is_file():
        return []
    return json.loads(path.read_text(encoding="utf-8"))


def load_bot_configs() -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Load bot strategy parameter definitions & profiles from `engine/data/bots.json`."""
    path = DATA_DIR / "bots.json"
    if not path.is_file():
        return [], []
    raw = json.loads(path.read_text(encoding="utf-8"))
    return raw.get("param_defs", []), raw.get("profiles", [])


TV_EVENTS: list[dict[str, Any]] = load_events()
BOT_PARAM_DEFS, BOT_PROFILES = load_bot_configs()
BOT_PROFILES_BY_ID: dict[str, dict[str, Any]] = {p["id"]: p for p in BOT_PROFILES}

LOADING_TIPS: list[str] = [
    "Checando se alguém morreu...",
    "Ajustando a antena com Bombril...",
    "Esperando o Faustão terminar de falar...",
    "Lustrando o Pião do Baú...",
    "Consultando o Ministério da Justiça sobre a Classificação Etária...",
    "Mais atualizado que o Bomba Patch...",
    "Chamando o Plantão da Globo...",
    "Negociando contrato do Feirão de Tapetes Persas...",
]

BOT_NAMES: list[str] = [
    "Bot Faustão",
    "Bot Silvio",
    "Bot Xuxa",
    "Bot João Gordo",
    "Bot Ana Paula",
    "Bot João Kléber",
]


def load_catalog() -> list[Card]:
    raw = json.loads((DATA_DIR / "cards.json").read_text(encoding="utf-8"))
    cards: list[Card] = []
    for item in raw:
        genre = LEGACY_GENRE_MAP.get(item["genre"], GenreId.AUDITORIO)
        age_str = str(item.get("age", "L"))
        if age_str not in ("L", "10", "12", "14", "16", "18"):
            age_str = "L"
        ibope = int(item.get("ibope", 4))
        base_success = max(2, min(8, ibope))
        param = dict(item.get("ability_param", {}))
        base_cash = (
            int(param.get("cash_gain", ab_val("cash", "cash_gain", 1)))
            if item.get("ability_type") == "cash"
            else 0
        )
        if "genre" in param and param["genre"] in LEGACY_GENRE_MAP:
            param["genre"] = LEGACY_GENRE_MAP[param["genre"]].value
        if "drain_genre" in param and param["drain_genre"] in LEGACY_GENRE_MAP:
            param["drain_genre"] = LEGACY_GENRE_MAP[param["drain_genre"]].value

        cards.append(
            Card(
                id=int(item["id"]),
                name=item["name"],
                genre=genre,
                label=item.get("label", ""),
                age=AgeRating(age_str),
                year=str(item.get("year", "")),
                cost=int(item.get("cost", 2)),
                base_success=base_success,
                base_cash=base_cash,
                ability_type=item.get("ability_type", "cash"),
                ability_param=param,
                ability_text=item.get("ability_text", ""),
                lore=item.get("lore", ""),
                img=item.get("img", ""),
                is_intern=False,
            )
        )
    return cards


def load_game_settings() -> dict[str, Any]:
    """Load tunable settings from `engine/data/game_settings.json` (if present)."""
    cfg_path = DATA_DIR / "game_settings.json"
    if not cfg_path.is_file():
        return {}
    return json.loads(cfg_path.read_text(encoding="utf-8"))


DEFAULT_IBOPE_SCALE_VALUES: dict[str, Any] = {
    "turn_ramp_base": 0.25,
    "turn_ramp_step": 0.025,
    "player_norm_base": 3.0,
    "player_norm_factor": 0.80,
    "commercial_cash": 1,
    "commercial_power": 2,
    "fatigue_penalty": 4,
}


def apply_game_settings(
    settings: dict[str, Any] | None = None,
) -> tuple[int, int, dict[GenreId, int], dict[str, Any]]:
    """Apply saved game_settings.json overrides to INDEPENDENT_SHOWS, max_turns, first_event_turn, initial_demand & ibope_scale."""
    cfg = settings if settings is not None else load_game_settings()
    for bid, b_ov in (cfg.get("broadcasters") or {}).items():
        if bid in BROADCASTERS and isinstance(b_ov, dict) and "starting_cash" in b_ov:
            BROADCASTERS[bid].starting_cash = max(0, int(b_ov["starting_cash"]))
    for iid, i_ov in (cfg.get("independent_shows") or {}).items():
        if iid in INDEPENDENT_SHOWS and isinstance(i_ov, dict):
            if "contract_turns" in i_ov:
                INDEPENDENT_SHOWS[iid].contract_turns = max(1, int(i_ov["contract_turns"]))
            if "upfront_cash" in i_ov:
                INDEPENDENT_SHOWS[iid].upfront_cash = max(0, int(i_ov["upfront_cash"]))
            if "per_turn_cash" in i_ov:
                INDEPENDENT_SHOWS[iid].per_turn_cash = max(0, int(i_ov["per_turn_cash"]))
    max_turns = max(1, min(20, int(cfg.get("max_turns", 10))))
    first_event_turn = max(1, min(20, int(cfg.get("first_event_turn", 1))))
    raw_dem = cfg.get("initial_demand") or {}
    initial_demand: dict[GenreId, int] = {
        g: max(0, min(MAX_STACK_CARDS, int(raw_dem.get(g.value, INITIAL_STACK_CARDS))))
        for g in GenreId
    }
    raw_sc = cfg.get("ibope_scale") or {}
    ibope_scale: dict[str, Any] = {
        "turn_ramp_base": max(0.05, min(2.0, float(raw_sc.get("turn_ramp_base", 0.25)))),
        "turn_ramp_step": max(0.0, min(0.5, float(raw_sc.get("turn_ramp_step", 0.025)))),
        "player_norm_base": max(1.0, min(10.0, float(raw_sc.get("player_norm_base", 3.0)))),
        "player_norm_factor": max(0.2, min(2.0, float(raw_sc.get("player_norm_factor", 0.80)))),
        "commercial_cash": max(0, min(5, int(raw_sc.get("commercial_cash", 1)))),
        "commercial_power": max(0, min(10, int(raw_sc.get("commercial_power", 2)))),
        "fatigue_penalty": max(0, min(15, int(raw_sc.get("fatigue_penalty", 4)))),
    }
    return max_turns, first_event_turn, initial_demand, ibope_scale


DEFAULT_MAX_TURNS, DEFAULT_FIRST_EVENT_TURN, DEFAULT_INITIAL_DEMAND, DEFAULT_IBOPE_SCALE = apply_game_settings()
ALL_CARDS: list[Card] = load_catalog()
CARDS_BY_ID: dict[int, Card] = {c.id: c for c in ALL_CARDS}
for _icard in INTERN_CARDS.values():
    CARDS_BY_ID[_icard.id] = _icard
