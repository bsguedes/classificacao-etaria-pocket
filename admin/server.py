"""Local-Only Admin Studio for Classificação Etária Pocket.

NOT part of the deployed game (`frontend/` or `backend/`). Runs strictly on
localhost (127.0.0.1:8081) so the game designer can edit cards, abilities,
broadcaster starting cash, independent shows, and match length, then save
directly into `engine/data/` and auto-sync `MANUAL.md` and `frontend/engine-bundle.json`.
"""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

ADMIN_DIR = Path(__file__).resolve().parent
REPO_ROOT = ADMIN_DIR.parent
ENGINE_DIR = REPO_ROOT / "engine"
FRONTEND_DIR = REPO_ROOT / "frontend"
CARDS_PATH = ENGINE_DIR / "data" / "cards.json"
SETTINGS_PATH = ENGINE_DIR / "data" / "game_settings.json"
ABILITIES_PATH = ENGINE_DIR / "data" / "abilities.json"
BROADCASTERS_PATH = ENGINE_DIR / "data" / "broadcasters.json"
EVENTS_PATH = ENGINE_DIR / "data" / "events.json"
BOTS_PATH = ENGINE_DIR / "data" / "bots.json"

if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from ce_engine import (
    ABILITY_CATEGORIES,
    ABILITY_METADATA,
    BROADCASTERS,
    GENRE_META,
    GenreId,
    INDEPENDENT_SHOWS,
    TIMESLOT_GROUPS,
    load_game_settings,
)
from ce_engine.catalog import LEGACY_GENRE_MAP

CANONICAL_TO_LEGACY_GENRE: dict[str, str] = {
    "jornalismo": "jornalismo",
    "esportes": "esporte",
    "dramaturgia": "novela_show",
    "auditorio": "entretenimento",
    "infantil": "humor",
}
VALID_ABILITY_IDS = {a["id"] for a in ABILITY_METADATA}
VALID_AGES = {"L", "10", "12", "14", "16", "18"}

app = FastAPI(title="Classificação Etária Pocket — Local Admin Studio")


class AdminCardPayload(BaseModel):
    id: int
    sheet_id: int | None = None
    name: str
    genre: str
    label: str = ""
    age: str = "L"
    year: str = ""
    cost: int = Field(ge=0, le=20)
    ibope: int = Field(ge=2, le=8)
    ability_type: str
    ability_param: dict[str, Any] = Field(default_factory=dict)
    ability_text: str = ""
    lore: str = ""
    img: str = ""


class AdminSaveRequest(BaseModel):
    cards: list[AdminCardPayload]
    settings: dict[str, Any]
    abilities: list[dict[str, Any]] | None = None
    broadcasters: list[dict[str, Any]] | None = None
    events: list[dict[str, Any]] | None = None
    bot_profiles: list[dict[str, Any]] | None = None


def _normalize_card_for_ui(raw: dict[str, Any]) -> dict[str, Any]:
    g_enum = LEGACY_GENRE_MAP.get(str(raw.get("genre", "")), GenreId.AUDITORIO)
    param = dict(raw.get("ability_param") or {})
    if "genre" in param and param["genre"] in LEGACY_GENRE_MAP:
        param["genre"] = LEGACY_GENRE_MAP[param["genre"]].value
    return {
        "id": int(raw["id"]),
        "sheet_id": raw.get("sheet_id", int(raw["id"])),
        "name": str(raw.get("name", "")),
        "genre": g_enum.value,
        "label": str(raw.get("label", GENRE_META[g_enum]["name"])),
        "age": str(raw.get("age", "L")),
        "year": str(raw.get("year", "")),
        "cost": int(raw.get("cost", 2)),
        "ibope": int(raw.get("ibope", 4)),
        "ability_type": str(raw.get("ability_type", "cash")),
        "ability_param": param,
        "ability_text": str(raw.get("ability_text", "")),
        "lore": str(raw.get("lore", "")),
        "img": str(raw.get("img", "")),
    }


