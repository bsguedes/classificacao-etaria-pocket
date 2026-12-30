"""Backend session & API server package for Classificação Etária Pocket."""
from __future__ import annotations

import sys
from pathlib import Path

# Allow running directly from the monorepo (`uvicorn app.main:app --app-dir backend`)
# without requiring a separate PYTHONPATH or editable install.
_ENGINE_DIR = Path(__file__).resolve().parent.parent.parent / "engine"
if _ENGINE_DIR.is_dir() and str(_ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(_ENGINE_DIR))
