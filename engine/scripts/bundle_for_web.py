"""Bundle pure `engine/` sources (`ce_engine/*.py` + `data/cards.json`) into a single
JSON payload (`frontend/engine-bundle.json`) so Pyodide can run the exact same Python
rules engine 100% client-side in the browser (Solo vs. Bots mode).
"""
from __future__ import annotations

import json
from pathlib import Path

ENGINE_ROOT = Path(__file__).resolve().parent.parent
REPO_ROOT = ENGINE_ROOT.parent
OUTPUT_PATH = REPO_ROOT / "frontend" / "engine-bundle.json"


def build_web_bundle() -> dict[str, str]:
    files: dict[str, str] = {}
    pkg_dir = ENGINE_ROOT / "ce_engine"
    for py_file in sorted(pkg_dir.glob("*.py")):
        rel = f"ce_engine/{py_file.name}"
        files[rel] = py_file.read_text(encoding="utf-8")

    for data_name in ("cards.json", "game_settings.json", "abilities.json", "broadcasters.json", "events.json", "bots.json"):
        dpath = ENGINE_ROOT / "data" / data_name
        if dpath.is_file():
            files[f"data/{data_name}"] = dpath.read_text(encoding="utf-8")
    return files


def main() -> None:
    files = build_web_bundle()
    payload = {
        "version": 1,
        "files": files,
    }
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    size_kb = OUTPUT_PATH.stat().st_size / 1024
    print(f"BUNDLED {OUTPUT_PATH} ({len(files)} files, {size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