def _atomic_write_json(path: Path, payload: Any) -> None:
    text = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=str(path.parent), delete=False) as tmp:
        tmp.write(text)
        tmp_path = Path(tmp.name)
    tmp_path.replace(path)


def _run_py(script_rel: str, *args: str, timeout: int = 120) -> dict[str, Any]:
    proc = subprocess.run(
        [sys.executable, str(REPO_ROOT / script_rel), *args],
        capture_output=True,
        text=True,
        timeout=timeout,
    )
    return {
        "ok": proc.returncode == 0,
        "returncode": proc.returncode,
        "stdout": proc.stdout.strip(),
        "stderr": proc.stderr.strip(),
    }


@app.get("/api/admin/state")
async def get_admin_state() -> dict[str, Any]:
    raw_cards = json.loads(CARDS_PATH.read_text(encoding="utf-8"))
    cards = [_normalize_card_for_ui(c) for c in raw_cards]
    settings = load_game_settings()
    abilities = json.loads(ABILITIES_PATH.read_text(encoding="utf-8")) if ABILITIES_PATH.is_file() else ABILITY_METADATA
    broadcasters_out = json.loads(BROADCASTERS_PATH.read_text(encoding="utf-8")) if BROADCASTERS_PATH.is_file() else [b.model_dump() for b in BROADCASTERS.values()]
    events_out = json.loads(EVENTS_PATH.read_text(encoding="utf-8")) if EVENTS_PATH.is_file() else []
    bots_raw = json.loads(BOTS_PATH.read_text(encoding="utf-8")) if BOTS_PATH.is_file() else {"param_defs": [], "profiles": []}

    indies_out = []
    i_overrides = settings.get("independent_shows") or {}
    for iid, ind in INDEPENDENT_SHOWS.items():
        d = ind.model_dump()
        if iid in i_overrides:
            for k in ("contract_turns", "upfront_cash", "per_turn_cash"):
                if k in i_overrides[iid]:
                    d[k] = int(i_overrides[iid][k])
        indies_out.append(d)

    raw_init_dem = settings.get("initial_demand") or {}
    initial_demand = {
        g.value: max(0, min(12, int(raw_init_dem.get(g.value, 10))))
        for g in GenreId
    }

    raw_sc = settings.get("ibope_scale") or {}
    ibope_scale = {
        "turn_ramp_base": round(max(0.05, min(2.0, float(raw_sc.get("turn_ramp_base", 0.25)))), 4),
        "turn_ramp_step": round(max(0.0, min(0.5, float(raw_sc.get("turn_ramp_step", 0.025)))), 4),
        "player_norm_base": round(max(1.0, min(10.0, float(raw_sc.get("player_norm_base", 3.0)))), 2),
        "player_norm_factor": round(max(0.2, min(2.0, float(raw_sc.get("player_norm_factor", 0.80)))), 3),
        "commercial_cash": max(0, min(5, int(raw_sc.get("commercial_cash", 1)))),
        "commercial_power": max(0, min(10, int(raw_sc.get("commercial_power", 2)))),
        "fatigue_penalty": max(0, min(15, int(raw_sc.get("fatigue_penalty", 4)))),
    }

    return {
        "cards": cards,
        "settings": {
            "max_turns": int(settings.get("max_turns", 10)),
            "first_event_turn": int(settings.get("first_event_turn", 1)),
            "initial_demand": initial_demand,
            "ibope_scale": ibope_scale,
            "independent_shows": {
                ind["id"]: {
                    "contract_turns": ind["contract_turns"],
                    "upfront_cash": ind["upfront_cash"],
                    "per_turn_cash": ind["per_turn_cash"],
                }
                for ind in indies_out
            },
        },
        "broadcasters": broadcasters_out,
        "independent_shows": indies_out,
        "abilities": abilities,
        "ability_categories": ABILITY_CATEGORIES,
        "timeslot_groups": TIMESLOT_GROUPS,
        "events": events_out,
        "bot_param_defs": bots_raw.get("param_defs", []),
        "bot_profiles": bots_raw.get("profiles", []),
        "genres": {g.value: m for g, m in GENRE_META.items()},
        "paths": {
            "cards_json": str(CARDS_PATH),
            "settings_json": str(SETTINGS_PATH),
            "abilities_json": str(ABILITIES_PATH),
            "broadcasters_json": str(BROADCASTERS_PATH),
            "events_json": str(EVENTS_PATH),
            "bots_json": str(BOTS_PATH),
        },
    }


