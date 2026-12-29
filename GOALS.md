# 🎯 Classificação Etária Pocket — Iteration Goals

Este documento define os objetivos de evolução e critérios de qualidade para o agente iterar de forma autônoma sobre **Classificação Etária Pocket** (`C:\Users\Bruno\.gemini\antigravity\scratch\ce-pocket`).

---

## Regras de Ouro (Guardrails)
1. **ZERO emojis na interface do jogo** (cartas, HUD, botões, pilhas de demanda, horários, eventos, modais e Story final). Substituir 100% dos emojis por **iconografia SVG autoral** coesa e legível, combinada com os ativos reais em `static/assets/`.
2. **Menos texto, mais impacto visual:** durante a partida, o jogador deve bater o olho e entender tudo por ícones e números. Textos longos (lore/flavor e descrição detalhada da habilidade) só aparecem quando o jogador **clica na carta para vê-la em tela cheia**.
3. **Mobile-first real:** tudo precisa caber confortavelmente em telas de celular (360px–430px de largura) sem poluição visual ou texto cortado.
4. **Regressão zero:** após cada marco concluído, rodar `.\.venv\Scripts\python.exe tests\test_turn_flow.py` e garantir 100% de aprovação, além de verificar o carregamento de todas as rotas estáticas e imagens.
5. **Atualizar este arquivo:** marcar cada item concluído com `[x]` e registrar brevemente o que foi feito na seção *Log de Iterações*.

---

## Ativos Reais Já Disponíveis no Projeto
- **Logos reais das emissoras** (`static/assets/emissoras/`):
  - `logo02globo.png` (Globo)
  - `logo05sbt.png` (SBT)
  - `logo04record.png` (Record)
  - `logo01band.png` (Band)
  - `logo03mtv.png` (MTV)
- **Retratos dos Campeões** (`static/assets/emissoras/`):
  - `ch_faustao.jpg`, `ch_silvio.jpg`, `ch04xuxa.jpg`, `ch_ana.jpg`, `ch_gordo.jpg`
- **Ícones originais do jogo físico** (`static/assets/icons/`):
  - `L.png`, `12.png`, `14.png`, `16.png`, `18.png`, `ibope.png`, `star.png`, etc.
- **Fotos reais das 60 cartas** (`static/cards/`).

---

## Marcos Prioritários

### [x] 1. Sistema de Iconografia SVG Autoral (Zero Emojis)
- Criar um módulo dedicado de ícones SVG (ex.: `static/icons.js` ou sprite SVG em `index.html`) com estilo visual consistente (TV aberta / estúdio retrô-moderno).
- Ícones obrigatórios:
  - **Economia & HUD:** Dinheiro (`$`), Sucesso (`Estrela/IBOPE`), Controle Remoto (prioridade), Mão/Cartas, Trunfo (raio), Som ligado/mudo, Info, Copiar link, Bot/CPU, Coroa (host).
  - **5 Horários da Grade:** Manhã, Tarde, Noite, Horário Nobre, Madrugada.
  - **5 Gêneros (Pilhas de Demanda):** Jornalismo, Esportes, Dramaturgia, Auditório, Humor & Infantil.
  - **Habilidades das Cartas (linguagem visual compacta):**
    - Ganhar dinheiro (`+ $`), Comprar carta (`+ carta`), Pião do Baú (pião estilizado), Dado pra Você (dado estilizado), Combo (elo/dupla + retrato ou nome curto do parceiro), Aumentar demanda (`↑ gênero`), Sabotar demanda (`↓ gênero`), Roubar dinheiro, Escudo/Proteção, Bônus de horário (Manhã/Noite), Polêmico (bomba/alerta).
- Remover **todos** os emojis do HTML, JS e strings de UI enviadas pelo backend (ou renderizar ícones a partir de chaves estruturadas no frontend).

