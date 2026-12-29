# Log Evolutivo de Balanceamento — Classificação Etária Pocket

Registro das 6 rodadas (Baseline + 5 iterações, **204.000 partidas simuladas** via `scripts/evolve_bots.py`):

| Iteração | Spread Emissoras | Demanda % | Play / Draft / Comerc. | Estilos (2g / 3g / 4g+) | Gêneros (Min–Max) |
|---|---:|---:|---|---|---|
| **0 (Baseline)** | 13,00 pp (Band 38,1% vs MTV 25,1%) | 92,9% | 57 / 37 / 6% | Exploit 5× Mono | 37,4 – 90,6 |
| **1 (Cap 20 + 60 habs)** | 45,57 pp (Band 60,1% vs Globo 14,5%) | 39,5% | 55 / 0,6 / 44% | 0 / 17 / 83% | 19,8 – 19,9 (saturado) |
| **2 (Decaimento + Cap 24)** | 23,82 pp (Band 40,5% vs MTV 16,7%) | 44,9% | 61 / 27 / 12% | 41 / 44 / 11% | 15,1 – 16,3 |
| **3 (Calibração Emissoras)** | 25,14 pp (SBT 42,1% vs Band 17,0%) | 40,9% | 52 / 19 / 29% | 18 / 49 / 33% | 15,2 – 16,2 |
| **4 (Ponto Médio + Cards)** | 11,75 pp (Record 34,4% vs MTV 22,6%) | 42,5% | 58 / 19 / 24% | 15 / 50 / 35% | 16,3 – 17,0 |
| **5 (Final 60 cartas)** | **3,30 pp** (Band 30,5% vs MTV 27,2%) | **42,2%** | **52,6 / 20,6 / 26,9%** | **12 / 47 / 41%** | **15,7 – 17,0** |
| **6 (100 cartas, pilhas físicas 0–12)** | **6,24 pp** (SBT 31,5% vs Record 25,3% — apenas 2,2 pts de média!) | **41,4%** | **54,4 / 24,7 / 20,9%** | **0 / 6 / 94%** | **7,5 – 10,8 / 12** |

### Estado Final das 5 Emissoras (5.000 partidas entre Campeões Evoluídos)
- **Band (Ana Paula Padrão):** `30,54% WR` (Avg `235,6`)
- **SBT (Silvio Santos):** `28,80% WR` (Avg `234,1`)
- **Globo (Faustão):** `28,32% WR` (Avg `234,9`)
- **Record (Xuxa):** `27,39% WR` (Avg `234,0`)
- **MTV (João Gordo):** `27,24% WR` (Avg `232,7`)

Para re-rodar o experimento após novas alterações:
```powershell
.\.venv\Scripts\python.exe scripts\evolve_bots.py --pop 36 --gens 30 --mpg 900 --eval 5000
```