@app.post("/api/admin/save")
async def save_admin_state(req: AdminSaveRequest) -> dict[str, Any]:
    if not req.cards:
        raise HTTPException(status_code=400, detail="Lista de cartas não pode estar vazia.")

    seen_ids: set[int] = set()
    serialized_cards: list[dict[str, Any]] = []
    genre_counts: dict[str, int] = {g.value: 0 for g in GenreId}

    for c in req.cards:
        if c.id in seen_ids:
            raise HTTPException(status_code=400, detail=f"ID duplicado encontrado: {c.id}")
        seen_ids.add(c.id)
        if c.genre not in LEGACY_GENRE_MAP:
            raise HTTPException(status_code=400, detail=f"Gênero inválido em {c.name}: {c.genre}")
        if c.age not in VALID_AGES:
            raise HTTPException(status_code=400, detail=f"C.E. inválida em {c.name}: {c.age}")
        if c.ability_type not in VALID_ABILITY_IDS:
            raise HTTPException(status_code=400, detail=f"Habilidade inválida em {c.name}: {c.ability_type}")

        g_enum = LEGACY_GENRE_MAP[c.genre]
        genre_counts[g_enum.value] += 1

        clean_param = dict(c.ability_param or {})
        if "genre" in clean_param and clean_param["genre"] in LEGACY_GENRE_MAP:
            clean_param["genre"] = LEGACY_GENRE_MAP[clean_param["genre"]].value

        serialized_cards.append(
            {
                "id": int(c.id),
                "sheet_id": int(c.sheet_id if c.sheet_id is not None else c.id),
                "name": c.name.strip() or f"Carta {c.id}",
                "genre": CANONICAL_TO_LEGACY_GENRE[g_enum.value],
                "label": c.label.strip() or GENRE_META[g_enum]["name"],
                "age": c.age,
                "year": str(c.year or ""),
                "cost": int(c.cost),
                "ibope": int(c.ibope),
                "ability_type": c.ability_type,
                "ability_param": clean_param,
                "ability_text": c.ability_text,
                "lore": c.lore,
                "img": c.img,
            }
        )

    # Validate & sanitize settings
    max_turns = max(1, min(20, int(req.settings.get("max_turns", 10))))
    first_event_turn = max(1, min(20, int(req.settings.get("first_event_turn", 1))))
    raw_dem = req.settings.get("initial_demand") or {}
    clean_initial_demand = {
        g.value: max(0, min(12, int(raw_dem.get(g.value, 10))))
        for g in GenreId
    }
    raw_sc = req.settings.get("ibope_scale") or {}
    clean_ibope_scale = {
        "turn_ramp_base": round(max(0.05, min(2.0, float(raw_sc.get("turn_ramp_base", 0.25)))), 4),
        "turn_ramp_step": round(max(0.0, min(0.5, float(raw_sc.get("turn_ramp_step", 0.025)))), 4),
        "player_norm_base": round(max(1.0, min(10.0, float(raw_sc.get("player_norm_base", 3.0)))), 2),
        "player_norm_factor": round(max(0.2, min(2.0, float(raw_sc.get("player_norm_factor", 0.80)))), 3),
        "commercial_cash": max(0, min(5, int(raw_sc.get("commercial_cash", 1)))),
        "commercial_power": max(0, min(10, int(raw_sc.get("commercial_power", 2)))),
        "fatigue_penalty": max(0, min(15, int(raw_sc.get("fatigue_penalty", 4)))),
    }

    clean_i: dict[str, dict[str, int]] = {}
    for iid in INDEPENDENT_SHOWS:
        i_in = (req.settings.get("independent_shows") or {}).get(iid) or {}
        ind = INDEPENDENT_SHOWS[iid]
        clean_i[iid] = {
            "contract_turns": max(1, min(6, int(i_in.get("contract_turns", ind.contract_turns)))),
            "upfront_cash": max(0, min(15, int(i_in.get("upfront_cash", ind.upfront_cash)))),
            "per_turn_cash": max(0, min(10, int(i_in.get("per_turn_cash", ind.per_turn_cash)))),
        }

    clean_settings = {
        "max_turns": max_turns,
        "first_event_turn": first_event_turn,
        "initial_demand": clean_initial_demand,
        "ibope_scale": clean_ibope_scale,
        "independent_shows": clean_i,
    }

    _atomic_write_json(CARDS_PATH, serialized_cards)
    _atomic_write_json(SETTINGS_PATH, clean_settings)

    abilities_saved = 0
    if req.abilities is not None and ABILITIES_PATH.is_file():
        existing_abilities = json.loads(ABILITIES_PATH.read_text(encoding="utf-8"))
        existing_by_id = {a["id"]: a for a in existing_abilities}
        incoming_by_id = {str(a.get("id", "")): a for a in req.abilities if isinstance(a, dict)}
        clean_abilities: list[dict[str, Any]] = []
        for ab_id, orig in existing_by_id.items():
            inc = incoming_by_id.get(ab_id, orig)
            updated = dict(orig)
            updated["name"] = str(inc.get("name", orig["name"])).strip() or orig["name"]
            inc_cat = str(inc.get("category", orig.get("category", "on_run"))).strip()
            updated["category"] = inc_cat if inc_cat in ABILITY_CATEGORIES else orig.get("category", "on_run")
            updated["desc"] = str(inc.get("desc", orig["desc"])).strip() or orig["desc"]
            inc_vals = inc.get("values") or {}
            clean_vals: dict[str, int] = {}
            for vdef in orig.get("value_defs") or []:
                vk = vdef["key"]
                vmin = int(vdef.get("min", 0))
                vmax = int(vdef.get("max", 100))
                raw_v = inc_vals.get(vk, (orig.get("values") or {}).get(vk, vmin))
                clean_vals[vk] = max(vmin, min(vmax, int(raw_v)))
            updated["values"] = clean_vals
            clean_abilities.append(updated)
        _atomic_write_json(ABILITIES_PATH, clean_abilities)
        abilities_saved = len(clean_abilities)

    broadcasters_saved = 0
    if req.broadcasters is not None and BROADCASTERS_PATH.is_file():
        existing_b = json.loads(BROADCASTERS_PATH.read_text(encoding="utf-8"))
        existing_b_map = {b["id"]: b for b in existing_b}
        inc_b_map = {str(b.get("id", "")): b for b in req.broadcasters if isinstance(b, dict)}
        clean_broadcasters: list[dict[str, Any]] = []
        for bid, orig in existing_b_map.items():
            inc = inc_b_map.get(bid, orig)
            upd = dict(orig)
            upd["name"] = str(inc.get("name", orig["name"])).strip() or orig["name"]
            upd["champion"] = str(inc.get("champion", orig["champion"])).strip() or orig["champion"]
            upd["starting_cash"] = max(0, min(20, int(inc.get("starting_cash", orig.get("starting_cash", 5)))))
            upd["passive_title"] = str(inc.get("passive_title", orig["passive_title"])).strip() or orig["passive_title"]
            upd["passive_desc"] = str(inc.get("passive_desc", orig["passive_desc"])).strip() or orig["passive_desc"]
            upd["trump_name"] = str(inc.get("trump_name", orig["trump_name"])).strip() or orig["trump_name"]
            upd["trump_desc"] = str(inc.get("trump_desc", orig["trump_desc"])).strip() or orig["trump_desc"]
            inc_vals = inc.get("values") or {}
            clean_vals = {}
            for vdef in orig.get("value_defs") or []:
                vk = vdef["key"]
                vmin = int(vdef.get("min", 0))
                vmax = int(vdef.get("max", 100))
                raw_v = inc_vals.get(vk, (orig.get("values") or {}).get(vk, vmin))
                clean_vals[vk] = max(vmin, min(vmax, int(raw_v)))
            upd["values"] = clean_vals
            clean_broadcasters.append(upd)
        _atomic_write_json(BROADCASTERS_PATH, clean_broadcasters)
        broadcasters_saved = len(clean_broadcasters)

    events_saved = 0
    if req.events is not None and EVENTS_PATH.is_file():
        clean_events: list[dict[str, Any]] = []
        seen_eids: set[str] = set()
        valid_genres = {g.value for g in GenreId}
        valid_slots = {"manha", "tarde", "noite", "horario_nobre", "madrugada"}
        for ev in req.events:
            if not isinstance(ev, dict):
                continue
            eid = str(ev.get("id", "")).strip()
            if not eid or eid in seen_eids:
                continue
            seen_eids.add(eid)
            cleaned: dict[str, Any] = {
                "id": eid,
                "title": str(ev.get("title", eid)).strip() or eid,
                "desc": str(ev.get("desc", "")).strip(),
                "icon": str(ev.get("icon", "event_plantao")),
                "accent": str(ev.get("accent", "#d4a853")),
                "badges": ev.get("badges") if isinstance(ev.get("badges"), list) else [],
                "sfx": str(ev.get("sfx", "plantao")),
                "min_turn": max(1, min(20, int(ev.get("min_turn", 1)))),
                "enabled": bool(ev.get("enabled", True)),
                "stack_deltas": {
                    g: max(-6, min(6, int(v)))
                    for g, v in (ev.get("stack_deltas") or {}).items()
                    if g in valid_genres and int(v) != 0
                },
            }
            for int_key in (
                "cash_all",
                "discount_all",
                "extra_commercial_cash",
                "extra_indie_cash",
                "adult_power_bonus",
                "livre_power_bonus",
                "livre_bonus_cash",
                "slot_winner_bonus",
            ):
                if ev.get(int_key) not in (None, "", 0, "0"):
                    cleaned[int_key] = int(ev[int_key])
            for bool_key in ("ignore_age", "no_fatigue", "double_combos", "prime_jornalismo_double"):
                if ev.get(bool_key):
                    cleaned[bool_key] = True
            if ev.get("discount_genre") in valid_genres:
                cleaned["discount_genre"] = ev["discount_genre"]
            if ev.get("discard_rule") in ("over_2", "non_last", "hoarders_4"):
                cleaned["discard_rule"] = ev["discard_rule"]
            if ev.get("cap_multiplier") not in (None, "", 1, 1.0, "1", "1.0"):
                cleaned["cap_multiplier"] = max(0.2, min(2.0, float(ev["cap_multiplier"])))
            if isinstance(ev.get("slot_caps"), dict):
                sc = {s: max(5, min(60, int(v))) for s, v in ev["slot_caps"].items() if s in valid_slots and v not in (None, "", 0)}
                if sc:
                    cleaned["slot_caps"] = sc
            if isinstance(ev.get("boost_genre_flat"), dict):
                bg = {g: int(v) for g, v in ev["boost_genre_flat"].items() if g in valid_genres and int(v) != 0}
                if bg:
                    cleaned["boost_genre_flat"] = bg
            clean_events.append(cleaned)
        if clean_events:
            _atomic_write_json(EVENTS_PATH, clean_events)
            events_saved = len(clean_events)

    bots_saved = 0
    if req.bot_profiles is not None and BOTS_PATH.is_file():
        existing_bots = json.loads(BOTS_PATH.read_text(encoding="utf-8"))
        param_defs = existing_bots.get("param_defs", [])
        clean_profiles: list[dict[str, Any]] = []
        seen_bids: set[str] = set()
        for prof in req.bot_profiles:
            if not isinstance(prof, dict):
                continue
            pid = str(prof.get("id", "")).strip()
            if not pid or pid in seen_bids:
                continue
            seen_bids.add(pid)
            in_params = prof.get("params") or {}
            clean_params: dict[str, int | float] = {}
            for pdef in param_defs:
                pk = pdef["key"]
                pmin = float(pdef.get("min", 0.0))
                pmax = float(pdef.get("max", 20.0))
                raw_v = in_params.get(pk, pmin)
                if pdef.get("is_int"):
                    clean_params[pk] = max(int(pmin), min(int(pmax), int(round(float(raw_v)))))
                else:
                    clean_params[pk] = round(max(pmin, min(pmax, float(raw_v))), 3)
            clean_profiles.append(
                {
                    "id": pid,
                    "name": str(prof.get("name", pid)).strip() or pid,
                    "desc": str(prof.get("desc", "")).strip(),
                    "use_in_game": bool(prof.get("use_in_game", True)),
                    "use_in_sim": bool(prof.get("use_in_sim", True)),
                    "params": clean_params,
                }
            )
        if clean_profiles:
            _atomic_write_json(BOTS_PATH, {"param_defs": param_defs, "profiles": clean_profiles})
            bots_saved = len(clean_profiles)

    # Auto-sync Solo Pyodide bundle & MANUAL.md!
    bundle_res = _run_py("engine/scripts/bundle_for_web.py")
    manual_res = _run_py("engine/scripts/generate_manual.py")

    return {
        "ok": bundle_res["ok"] and manual_res["ok"],
        "cards_saved": len(serialized_cards),
        "abilities_saved": abilities_saved,
        "broadcasters_saved": broadcasters_saved,
        "events_saved": events_saved,
        "bots_saved": bots_saved,
        "genre_counts": genre_counts,
        "bundle_sync": bundle_res,
        "manual_sync": manual_res,
        "note": "Salvo em engine/data/ e sincronizado com MANUAL.md e engine-bundle.json!",
    }


