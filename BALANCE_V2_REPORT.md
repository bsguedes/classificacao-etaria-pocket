# Relatório de Balanceamento Evolutivo — Classificação Etária Pocket (v2)

> **Resumo Executivo:** Em **8 ciclos de balanceamento** (**44.600 partidas** simuladas com bots evoluídos por algoritmo genético em mesas de 2, 3 e 4 jogadores, incluindo validação final de **10.000 partidas**), o desequilíbrio entre as **7 emissoras** caiu de **`24,53 pp`** para **`4,36 pp`** (**-82,2%**), o spread das **23 famílias de habilidades** caiu de **`31,02 pp`** para **`7,44 pp`** (**-76,0%**), e todas as **100 atrações** e **8 Produções Independentes** ficaram competitivas — preservando todas as assimetrias e usando apenas **números inteiros**.

---

## 1. Evolução por Iteração (Baseline → Final)

| Iteração | Partidas | Spread Emissoras (pp) | Melhor Emissora | Pior Emissora | Spread Habilidades (pp) | Curva IBOPE (R1 → R10) |
|---|---:|---:|---|---|---:|---|
| **0 (Baseline)** | 2.100 | `24,53 pp` | MTV (`+8,83`) | RedeTV! (`-15,70`) | `31,02 pp` | `23,9 → 95,5` |
| **1** | 3.000 | `17,55 pp` | Band (`+7,80`) | MTV (`-9,75`) | `19,43 pp` | `25,2 → 96,4` |
| **2** | 3.000 | `33,96 pp` | SBT (`+19,01`) | Record (`-14,95`) | `16,49 pp` | `25,5 → 97,2` |
| **3** | 3.500 | `22,09 pp` | SBT (`+14,24`) | Record (`-7,85`) | `10,56 pp` | `25,9 → 97,9` |
| **4** | 4.000 | `12,71 pp` | Record (`+4,77`) | SBT (`-7,94`) | `9,77 pp` | `26,0 → 97,7` |
| **5** | 5.000 | `19,66 pp` | SBT (`+13,16`) | TV Cultura (`-6,50`) | `8,13 pp` | `25,8 → 98,1` |
| **6** | 6.000 | `7,93 pp` | Record (`+5,16`) | MTV (`-2,77`) | `8,50 pp` | `26,0 → 98,0` |
| **7** | 8.000 | `9,60 pp` | MTV (`+4,79`) | Record (`-4,81`) | `7,41 pp` | `25,8 → 97,8` |
| **8 (Final)** | **10.000** | **`4,36 pp`** | **Globo (`+2,07`)** | **Band (`-2,29`)** | **`7,44 pp`** | **`26,0 → 98,0`** |

---

## 2. Resultado Final das 7 Emissoras (10.000 Partidas)

> *Índice de Paridade `100,0` = taxa de vitória perfeitamente igual ao esperado pelo tamanho das mesas (2P/3P/4P).*

| Emissora | Caixa Inicial | Win Rate | Delta vs. Esperado | Índice de Paridade | IBOPE Médio | Caixa Final Médio | Identidade Assimétrica Final |
|---|---:|---:|---:|---:|---:|---:|---|
| **Globo** | `6` | `33,4%` | `+2,07 pp` | `106,6` | `245,5` | `3,18` | Maior orçamento inicial (`6`), Horário Nobre `+7`, Trunfo `+3` pilha e `+6` no gênero. |
| **SBT** | `5` | `32,9%` | `+1,63 pp` | `105,2` | `242,7` | `5,61` | `+1` no 1º comercial, Auditório `+1`, sorte ampliada em Pião/Dado, Trunfo `+6` caixa e `+8` Audit./Humor. |
| **TV Cultura** | `4` | `32,0%` | `+0,78 pp` | `102,5` | `241,4` | `4,45` | Orçamento público (`4`), imune à fadiga ao Manter Grade, `L`/Jornalismo `+3` Manhã/Tarde, Trunfo `+2/+2` pilhas e `+12`. |
| **MTV** | `5` | `31,4%` | `+0,21 pp` | `100,7` | `239,0` | `2,91` | Especialista adulta (`16/18 +7`, `14 +3`), Trunfo sabota `-4` cartas e `+8` em `16/18`. |
| **Record** | `5` | `30,2%` | `-1,05 pp` | `96,7` | `241,7` | `4,43` | Desconto `-1` em Drama/Humor, `C.E. L +3`, Trunfo C.E. Livre + `+2` caixa + `+14` na carta baixada. |
| **RedeTV!** | `5` | `30,0%` | `-1,34 pp` | `95,7` | `240,3` | `6,43` | Especialista em Alugar Horário (`+2` assinatura, `-1` rodada de contrato, **`+12` audiência** nas Produções Independentes!), Trunfo rouba `12` + `+3` caixa. |
| **Band** | `5` | `28,9%` | `-2,29 pp` | `92,7` | `239,2` | `7,38` | Rainha da Madrugada (`+1` caixa e `+4` audiência, subindo para `+7` nos turnos 7–10), Trunfo dobra a Madrugada + `+3` caixa. |

---

## 3. Habilidades das Cartas (Todas as 23 Famílias)

Na **Iteração 8 (10.000 partidas)**, todas as **23 famílias de habilidades** ficaram dentro de **`[-2,92 pp, +4,52 pp]`**:

