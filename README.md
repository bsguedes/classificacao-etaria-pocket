# Classificação Etária Pocket

Jogo de tabuleiro digital (mobile-first e responsivo para desktop) inspirado em **Classificação Etária**, *Wingspan* e *7 Wonders*, organizado em **3 módulos independentes**: **`frontend/`**, **`backend/`** e **`engine/`**.

- **Front-end Estático (GitHub Pages):** https://bsguedes.github.io/classificacao-etaria-pocket/
- **Manual Completo (v2):** [MANUAL.md](MANUAL.md)
- **Relatório de Balanceamento (v2):** [BALANCE_V2_REPORT.md](BALANCE_V2_REPORT.md)

---

## Arquitetura em 3 Camadas (`frontend` · `backend` · `engine`)

- **Modo Solo (100% no navegador, sem servidor):** ao clicar em **JOGAR SOLO (VS BOTS)** no [GitHub Pages](https://bsguedes.github.io/classificacao-etaria-pocket/), o cliente carrega o **Pyodide (Python em WebAssembly)** com o pacote `engine/ce_engine` empacotado automaticamente em `frontend/engine-bundle.json` — rodando exatamente a mesma lógica Python do servidor, sem duplicação de código e sem precisar de back-end ligado!
- **Modo Multiplayer Online:** conecta na API FastAPI + WebSockets (`backend/`) para partidas entre humanos e registro de estatísticas.

```text
classificacao-etaria-pocket/
├── frontend/                   # 100% estático (HTML, CSS, JS puro, 100 cartas e logos)
│   ├── index.html              # Publicável direto no GitHub Pages / Cloudflare Pages / Netlify
│   ├── config.js               # Resolve URL da API (?api=..., localStorage, default ou :8000 local)
│   ├── solo_engine.js          # Runtime Python em WebAssembly (Pyodide) para modo Solo vs Bots
│   ├── engine-bundle.json      # Bundle gerado de engine/ce_engine + cards.json para o Pyodide
│   ├── app.js / icons.js / style.css
│   ├── assets/                 # Logos das emissoras, retratos e selos oficiais de C.E.
│   └── cards/                  # 100 imagens das atrações
├── engine/                     # Lógica pura do jogo (zero dependência de FastAPI/HTTP/DB)
│   ├── ce_engine/
│   │   ├── models.py           # Modelos Pydantic (RoomSnapshot, PlayerState, Card, Slots)
│   │   ├── catalog.py          # Catálogo das 100 cartas, 7 emissoras, 8 indies e 23 eventos
│   │   ├── engine.py           # Motor determinístico de turnos, conservação física e IBOPE
│   │   └── bots.py             # IA dos bots (draft + programação + trunfos)
│   ├── data/cards.json         # Base das 100 cartas reais
│   ├── scripts/                # bundle_for_web.py, v2_balance_lab.py e generate_manual.py
│   ├── tests/test_engine.py    # Testes unitários puros do motor
│   ├── pyproject.toml
│   └── requirements.txt        # Apenas pydantic
├── backend/                    # Sessões multiplayer, WebSockets, REST e persistência de stats
│   ├── app/
│   │   ├── main.py             # FastAPI, CORS, REST, WebSockets, fallback HTTP e /api/stats/summary
│   │   ├── room_manager.py     # Gerenciamento de salas ativas e broadcast de estado
│   │   └── stats_store.py      # Camada de estatísticas de partidas humanas (pronta para SQLite/DB)
│   ├── tests/test_turn_flow.py # Testes end-to-end (API, WS, CORS, fallback HTTP e stats)
│   ├── requirements.txt
│   └── Dockerfile              # Container enxuto só com engine + backend (SERVE_FRONTEND=0)
└── .github/workflows/
    └── deploy-pages.yml        # Empacota engine/ e publica ./frontend no GitHub Pages
```

---

## Como Rodar Localmente (Modo Desacoplado)

### 1. Back-end + Engine (API + WebSockets na porta `8000`)
```powershell
python -m venv .venv
.\.venv\Scripts\pip.exe install -r engine\requirements.txt -r backend\requirements.txt
$env:SERVE_FRONTEND="0"
.\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

### 2. Front-end Estático (porta `3000`, acessível no celular da mesma rede)
```powershell
python -m http.server 3000 --bind 0.0.0.0 --directory frontend
```
Abra `http://localhost:3000` no PC ou `http://<SEU-IP-LOCAL>:3000` no celular (`frontend/config.js` detecta automaticamente a API na porta `8000`).

---

## Como Rodar com Docker (Raspberry Pi 5 / VPS)
Execute o build a partir da **raiz do repositório** (copia apenas `engine/` e `backend/`, sem `frontend/`):
```bash
docker build -f backend/Dockerfile -t ce-pocket-api .
docker run -p 8000:8000 -e ALLOWED_ORIGINS="https://bsguedes.github.io" ce-pocket-api
```

---

## Testes Automatizados, Manual & Admin Studio Local
```powershell
# Testes unitários puros da engine (sem FastAPI)
.\.venv\Scripts\python.exe engine\tests\test_engine.py

# Testes de integração do backend (REST + WebSockets + CORS + stats)
.\.venv\Scripts\python.exe backend\tests\test_turn_flow.py

# Regerar MANUAL.md e bundle web (Pyodide) a partir da engine
.\.venv\Scripts\python.exe engine\scripts\generate_manual.py
.\.venv\Scripts\python.exe engine\scripts\bundle_for_web.py

# Abrir o Admin Studio local (somente 127.0.0.1 — edita cartas, habilidades, emissoras e roda simulações)
.\.venv\Scripts\uvicorn.exe server:app --app-dir admin --host 127.0.0.1 --port 8081
```