### [x] 2. Cartas Limpas + Inspeção em Tela Cheia
- **Na mão (carrossel) e na grade:** exibir apenas a foto real, selo de Classificação Etária, custo (`$`), Sucesso base, ícone do gênero e uma **barra compacta de ícones da habilidade** (sem parágrafos de texto!).
- **Ao tocar em uma carta:** abrir um modal em **tela cheia** apresentando:
  - Foto ampliada da atração, nome, atributo, ano, selo C.E. e gênero;
  - **Texto de flavor (lore)** e explicação completa da habilidade;
  - Seletor visual dos 5 horários (Manhã → Madrugada) com ícones claros de bloqueio por C.E. ou substituição.

### [x] 3. Telas de Transição para Cada Fase do Turno
- Implementar um componente de **Transition Splash** em tela cheia (com animação suave, auto-fechamento após ~2–2.5s e toque para pular) para cada momento do turno:
  1. **Anúncio do Evento do Turno:** tela cheia estilo *Plantão* / vinheta de TV com título, arte/ícone do evento e resumo iconográfico do efeito → ao sumir, fixa um **botão/badge compacto no topo do HUD** mostrando apenas o ícone do evento + lembrete iconográfico (ex.: `[Jornalismo] +3`, `[Cadeado Aberto]`). Tocar nesse badge reabre o detalhe completo do evento.
  2. **Rodando a Grade (Engine):** transição breve mostrando *Manhã → Madrugada* gerando Sucesso e Dinheiro.
  3. **Injeção de Demanda:** transição rápida anunciando quanto Sucesso foi gerado para investir nas pilhas.
  4. **NO AR! (Revelação Simultânea):** vinheta rápida antes de revelar as jogadas de todas as emissoras juntas.

### [x] 4. Identidade Real das Emissoras (Logos & Campeões)
- Usar os arquivos reais em `static/assets/emissoras/` (`logo01band.png`, `logo02globo.png`, `logo03mtv.png`, `logo04record.png`, `logo05sbt.png`) e os retratos dos campeões (`ch_*.jpg`) em:
  - Seleção de emissora no Lobby (mostrando logo real + foto do campeão + ícones da passiva/trunfo);
  - Faixa de jogadores (strip de rivais) e HUD;
  - Feed de Revelação Simultânea;
  - Pódio final e Story compartilhável.

### [x] 5. Visual Rico para Rivais e Programação Final (Com Imagens Reais)
- **Visualização de Rivais:** ao abrir "Ver Rivais" (ou tocar em um rival na faixa superior), mostrar a **grade de 5 horários do rival com as fotos reais dos personagens/atrações** em cada slot (e logo real da emissora), não apenas texto!
- **Tela Final & Story Compartilhável (`story-canvas` 9:16 PNG):**
  - Mostrar a grade final da emissora com as **imagens reais de cada atração** nos 5 horários (Manhã → Madrugada), logo real da emissora, selo de Classificação Etária e pontuação final de IBOPE.
  - Garantir que o `<canvas>` aguarde o pré-carregamento (`Image.onload`) de todas as fotos das atrações e da logo da emissora antes de desenhar/exportar o PNG (com fallback elegante caso alguma falhe).

### [x] 6. Polimento Final & Verificação Visual
- Rodar `tests/test_turn_flow.py` garantindo que toda a lógica de 10 turnos + WebSockets continua 100% funcional.
- Subir o servidor local, abrir em viewport mobile (ex.: 390×844) e verificar visualmente todas as telas (Home, Lobby, Evento em tela cheia, Jogo com HUD limpo, Carta em tela cheia, Rivais com fotos, Injeção, Revelação, Tela Final + Story PNG).
- Conferir que não restou nenhum emoji perdido nem texto excessivo nas telas principais.