| Posição | Habilidade | Jogadas (10k) | Delta vs. Esperado | Ajuste Aplicado |
|---|---|---:|---:|---|
| Top 1 | `steal_share` | 14.464 | `+4,52 pp` | Reduzido de roubar `6`/rival para `+2` base e roubar `2`/rival. |
| Top 2 | `night_bonus` | 16.711 | `+3,74 pp` | Mantido em `+8` em Noite/Nobre/Madrugada. |
| Top 3 | `all_draw` | 2.355 | `+3,29 pp` | Adicionado `+3` caixa na entrada e `+4` audiência/rd. |
| Top 4 | `dado` | 2.415 | `+2,31 pp` | Passou a rolar toda rodada (`+8` / `+10` no Nobre). |
| Top 5 | `piao` | 3.010 | `+1,16 pp` | Passou a girar toda rodada (`+11` / `+13` no Nobre; `+3` no erro). |
| Top 6 | `evergreen` | 10.370 | `+1,12 pp` | Reduzido de `+4/rd` (máx `+16`) para `+2/rd` (máx `+8`), mantendo imunidade à fadiga. |
| Bottom 6 | `copy_prev` | 1.118 | `-1,53 pp` | Subiu de `+6` para `+9` (saiu de `-11,43 pp`!). |
| Bottom 5 | `dado_discard` | 4.390 | `-1,90 pp` | 5–6 gera `+14` + descarte rival (`+3` no erro). |
| Bottom 4 | `bonus_genre_count` | 15.547 | `-2,65 pp` | Subiu de `+4` para `+7` por outra atração do mesmo gênero. |
| Bottom 3 | `draw` | 12.132 | `-2,72 pp` | Ganhou `+4` audiência recorrente/rd. |
| Bottom 2 | `piao_discard` | 8.458 | `-2,84 pp` | 5–6 gera `+12` + descarte de rivais (`+2` no erro). |
| Bottom 1 | `boost_genre` | 9.302 | `-2,92 pp` | Ganhou `+5` audiência/rd enquanto a pilha tiver `7+` cartas. |

---

## 4. Atrações (Top 8 & Bottom 8 de 100 Cartas)

- **Top 8 Cartas:** Fernanda Montenegro (`C9/B8/14`, `+9,94 pp`), Evaristo Costa (`C8/B7/L`, `+9,36 pp`), Wagner Moura (`C6/B6/16`, `+8,57 pp`), Galvão Bueno (`C6/B6/L`, `+8,09 pp`), Hermes & Renato (`C7/B7/16`, `+7,95 pp`), Rodrigo Hilbert (`C8/B7/L`, `+7,70 pp`), Gugu Liberato (`C6/B6/14`, `+7,45 pp`), Cid Moreira (`C6/B6/L`, `+6,95 pp`).
- **Ajustes de custo aplicados:** cartas de base `2–3` reduzidas para custo **`2`**; Castelo Rá-Tim-Bum (`7`), Cléber Machado (`7`), Eliana (`6`), Rodrigo Faro (`6`), Rodrigo Hilbert (`8`), Glória Maria (`8`), Evaristo Costa (`8`), Fernanda Montenegro (`9`); Silas Malafaia e Bóris Casoy elevados para base `3` (custo `2`).

---

## 5. Produções Independentes ("Alugar Horário")

| Produção Independente | Contrato | Escolhas (10k) | Delta vs. Esperado | Ajuste Aplicado |
|---|---:|---:|---:|---|
| **Tekpix — A Mais Vendida** | 2 rd | 3.858 | `+5,31 pp` | Mantido (`+3` assinatura, `-2` próxima carta). |
| **Ligue Já! Quiz 0900** | 2 rd | 820 | `+4,63 pp` | Mantido (`+2` assinatura, `+1`/rival no horário). |
| **Polishop — Grill Elétrico** | 2 rd | 4.018 | `+4,28 pp` | Assinatura ajustada `2 → 3` + 1 carta grátis. |
| **Feirão de Tapetes Persas** | 2 rd | 7.427 | `+1,36 pp` | Mantido (`+4` assinatura, `+1`/rd). |
| **Show da Fé** | 3 rd | 3.807 | `+0,01 pp` | Mantido (`+2`/rd, `+3` Noite/Nobre/Madrugada). |
| **Disque-Tarô da Madrugada** | 2 rd | 911 | `-0,35 pp` | Audiência cult na Madrugada ajustada `10 → 18`. |
| **Carnê do Baú / Tele Sena** | 2 rd | 867 | `-0,67 pp` | Bônus do Pião ajustado `+2/+4 → +1/+3`. |
| **Ômega 3 da Top Therm** | 3 rd | 7.501 | `-0,92 pp` | Assinatura ajustada `1 → 2` + `+2`/rd + repõe pilha. |

---

## 6. Ritmo da Partida & Curva de IBOPE (10.000 Partidas)

- **IBOPE Distribuído (R1 → R10):** `26,0 · 43,6 · 60,9 · 75,8 · 87,6 · 91,1 · 93,4 · 95,7 · 97,1 · 98,0`
- **Ações:** `65,5%` Colocar Atração · `9,1%` Alugar Horário (~`2,92` aluguéis/partida) · `25,4%` Manter Grade.
- **Executar novamente:** `.\.venv\Scripts\python.exe scripts\v2_balance_lab.py 10000`
