# Classificação Etária Pocket

Jogo de tabuleiro digital (mobile-first e responsivo para desktop) inspirado em **Classificação Etária**, *Wingspan* e *7 Wonders*, com arquitetura **desacoplada** entre front-end 100% estático e back-end **Python (FastAPI + WebSockets)**.

- **Front-end Estático (GitHub Pages):** https://bsguedes.github.io/classificacao-etaria-pocket/
- **Manual Completo (v2):** [MANUAL.md](MANUAL.md)
- **Relatório de Balanceamento (v2):** [BALANCE_V2_REPORT.md](BALANCE_V2_REPORT.md)

---

## Arquitetura Desacoplada

```text
classificacao-etaria-pocket/
├── frontend/                   # 100% estático (HTML, CSS, JS puro, 100 cartas e logos)
│   ├── index.html              # Publicável direto no GitHub Pages / Cloudflare Pages / Netlify
│   ├── config.js               # Resolve URL da API (?api=..., localStorage, default ou :8000 local)
│   ├── app.js / icons.js / style.css
│   ├── assets/                 # Logos das emissoras, retratos e selos oficiais de C.E.
│   └── cards/                  # 100 imagens das atrações
├── backend/                    # API REST + WebSockets em Python (FastAPI)
│   ├── app/                    # Engine determinística, catálogo, bots, room_manager, main.py (CORS)
│   ├── data/cards.json         # Catálogo das 100 cartas reais
│   ├── scripts/                # Laboratório de balanceamento evolutivo + gerador de MANUAL.md
│   ├── tests/                  # Testes end-to-end (engine, WebSockets, CORS e fallback HTTP)
│   ├── requirements.txt
│   └── Dockerfile              # Container enxuto só com a API (SERVE_FRONTEND=0)
└── .github/workflows/
    └── deploy-pages.yml        # Publica automaticamente ./frontend no GitHub Pages
```

---

## Destaques do Jogo (v2)
- **10 Rodadas Simultâneas (2 a 6 jogadores + Bots):** Todos contratam e programam em segredo e revelam juntos, com prioridade rotativa pelo **Controle Remoto**.
- **Início só com Comerciais:** Os 5 horários (`Manhã`, `Tarde`, `Noite`, `Horário Nobre` e `Madrugada`, C.E. `L / 12 / 14 / 16 / 18`) começam ocupados por **Intervalos Comerciais**.
- **Pilhas Físicas de Demanda (100 cartas reais, 0..12 por pilha):** Toda rodada você contrata 1 talento grátis de qualquer pilha (mão sem limite). Cartas substituídas voltam embaralhadas à pilha; se secar, entram **Estagiários / Influencers**.
- **Alugar Horário (8 Produções Independentes com Contrato):** *Show da Fé*, *Feirão de Tapetes Persas*, *Ligue Já! Quiz 0900*, *Polishop*, *Tekpix*, *Ômega 3 Top Therm*, *Carnê do Baú / Tele Sena* e *Disque-Tarô*.
- **Share de até 100 pontos de IBOPE por Rodada:** Tetos por horário (`15 + 20 + 20 + 30 + 15 = 100`), sem bônus final separado.
- **7 Emissoras Assimétricas (Passiva + Trunfo 1x/jogo):** Globo, SBT, Record, Band, MTV, TV Cultura e RedeTV!.
- **23 Eventos de TV:** *Plantão da Globo*, *Final da Copa*, *Troféu Imprensa*, *Teleton*, *Criança Esperança*, *Horário Eleitoral Gratuito*, *Debate Presidencial*, *Corte de Orçamento* e mais.

---

## Como Rodar Localmente (Modo Desacoplado)

### 1. Back-end (API + WebSockets na porta `8000`)
```powershell
python -m venv .venv
.\.venv\Scripts\pip.exe install -r backend\requirements.txt
$env:SERVE_FRONTEND="0"
.\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

### 2. Front-end Estático (porta `3000`, ou direto pelo GitHub Pages)
```powershell
python -m http.server 3000 --directory frontend
```
Abra `http://localhost:3000` (o `frontend/config.js` detecta automaticamente a API local em `:8000`).

> **Dica (modo rápido em 1 processo):** se rodar `uvicorn` sem `SERVE_FRONTEND=0` dentro do monorepo, a API serve `frontend/` automaticamente em `http://localhost:8000`.

---

## Como Conectar o Front-end Publicado (GitHub Pages / Cloudflare Pages) ao seu Servidor
1. Suba o back-end com Docker (Raspberry Pi 5, VPS, Fly.io, Render ou PC local com Cloudflare Tunnel `cloudflared tunnel --url http://localhost:8000`):
   ```bash
   docker build -t ce-pocket-api ./backend
   docker run -p 8000:8000 -e ALLOWED_ORIGINS="https://bsguedes.github.io" ce-pocket-api
   ```
2. Abra `https://bsguedes.github.io/classificacao-etaria-pocket/`, clique em **SERVIDOR** na tela inicial e cole a URL HTTPS do seu back-end — ou compartilhe o link direto com `?api=https://sua-api.trycloudflare.com` (o botão **COPIAR CONVITE** já inclui `&api=...` automaticamente!).
3. Quando tiver um domínio fixo da API, basta preencher `DEFAULT_API_BASE` em `frontend/config.js`.

---

## Testes Automatizados & Manual
```powershell
.\.venv\Scripts\python.exe backend\tests\test_turn_flow.py
.\.venv\Scripts\python.exe backend\scripts\generate_manual.py
```
