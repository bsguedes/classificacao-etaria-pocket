// Classificação Etária Pocket — 100% Client-Side Python Solo Engine (via Pyodide WebAssembly)
(function () {
  const PYODIDE_VERSION = "0.27.5";
  const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
  const PYODIDE_SCRIPT_URL = `${PYODIDE_INDEX_URL}pyodide.js`;

  let pyodide = null;
  let pyCreateFn = null;
  let pyDispatchFn = null;
  let initPromise = null;

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      if (typeof window.loadPyodide === "function") return resolve();
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", () => reject(new Error("Falha ao carregar Pyodide CDN.")), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Falha ao carregar Pyodide CDN. Verifique sua conexão."));
      document.head.appendChild(script);
    });
  }

  const PYTHON_BOOTSTRAP = `
import json
import sys
from pathlib import Path

if "/ce_pkg" not in sys.path:
    sys.path.insert(0, "/ce_pkg")

from pydantic import ValidationError
from ce_engine import DiscardCardSubmission, DraftSubmission, GameRoom, LOADING_TIPS, TurnSubmission


class _SoloSession:
    def __init__(self) -> None:
        self.room = None
        self.player_id = None

    def create_room(self, player_name: str, broadcaster_id=None, initial_bots: int = 2) -> str:
        self.room = GameRoom("SOLO")
        player = self.room.add_player(player_name or "Emissora 1", broadcaster_id=broadcaster_id)
        self.player_id = player.player_id
        for _ in range(max(1, min(5, int(initial_bots)))):
            self.room.add_bot()
        return json.dumps({
            "room_code": self.room.code,
            "player_id": self.player_id,
            "state": self.room.state_for_player(self.player_id),
        })

    def dispatch(self, msg_json: str) -> str:
        if self.room is None or self.player_id is None:
            return json.dumps({"ok": False, "error": "Nenhuma partida solo ativa."})
        try:
            msg = json.loads(msg_json)
            mtype = msg.get("type")
            pid = self.player_id
            room = self.room

            if mtype == "set_broadcaster":
                room.set_broadcaster(pid, msg.get("broadcaster_id") or "globo")
            elif mtype == "add_bot":
                room.add_bot()
            elif mtype == "remove_player":
                target_id = msg.get("target_id")
                if target_id and target_id != pid:
                    room.remove_player(target_id)
            elif mtype == "start_game":
                if room.state.phase == "lobby":
                    room.start_game()
            elif mtype == "discard_card":
                dcard = DiscardCardSubmission.model_validate(msg.get("payload", {}))
                room.discard_hand_card(pid, dcard.card_id)
            elif mtype == "submit_draft":
                dsub = DraftSubmission.model_validate(msg.get("payload", {}))
                room.submit_draft(pid, dsub)
            elif mtype == "submit_action":
                sub = TurnSubmission.model_validate(msg.get("payload", {}))
                room.submit_action(pid, sub)
            elif mtype == "ack_reveal":
                room.ack_reveal(pid)
            elif mtype == "play_again":
                room.state.phase = "lobby"
                room.state.final_standings = []
                room.state.last_resolution = []
                room.state.last_ibope_summary = {}
            else:
                return json.dumps({"ok": False, "error": f"Comando desconhecido: {mtype}"})

            return json.dumps({"ok": True, "state": room.state_for_player(pid)})
        except (ValueError, ValidationError) as err:
            return json.dumps({"ok": False, "error": str(err)})
        except Exception as err:
            return json.dumps({"ok": False, "error": f"Erro na engine local: {err}"})


_CE_SOLO = _SoloSession()


def ce_solo_create(player_name: str, broadcaster_id=None, initial_bots: int = 2) -> str:
    return _CE_SOLO.create_room(player_name, broadcaster_id, initial_bots)


def ce_solo_dispatch(msg_json: str) -> str:
    return _CE_SOLO.dispatch(msg_json)
`;

  async function init(onProgress) {
    if (pyodide) return pyodide;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      try {
        onProgress?.("Baixando runtime Python (WebAssembly)...");
        await loadScriptOnce(PYODIDE_SCRIPT_URL);

        onProgress?.("Inicializando Python no navegador...");
        const py = await window.loadPyodide({ indexURL: PYODIDE_INDEX_URL });

        onProgress?.("Carregando pydantic e pacote ce_engine...");
        const bundleUrl = window.CEConfig
          ? `${window.CEConfig.assetUrl("engine-bundle.json")}?v=29`
          : "./engine-bundle.json?v=29";

        const [, bundleRes] = await Promise.all([
          py.loadPackage("pydantic"),
          fetch(bundleUrl),
        ]);

        if (!bundleRes.ok) {
          throw new Error(`Não foi possível carregar engine-bundle.json (HTTP ${bundleRes.status}).`);
        }
        const bundle = await bundleRes.json();

        onProgress?.("Montando as 100 cartas, 10 emissoras e 23 eventos...");
        py.FS.mkdirTree("/ce_pkg/ce_engine");
        py.FS.mkdirTree("/ce_pkg/data");
        for (const [relPath, content] of Object.entries(bundle.files || {})) {
          py.FS.writeFile(`/ce_pkg/${relPath}`, content, { encoding: "utf8" });
        }

        await py.runPythonAsync(PYTHON_BOOTSTRAP);
        pyCreateFn = py.globals.get("ce_solo_create");
        pyDispatchFn = py.globals.get("ce_solo_dispatch");
        pyodide = py;
        onProgress?.("Motor Python pronto!");
        return pyodide;
      } catch (err) {
        initPromise = null;
        throw err;
      }
    })();

    return initPromise;
  }

  async function createSoloRoom(playerName, broadcasterId = null, initialBots = 2, onProgress = null) {
    await init(onProgress);
    const raw = pyCreateFn(playerName || "Emissora 1", broadcasterId, initialBots);
    return JSON.parse(raw);
  }

  async function dispatchCommand(payload) {
    if (!pyDispatchFn) {
      return { ok: false, error: "Engine local ainda não inicializada." };
    }
    const raw = pyDispatchFn(JSON.stringify(payload));
    return JSON.parse(raw);
  }

  function isReady() {
    return Boolean(pyodide);
  }

  window.CESoloEngine = {
    init,
    isReady,
    createSoloRoom,
    dispatchCommand,
  };
})();