@app.post("/api/admin/run-tests")
async def run_engine_tests() -> dict[str, Any]:
    res = _run_py("engine/tests/test_engine.py", timeout=60)
    return res


@app.post("/api/admin/simulate")
async def run_quick_simulation(matches: int = 400) -> dict[str, Any]:
    n = max(100, min(3000, int(matches)))
    code = f"""
import json, sys
sys.path.insert(0, r"{ENGINE_DIR}")
sys.path.insert(0, r"{ENGINE_DIR / 'scripts'}")
import v2_balance_lab as lab
res = lab.run_benchmark(n_games={n}, evolve=False)
print(json.dumps(res, ensure_ascii=False))
"""
    proc = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, timeout=180)
    if proc.returncode != 0:
        raise HTTPException(status_code=500, detail=proc.stderr or proc.stdout or "Falha na simulação.")
    try:
        data = json.loads(proc.stdout.strip().splitlines()[-1])
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Erro ao ler resultado da simulação: {err}")
    return {"ok": True, "matches": n, "result": data}


@app.get("/media/icons.js")
async def admin_game_icons() -> FileResponse:
    return FileResponse(
        FRONTEND_DIR / "icons.js",
        media_type="application/javascript",
        headers={"Cache-Control": "no-store, must-revalidate"},
    )


app.mount("/media/cards", StaticFiles(directory=str(FRONTEND_DIR / "cards")), name="media_cards")
app.mount("/media/assets", StaticFiles(directory=str(FRONTEND_DIR / "assets")), name="media_assets")

app_static_dir = ADMIN_DIR / "static"
app_static_dir.mkdir(parents=True, exist_ok=True)


@app.get("/")
async def admin_index() -> FileResponse:
    return FileResponse(
        app_static_dir / "index.html",
        headers={"Cache-Control": "no-store, must-revalidate"},
    )


app.mount("/", StaticFiles(directory=str(app_static_dir)), name="admin_static")
