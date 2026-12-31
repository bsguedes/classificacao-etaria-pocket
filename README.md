# Classificação Etária Pocket

Jogo de tabuleiro digital (mobile-first e responsivo para desktop) inspirado em **Classificação Etária**, *Wingspan* e *7 Wonders*, organizado em **4 módulos independentes**: **`frontend/`**, **`backend/`**, **`engine/`** e **`admin/`** (ferramenta local de balanceamento).

- **Jogue agora (GitHub Pages — Modo Solo sem servidor):** https://bsguedes.github.io/classificacao-etaria-pocket/
- **Manual Completo (v2 — sincronizado com a engine):** [MANUAL.md](MANUAL.md)
- **Relatório de Balanceamento Evolutivo (v2):** [BALANCE_V2_REPORT.md](BALANCE_V2_REPORT.md)

---

## Visão Geral da Arquitetura

O projeto foi desenhado para manter **uma única fonte de verdade em Python (`engine/`)** capaz de rodar em três contextos sem duplicação de regras:
1. **No navegador (Modo Solo vs. Bots)** via **Pyodide (Python em WebAssembly)** no GitHub Pages, sem nenhum servidor ligado.
2. **No servidor multiplayer (`backend/`)** via **FastAPI + WebSockets + fallback HTTP**, gerenciando salas ativas e estatísticas de partidas humanas.
3. **Em ferramentas locais (`admin/` e `v2_balance_lab.py`)** para edição visual de cartas, habilidades, eventos, emissoras, bots e simulações de balanceamento.

### 1. Mapa de Componentes e Interações

```mermaid
flowchart TB
    subgraph Client["frontend/ (100% Estático — GitHub Pages / CDN)"]
        UI["UI Web (index.html, app.js, icons.js, style.css)"]
        CFG["config.js (API URL & Assets)"]
        SOLO["solo_engine.js (Pyodide WebAssembly)"]
        BUNDLE["engine-bundle.json (11 arquivos)"]
        MEDIA["cards/ (100 fotos) + assets/ (logos & C.E.)"]
    end

    subgraph Server["backend/ (FastAPI — Docker / Raspberry Pi / Local)"]
        API["main.py (REST, WebSockets, CORS, HTTP Fallback)"]
        RM["room_manager.py (Salas Ativas & Broadcast)"]
        STATS["stats_store.py (Estatísticas de Partidas Humanas)"]
    end

    subgraph Core["engine/ (Python Puro — Zero Dependência Web)"]
        RULES["ce_engine/engine.py (GameRoom & Apuração IBOPE)"]
        CAT["ce_engine/catalog.py + models.py"]
        BOTS["ce_engine/bots.py (IA Parametrizada)"]
        DATA["data/*.json (Cartas, Habilidades, Emissoras, Eventos, Bots, Regras)"]
        LAB["scripts/ (v2_balance_lab.py, bundle_for_web.py, generate_manual.py)"]
    end

    subgraph Studio["admin/ (Somente 127.0.0.1:8081 — Nunca publicado em produção)"]
        ADMIN_UI["Admin Studio UI (Cartas, Habilidades, Eventos, Emissoras, Bots, Lab)"]
        ADMIN_API["server.py (Validação, Persistência Atômica & Simulação)"]
    end

    UI --> CFG
    UI --> MEDIA
    UI -- "Modo Solo (Offline)" --> SOLO
    SOLO -- "Carrega ce_engine em memória" --> BUNDLE
    UI -- "Modo Online (HTTPS / WSS)" --> API
    API --> RM
    RM --> RULES
    RM -- "Ao finalizar partida humana" --> STATS
    RULES --> CAT
    RULES --> BOTS
    CAT --> DATA
    BOTS --> DATA

    ADMIN_UI --> ADMIN_API
    ADMIN_API -- "Lê / Salva JSON" --> DATA
    ADMIN_API -- "Sincroniza" --> LAB
    LAB -- "Gera" --> BUNDLE
```

---

### 2. Fluxo de uma Rodada Simultânea

Tanto no **Modo Online** (`WebSocket` / fallback `HTTP POST`) quanto no **Modo Solo** (`Pyodide`), a UI envia os mesmos comandos (`submit_draft`, `submit_action`, `ack_reveal`) e recebe o mesmo payload de `state_for_player()`:

