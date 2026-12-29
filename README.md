# Classificação Etária Pocket

Jogo de tabuleiro digital (mobile-first e responsivo para desktop) inspirado em **Classificação Etária**, *Wingspan* e *7 Wonders*, construído em **Python (FastAPI + WebSockets)** com cartas e artes originais de [bsguedes/classificacao-etaria](https://github.com/bsguedes/classificacao-etaria).

## Destaques (v2)
- **10 Rodadas Simultâneas (2 a 6 jogadores + Bots):** Todos contratam e programam em segredo e revelam juntos, com prioridade rotativa pelo **Controle Remoto**.
- **Início só com Comerciais:** Os 5 horários (`Manhã`, `Tarde`, `Noite`, `Horário Nobre` e `Madrugada`, com Classificação Etária `L / 12 / 14 / 16 / 18`) começam ocupados por **Intervalos Comerciais** (renda baixa, audiência quase zero).
- **Pilhas Físicas de Demanda (100 cartas reais, 0..12 por pilha):** Toda rodada você contrata 1 talento grátis de qualquer pilha (mão sem limite). Cartas substituídas voltam embaralhadas para sua pilha; se uma pilha secar, entram **Estagiários / Influencers**.
- **Alugar Horário (Produções Independentes com Contrato):** 8 propostas temáticas (*Show da Fé*, *Feirão de Tapetes Persas*, *Ligue Já! Quiz 0900*, *Polishop*, *Tekpix*, *Ômega 3 Top Therm*, *Tele Sena*, *Disque-Tarô*) com contratos de 2–3 rodadas que travam o horário em troca de caixa.
- **Share de até 100 pontos de IBOPE por Rodada:** Tetos por horário (`15 + 20 + 20 + 30 + 15 = 100`), começando com maioria das TVs desligadas e evoluindo para disputa direta de share nos turnos finais — sem bônus final separado.
- **7 Emissoras Assimétricas (Passiva + Trunfo 1x/jogo):** Globo (Faustão), SBT (Silvio Santos), Record (Xuxa), Band (Ana Paula Padrão), MTV (João Gordo), **TV Cultura** (Castelo Rá-Tim-Bum) e **RedeTV!** (João Kléber).
- **20 Eventos de TV:** *Plantão da Globo*, *Final da Copa*, *Troféu Imprensa*, *Teleton*, *Criança Esperança*, *Horário Eleitoral Gratuito*, *Debate Presidencial*, *Final da Libertadores*, *Apuração das Escolas de Samba*, *Final do BBB*, *Greve dos Roteiristas*, *Especial de Fim de Ano* e mais.
- **Tabuleiro 3D em Perspectiva + Story 9:16:** Interface editorial de mesa sem emojis (iconografia vetorial própria), log completo da partida, tutorial interativo, áudio sintetizado (Pião do Baú, Plantão, Dado) e geração de imagem PNG da programação final.

## Rodar Localmente
```powershell
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000
```
Depois abra `http://localhost:8000` no PC — ou `http://<SEU-IP-LOCAL>:8000` no celular dos amigos na mesma rede Wi-Fi.

## Testes Automatizados
```powershell
.\.venv\Scripts\python.exe tests\test_turn_flow.py
```

## Rodar com Docker (Raspberry Pi / Servidor)
```bash
docker build -t ce-pocket .
docker run -p 8000:8000 ce-pocket
```