### [x] 7. Tutorial Interativo das Mecânicas ("Como Jogar")
- Criar um tutorial visual passo a passo (slides/cards compactos e sem parede de texto, seguindo a regra de **zero emojis** e usando a iconografia SVG real do jogo) acessível tanto na tela inicial (**"Como Jogar"**) quanto durante a partida pelo ícone de ajuda no HUD.
- Cobrir as mecânicas principais em ~5 passos curtos e visuais:
  1. **Objetivo & 10 Turnos Simultâneos:** todos escolhem juntos e revelam ao mesmo tempo; vence quem terminar com mais IBOPE (usando o Controle Remoto como desempate de prioridade).
  2. **Grade de 5 Horários & Classificação Etária:** *Manhã* (≤12) até *Madrugada* (≤18), podendo substituir atrações já no ar.
  3. **Ações do Turno + Trunfo da Emissora:** Colocar Atração no ar (pagando `$`), Contratar de uma pilha de gênero (drenando demanda), Exibir Comerciais (`+$`) e ativar o Trunfo 1x/jogo da emissora.
  4. **Motor da Grade & Injeção de Demanda:** a grade roda de *Manhã* a *Madrugada* gerando Sucesso (`Estrela`) e `$`, e você injeta esse Sucesso de volta nas pilhas de gênero que quer valorizar.
  5. **Pilhas de Demanda, Eventos & Pontuação Final:** o tamanho das pilhas é o multiplicador final de IBOPE — eventos (*Plantão*) e jogadas mudam a demanda ao vivo!
- Opcionalmente oferecer um destaque rápido na primeira partida do jogador (com botão "Pular" e flag em `localStorage` para não incomodar nas próximas partidas).

### [x] 8. Layout Desktop Responsivo, Elementos Maiores e Separação Fluff vs. Mecânica
- **Layout Desktop (`>= 900px`) + Compatibilidade Mobile:** expandir o container no desktop (`max-width: 1280px`) com layout em 2 colunas (Grade de 5 Horários + Mão em destaque à esquerda; Pilhas de Demanda + Painel ao vivo de Rivais com retratos à direita), mantendo o layout mobile vertical sem overflow em 390px.
- **Elementos de jogo maiores nas duas versões:** aumentar o tamanho das cartas, fotos das atrações, selos C.E., logos das emissoras, slots da grade de 5 horários e ícones SVG tanto no mobile quanto no desktop.
- **Separação clara entre Mecânica/Habilidade e Fluff/Lore:** no modal em tela cheia da carta (e nos detalhes da emissora), exibir dois blocos visualmente distintos — um bloco objetivo de **Mecânica** (com ícones e regra exata, sem piadas misturadas) e um bloco separado de **Lore / Curiosidade** (frases icônicas e fluff de TV).

### [x] 9. Redesign Editorial Anti-Slop + Mesa de Tabuleiro 3D Interativa
- **Direção de arte madura e autoral (zero "AI slop"):** abandonar o visual genérico dark-navy/roxo/neon de dashboard SaaS e adotar uma estética tátil de **jogo de tabuleiro moderno + estúdio editorial de TV** (mesa de feltro/madeira grafite quente, bordas em papel/latão fosco `#f4efe6` / `#d4a853`, tipografia editorial condensada + tabular mono, sombras físicas reais de cartas e peças).
- **Vista de Tabuleiro 3D em Perspectiva (`perspective` + `rotateX`):**
  - **Fundo da mesa (em perspectiva):** tabuleiros físicos dos rivais dispostos do outro lado da mesa (mesmo compactos, mostrando logos reais e cartas encaixadas); clicar em qualquer rival foca/amplia o tabuleiro dele em destaque.
  - **Centro da mesa:** as 5 pilhas de gênero renderizadas como **baralhos 3D empilhados** (altura proporcional à demanda `xN`) + marcador de evento na mesa; clicar em uma pilha foca o componente para contratar/drenar.
  - **Frente da mesa:** seu tabuleiro físico de emissora com os 5 slots rebaixados (*Manhã* a *Madrugada*) com horários reais (`06h`, `13h`, `19h`, `21h`, `00h`) e selos oficiais de C.E.
- **Mão em primeiro plano com habilidades em alto destaque:** cartas com acabamento de carta física colecionável, retrato amplo e uma **faixa/medalhão de habilidade proeminente e de alto contraste** na própria carta da mão (ícones grandes + resumo numérico/simbólico legível de imediato).
- **Compatível com Desktop e Mobile** sem overflow horizontal, com inspeção visual das screenshots reais.

---