```mermaid
sequenceDiagram
    actor Player as Jogador (frontend/app.js)
    participant Transport as Transporte (WS/HTTP ou Pyodide)
    participant Room as GameRoom (engine/ce_engine)
    participant Bots as Bots (ce_engine/bots.py)
    participant Stats as stats_store.py (Online)

    Room->>Room: _begin_turn() — Sorteia Evento (se rodada >= first_event_turn)
    Room->>Bots: choose_bot_draft() para todos os bots
    Room-->>Player: Estado (phase = "draft", current_event)

    Player->>Transport: submit_draft(genre)
    Transport->>Room: Registra escolha do baralho (ou Estagiário se vazio)
    Room->>Bots: choose_bot_action() para todos os bots
    Room-->>Player: Estado (phase = "action", 2 propostas de Aluguel)

    Player->>Transport: submit_action(play | rent | keep, use_trump)
    Transport->>Room: Resolve simultaneamente (Trunfos -> Ações -> Caixa -> Habilidades -> Share 100 IBOPE)
    Room-->>Player: Estado (phase = "reveal", placar e share por horário)

    Player->>Transport: ack_reveal()
    Transport->>Room: Avança rodada ou encerra partida (phase = "finished")
    opt Partida Online Finalizada com Humanos
        Room->>Stats: record_match(RoomSnapshot)
    end
    Room-->>Player: Placar final + Story 9:16 (Canvas PNG)
```

---

### 3. Pipeline de Dados e Sincronização (Fonte Única da Verdade)

Toda a configuração de balanceamento vive em `engine/data/*.json` — permitindo editar visualmente no **Admin Studio** e propagar para todos os alvos automaticamente:

```mermaid
flowchart LR
    subgraph JSONs["engine/data/ (Fonte Única da Verdade)"]
        J1["cards.json (100 cartas)"]
        J2["abilities.json (23 habilidades)"]
        J3["broadcasters.json (10 emissoras)"]
        J4["events.json (23 eventos)"]
        J5["bots.json (6+ estratégias)"]
        J6["game_settings.json (max_turns, first_event_turn, indies)"]
    end

    JSONs --> ENG["ce_engine (Motor Python)"]
    JSONs --> BUNDLER["bundle_for_web.py"]
    JSONs --> MAN["generate_manual.py"]
    JSONs --> SIM["v2_balance_lab.py"]

    ENG --> BACK["backend/ (API Multiplayer)"]
    BUNDLER --> WEB["frontend/engine-bundle.json -> GitHub Pages (Solo Pyodide)"]
    MAN --> DOC["MANUAL.md"]
    SIM --> REP["Simulações & Relatórios de Balanceamento"]
```

---

## Estrutura de Diretórios e Responsabilidades

| Pasta | Responsabilidade | Onde roda |
|---|---|---|
| [`frontend/`](frontend/) | Interface 100% estática (HTML/CSS/JS puro), 100 fotos de cartas, logos das 10 emissoras, selos oficiais de C.E., Story 9:16 e runtime Pyodide (`solo_engine.js`). | GitHub Pages / Cloudflare Pages / servidor estático local (`:3000`). |
| [`engine/`](engine/) | Regras puras do jogo (`ce_engine`), conservação física das 100 cartas, apuração de IBOPE em inteiros, IA parametrizada dos bots, dados JSON, simulador de balanceamento e gerador do manual. Depende **apenas de `pydantic`**. | Importado pelo `backend/`, empacotado no `frontend/` (Pyodide) e editado pelo `admin/`. |
| [`backend/`](backend/) | Sessões multiplayer em memória (`room_manager.py`), endpoints REST + WebSockets + fallback HTTP (`main.py`), CORS e persistência de estatísticas de partidas humanas (`stats_store.py`). | Docker / Raspberry Pi 5 / VPS / local (`:8000`). |
| [`admin/`](admin/) | Painel local-only (`127.0.0.1:8081`) para editar cartas (com ordenação/filtros por coluna), habilidades, eventos, emissoras, bots, histogramas e rodar testes/simulações com 1 clique. | Exclusivamente local (`127.0.0.1:8081`); ignorado no Docker e no GitHub Pages. |