## Log de Iterações
- **Iteração 1 (Concluída — 6/6 marcos):**
  - Criado sistema autoral de ícones SVG em `static/icons.js` e removidos 100% dos emojis de `app/` e `static/` (verificado via auditoria automatizada).
  - Cartas na mão redesenhadas apenas com foto real, selo C.E. oficial (`L/12/14/16/18.png`), custo, Sucesso, gênero e chips iconográficos de habilidade; lore e texto completo movidos para o modal em tela cheia ao tocar na carta.
  - Implementadas telas de transição em tela cheia (`#phase-splash`) para Evento do Turno, Injeção de Demanda e Revelação Simultânea, além do lembrete iconográfico compacto do evento no topo do HUD (`#hud-event-pill`).
  - Integradas as logos reais das 5 emissoras (`logo01band.png`–`logo05sbt.png`) e retratos dos 5 campeões (`ch_*.jpg`) no Lobby, HUD, Rivais, Revelação e Pódio.
  - Adicionadas fotos reais das atrações na visualização de Rivais (`Grade das Emissoras`), na programação final e no Story PNG 9:16 (`story-canvas`) com pré-carregamento assíncrono de imagens.
  - Validação visual mobile (390×844) encontrou e corrigimos 3 bugs reais: colisão de escopo global em `icons.js`, aspas não escapadas no `onerror` de `cardImgHtml`, sobreposição do botão fechar no modal em tela cheia e overflow horizontal do flexbox (resolvido com `min-width: 0`).
  - `tests/test_turn_flow.py` e checagem visual mobile 390×844 aprovados sem erros.
- **Iteração 2 (Concluída — Marco 7):**
  - Criado tutorial interativo visual de 5 passos ("Como Jogar") usando 100% iconografia SVG e selos oficiais de C.E. (zero emojis), acessível na tela inicial (`#btn-open-tutorial`), no topo do HUD (`#btn-hud-tutorial`) e exibido automaticamente uma única vez na primeira partida (com persistência em `localStorage` e botão "Pular").
  - Validado via auditoria zero-emoji, `tests/test_turn_flow.py` e checagem visual mobile 390×844 (todos os 5 passos + ícone `?` no HUD sem overflow horizontal).
- **Iteração 3 (Concluída — Marco 8):**
  - Implementado layout responsivo para desktop (`>= 900px`, `max-width: 1280px`) com Lobby em 2 colunas, painel principal de jogo em 2 colunas (Grade de 5 horários ampliada + Mão em grid à esquerda; Pilhas de Demanda verticais + painel **Rivais ao Vivo** com retratos à direita) e Tela Final em 2 colunas.
  - Aumentado o tamanho de cartas, fotos das atrações, slots da grade, selos C.E., logos das emissoras e ícones SVG tanto no mobile quanto no desktop.
  - Separados visualmente os blocos de **Mecânica / Habilidade** (caixa azul com regras objetivas e ícones via `cardMechanicLines`) e **Lore / Curiosidade** (caixa âmbar com fluff/bordões via `cardFluffText`).
  - Validado via auditoria zero-emoji, `tests/test_turn_flow.py` e checagem visual dupla em **Desktop (1280×800)** e **Mobile (390×844)** sem erros ou overflow horizontal.
- **Iteração 4 (Concluída — Marco 9):**
  - Direção de arte refeita do zero com estética editorial de **mesa de tabuleiro 3D** (feltro grafite/espresso, acabamentos em latão fosco `#d4a853`, cartas físicas em papel marfim `#f4eee2`, tipografia `Barlow Condensed` + `JetBrains Mono` + `Plus Jakarta Sans`).
  - Implementada a **Mesa 3D em Perspectiva (`perspective` + `rotateX`)** com tabuleiros físicos dos rivais ao fundo, 5 baralhos 3D empilhados no centro (altura visual de pilha) e seu tabuleiro de 5 horários (`06:00` a `00:00`) à frente — todos os componentes clicáveis para ampliação (Spotlight Modal).
  - Cartas na mão redesenhadas com **faixas de habilidade de alto contraste** (`-1 LÍDER`, `+ XAROPINHO`, `PIÃO >3 → +2`, `+2$ PATROCÍNIO`, etc.) bem visíveis imediatamente.
  - Inspeção visual da screenshot real em Desktop (1280×800) e Mobile (390×844) confirmou o tabuleiro 3D inteiro + toda a mão acima da dobra no desktop e `0` clipping/overflow no mobile (`0` emojis, `0` erros de console).