```text
classificacao-etaria-pocket/
├── frontend/                   # Cliente Web 100% estático
│   ├── index.html              # Publicado no GitHub Pages
│   ├── config.js               # Resolve URL da API (?api=..., localStorage, default ou :8000 local)
│   ├── solo_engine.js          # Runtime Python em WebAssembly (Pyodide) para Modo Solo
│   ├── engine-bundle.json      # Bundle gerado de engine/ce_engine + engine/data/*.json
│   ├── app.js / icons.js / style.css
│   ├── assets/                 # Logos das 10 emissoras, retratos e selos de C.E.
│   └── cards/                  # 100 imagens das atrações
├── engine/                     # Lógica pura do jogo (zero FastAPI / HTTP / DB)
│   ├── ce_engine/              # models.py, catalog.py, engine.py, bots.py
│   ├── data/                   # cards.json, abilities.json, broadcasters.json, events.json, bots.json, game_settings.json
│   ├── scripts/                # bundle_for_web.py, generate_manual.py, v2_balance_lab.py
│   ├── tests/test_engine.py    # Testes unitários puros da engine
│   ├── pyproject.toml
│   └── requirements.txt        # Apenas pydantic
├── backend/                    # Sessões multiplayer, WebSockets, REST e stats
│   ├── app/                    # main.py, room_manager.py, stats_store.py
│   ├── tests/test_turn_flow.py # Testes end-to-end (REST, WS, CORS, fallback HTTP e stats)
│   ├── requirements.txt
│   └── Dockerfile              # Container enxuto só com engine + backend (SERVE_FRONTEND=0)
├── admin/                      # Admin Studio local-only (127.0.0.1:8081)
│   ├── server.py               # API local de edição, validação, sync e simulação
│   └── static/                 # index.html, app.js, style.css
└── .github/workflows/
    └── deploy-pages.yml        # Empacota engine/ e publica ./frontend no GitHub Pages
```

---

## Como Rodar Localmente

### 1. Instalar dependências (1x)
```powershell
python -m venv .venv
.\.venv\Scripts\pip.exe install -r engine\requirements.txt -r backend\requirements.txt
```

### 2. Back-end API + WebSockets (porta `8000`)
```powershell
$env:SERVE_FRONTEND="0"
.\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

### 3. Front-end Estático (porta `3000`, acessível no celular da mesma rede)
```powershell
python -m http.server 3000 --bind 0.0.0.0 --directory frontend
```
Abra `http://localhost:3000` no PC ou `http://<SEU-IP-LOCAL>:3000` no celular (`config.js` detecta automaticamente a API na porta `8000`).

### 4. Admin Studio Local (somente `127.0.0.1:8081`)
```powershell
.\.venv\Scripts\uvicorn.exe server:app --app-dir admin --host 127.0.0.1 --port 8081
```
Abra `http://127.0.0.1:8081` para editar cartas, habilidades, eventos, emissoras, bots, visualizar histogramas e rodar simulações locais salvando direto em `engine/data/`.

---

## Docker (Raspberry Pi 5 / VPS)
Execute o build a partir da **raiz do repositório** (copia apenas `engine/` e `backend/`, excluindo `frontend/` e `admin/` via `.dockerignore`):
```bash
docker build -f backend/Dockerfile -t ce-pocket-api .
docker run -p 8000:8000 -e ALLOWED_ORIGINS="https://bsguedes.github.io" ce-pocket-api
```
Para conectar o GitHub Pages ao seu servidor, clique em **SERVIDOR** na tela inicial de https://bsguedes.github.io/classificacao-etaria-pocket/ e cole a URL HTTPS da API (por exemplo, via `cloudflared tunnel --url http://localhost:8000`). O botão **COPIAR CONVITE** inclui `?room=XXXX&api=...` automaticamente.

---

## Testes Automatizados & Scripts
```powershell
# Testes unitários puros da engine (sem FastAPI)
.\.venv\Scripts\python.exe engine\tests\test_engine.py

# Testes de integração do backend (REST + WebSockets + CORS + fallback HTTP + stats)
.\.venv\Scripts\python.exe backend\tests\test_turn_flow.py

# Regerar MANUAL.md e bundle web (Pyodide) a partir de engine/data/
.\.venv\Scripts\python.exe engine\scripts\generate_manual.py
.\.venv\Scripts\python.exe engine\scripts\bundle_for_web.py
```
