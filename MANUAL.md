# Classificação Etária Pocket — Manual Completo (v2)

Manual oficial e sempre sincronizado com o código do jogo (**2 a 6 emissoras**, **10 rodadas simultâneas**, **100 cartas reais**, **10 emissoras**, **8 Produções Independentes** e **23 Eventos de TV**).

---

## 1. Objetivo e Preparação
- **Objetivo:** Acumular o maior total de **pontos de IBOPE** ao longo de **10 rodadas**. Não há bônus separado de fim de jogo — cada rodada apura a audiência real dos 5 horários e soma ao placar.
- **Grade Inicial:** Todas as emissoras começam com os **5 horários ocupados por Intervalos Comerciais** básicos (cada comercial gera `+1` dinheiro por rodada e audiência mínima).
- **Mão Inicial:** Cada jogador começa com **3 cartas** compradas aleatoriamente dos baralhos de demanda. **A mão não tem limite de cartas.**
- **Caixa Inicial:** Varia de **4 a 6 dinheiro** conforme a emissora escolhida (para balanceamento assimétrico).
- **Baralhos Físicos de Demanda:** As **100 cartas reais** dividem-se em 5 gêneros (20 por gênero). Cada baralho começa com **10 cartas** visíveis (máximo **12**) e **10 cartas na reserva** fora da mesa.
- **Controle Remoto (Prioridade):** Gira em sentido horário a cada rodada e define a ordem determinística de desempate em compras, eventos e habilidades.

---

## 2. Estrutura de Cada Rodada (Turnos Simultâneos)
1. **Evento da Rodada:** Revela 1 evento do baralho de **23 Eventos** (sem repetir na mesma partida). Aplica alterações imediatas nos baralhos, caixa ou descartes de mão. Exige toque/clique para continuar.
2. **Fase 1 — Contratação Grátis:** Todos escolhem simultaneamente **1 dos 5 Baralhos de Demanda** para contratar 1 talento grátis para a mão. Comprar de um baralho reduz a demanda daquele gênero em `-1`. Se o baralho estiver vazio (ou acabar durante o desempate pelo Controle Remoto), o jogador recebe um **Estagiário / Influencer** daquele gênero sem mexer no baralho.
   - **Devolver Carta da Mão ao Baralho (Descarte Estratégico):** Durante a Fase 1 ou Fase 2 (antes de confirmar sua jogada), você pode devolver qualquer carta real da sua mão de volta para o baralho do gênero dela (o baralho é embaralhado e ganha `+1` demanda, até o limite de 12). Porém, **se você contratar do mesmo baralho para o qual devolveu uma carta**, receberá um **Estagiário / Influencer** e a demanda desse baralho **não será reduzida**.
3. **Fase 2 — Programação (1 Ação + Trunfo opcional 1x/jogo):**
   - **Colocar Atração no Ar:** Pague o custo em dinheiro e encaixe 1 carta da mão em um horário compatível com a Classificação Etária e sem contrato ativo (salvo cartas de *Quebra de Contrato*). Se já havia uma atração real naquele horário, **ela volta embaralhada para seu baralho de demanda** (até o máximo de 12; excesso vai à reserva).
   - **Alugar Horário (Produção Independente):** Escolha 1 de **2 propostas sorteadas** na rodada e encaixe em um horário sem contrato ativo. Paga dinheiro na assinatura (horários mais nobres pagam mais!) e renda/efeito por turno, mas **trava o horário em contrato por 2 ou 3 rodadas**.
   - **Manter Grade:** Roda a programação atual sem baixar carta nem alugar horário, sofrendo **fadiga de reprise (-4 de audiência por atração nesta rodada)** — imune para a **TV Cultura**, cartas **Clássico Imortal** e evento *Vale a Pena Ver de Novo*.
4. **Fase 3 — Rodar Programação & Apuração do IBOPE (Teto de 100):**
   - Comerciais, Produções Independentes e atrações geram caixa e disparam habilidades recorrentes (incluindo *Pião*, *Dado*, *Combos*, *Guerra de Audiência* e manipulação de baralhos).
   - A audiência é apurada **horário por horário**, respeitando o teto de cada faixa (total padrão **100 pontos** por rodada). No início do jogo, com muitos comerciais, a maioria das TVs fica desligada; nas rodadas finais, as grades completas disputam o bolo próximo de 100 em *share* proporcional.
   - Contratos ativos perdem `-1` rodada restante. O resumo da rodada mostra o share, o placar acumulado e a disputa em cada um dos 5 horários.

---

## 3. Os 5 Horários, Classificação Etária e Popularidade das Faixas
Na interface padrão do jogo, os tetos numéricos de cada faixa ficam ocultos e aparecem como **níveis de popularidade** (*Muito Baixa*, *Baixa*, *Normal*, *Muito Popular*, *Audiência Recorde*). No **Modo Desenvolvedor / Raio-X** (`?dev=1`, 5 toques rápidos no número da rodada ou `Shift+D`), os tetos, multiplicadores e fórmulas completas de IBOPE são exibidos ao vivo.

| Horário | Faixa | C.E. Máxima | Popularidade Padrão | Teto Interno | Bônus ao Alugar Horário |
|---|---|---:|---|---:|---:|
| **Manhã** | `06:00` | `L` | Baixa | **15** | `+0` caixa |
| **Tarde** | `13:00` | `12` | Normal | **20** | `+1` caixa |
| **Noite** | `19:00` | `14` | Normal | **20** | `+1` caixa |
| **Horário Nobre** | `21:00` | `16` | Muito Popular | **30** | `+2` caixa |
| **Madrugada** | `00:00` | `18` | Baixa | **15** | `+0` caixa |
| **Total por Rodada** | — | — | — | **100** | — |

### Categorias de Demanda dos Baralhos de Audiência
Na interface, a demanda de cada gênero aparece em 5 categorias (**Muito Baixa** a **Popular**). Internamente, cada atração multiplica sua **Audiência Base (`2` a `8`)** pelo fator correspondente:

| Cartas no Baralho | Categoria na Interface | Multiplicador Interno |
|---:|---|---:|
| `0 – 2` cartas | **Muito Baixa** | `×1` |
| `3 – 5` cartas | **Baixa** | `×2` |
| `6 – 8` cartas | **Normal** | `×3` |
| `9 – 11` cartas | **Alta** | `×4` |
| `12` cartas (lotada) | **Popular** | `×5` |

---

## 4. As 10 Emissoras
| Emissora | Campeão | Caixa Inicial | Passiva | Trunfo (1x por partida) |
|---|---|---:|---|---|
| **Globo** | Faustão | `6` | **Padrão Globo:** Sua atração no Horário Nobre ganha +7 de audiência toda rodada. | **Plantão Urgente:** 1x/jogo: Repõe +3 cartas em um baralho de gênero e dá +6 de audiência às suas atrações desse gênero nesta rodada. |
| **SBT** | Silvio Santos | `5` | **Quem Quer Dinheiro?:** 1º comercial rende +1 dinheiro extra; atrações de Auditório ganham +1 de audiência; sorte ampliada em Pião e Dado. | **Aviãozinho:** 1x/jogo: Ganhe +6 dinheiro imediatamente e +8 de audiência em Auditório/Humor nesta rodada. |
| **Record** | Xuxa | `5` | **Só Para Baixinhos:** Dramaturgia e Humor custam -1 dinheiro; atrações C.E. Livre ganham +3 de audiência. | **Nave da Xuxa:** 1x/jogo: Ignora a Classificação Etária nesta rodada, ganha +2 dinheiro e a atração baixada ganha +14 de audiência. |
| **Band** | Ana Paula Padrão | `5` | **Faltam 10 Segundos!:** Atração na Madrugada gera +1 dinheiro e +4 de audiência toda rodada (+7 nos turnos 7–10). | **Cine Band Privê:** 1x/jogo: Dobra a audiência da sua Madrugada nesta rodada e rende +3 dinheiro. |
| **MTV** | João Gordo | `5` | **Quebrou Minha Mesa!:** Atrações C.E. 16 ou 18 ganham +7 de audiência toda rodada (C.E. 14 ganha +3). | **Sabotagem:** 1x/jogo: Retira -4 cartas do baralho de gênero escolhido e dá +8 de audiência para suas atrações 16/18 na rodada. |
| **TV Cultura** | Castelo Rá-Tim-Bum | `4` | **Acervo Clássico:** Imune à fadiga ao Manter Grade; atrações C.E. Livre ou Jornalismo ganham +3 de audiência na Manhã e Tarde. | **Roda Viva Especial:** 1x/jogo: Repõe +2 cartas em dois baralhos de demanda e dá +12 de audiência à sua melhor atração de Manhã ou Tarde. |
| **RedeTV!** | João Kléber | `5` | **Para, Para, Para!:** Ao Alugar Horário, ganha +2 dinheiro extra, contrato dura -1 rodada e Produções Independentes geram +12 de audiência! | **Teste de Fidelidade:** 1x/jogo: Rouba 12 de audiência de cada rival no horário da sua maior C.E. e ganha +3 dinheiro. |
| **TV Manchete** | Cavaleiros do Zodíaco | `5` | **Anos Dourados:** Dramaturgia e Humor na Tarde ou Noite ganham +4 de audiência toda rodada; ao baixar Dramaturgia, repõe +1 carta no baralho. | **Meteoro de Pégaso:** 1x/jogo: Dá +14 de audiência à sua melhor atração de Dramaturgia ou Humor e repõe +2 cartas em Dramaturgia e Humor. |
| **Rede Vida** | O Canal da Família | `5` | **Canal da Família:** Blindagem permanente contra roubos e descartes; atrações C.E. Livre ganham +4 de audiência toda rodada. | **Missa Especial:** 1x/jogo: Todas as suas atrações C.E. Livre ganham +8 de audiência nesta rodada e você recebe +3 dinheiro. |
| **TV Brasil** | Sem Censura | `5` | **Rede Pública Nacional:** Atrações de Jornalismo ou Esportes ganham +4 de audiência toda rodada; em rodadas com Evento ativo, ganha +1 dinheiro de fomento. | **Cadeia Nacional:** 1x/jogo: Ganha +6 de audiência em todas as suas atrações no ar nesta rodada e repõe +2 cartas no menor baralho. |

---

## 5. Produções Independentes — Alugar Horário (8 Propostas)
| Programa | Contrato | Assinatura | Por Turno | Efeito |
|---|---:|---:|---:|---|
| **Show da Fé** | 3 rd | `+1` (+horário) | `+2` | Contrato de 3 rodadas. Rende +2 dinheiro por turno (+3 na Noite, Horário Nobre ou Madrugada). |
| **Feirão de Tapetes Persas** | 2 rd | `+4` (+horário) | `+1` | Contrato de 2 rodadas. Paga +4 dinheiro na assinatura (+ bônus do horário) e +1 dinheiro por turno. |
| **Ligue Já! Quiz 0900** | 2 rd | `+2` (+horário) | `+1` | Contrato de 2 rodadas. Paga +2 na assinatura (+ bônus do horário) e fatura +1 dinheiro extra por rival passando atração neste horário. |
| **Polishop — Grill Elétrico** | 2 rd | `+3` (+horário) | `+1` | Contrato de 2 rodadas. Paga +3 na assinatura (+ bônus do horário), +1/turno e compra 1 carta grátis do maior baralho. |
| **Tekpix — A Mais Vendida** | 2 rd | `+3` (+horário) | `+1` | Contrato de 2 rodadas. Paga +3 na assinatura (+ bônus do horário) e sua próxima atração custa -2 dinheiro. |
| **Ômega 3 da Top Therm** | 3 rd | `+2` (+horário) | `+2` | Contrato de 3 rodadas. Paga +2 na assinatura (+ bônus do horário), +2/turno e repõe +1 carta no menor baralho toda rodada. |
| **Carnê do Baú / Tele Sena** | 2 rd | `+2` (+horário) | `+1` | Contrato de 2 rodadas. Paga +2 na assinatura (+ bônus do horário) e gira o Pião do Baú (+1 ou +3 dinheiro extra!). |
| **Disque-Tarô da Madrugada** | 2 rd | `+2` (+horário) | `+1` | Contrato de 2 rodadas. Paga +2 na assinatura (+ bônus do horário), +1/turno e gera audiência cult na Madrugada. |

---

## 6. Estagiários / Influencers (Baralho Vazio)
Entregues automaticamente quando o baralho escolhido na Fase 1 está vazio (sem alterar baralhos; saem de jogo ao serem substituídos). Todos têm **C.E. `L`**, **Custo `1`** e **Audiência Base `1`**.

| Gênero | Carta | Lore |
|---|---|---|
| Jornalismo | **Estagiário de Redação** | *Cobra só um vale-transporte e café requentado da redação.* |
| Esportes | **Influencer Fitness** | *Faz publipost de whey ao vivo entre um lance e outro.* |
| Dramaturgia | **Figurante de Novela** | *Passa no fundo da padaria cenográfica tomando café de mentira.* |
| Auditório | **Coach de Plateia** | *Manda o auditório levantar a mão e gritar o próprio nome.* |
| Humor & Infantil | **TikToker de Dancinha** | *Grava challenge de 15 segundos no corredor do estúdio.* |

---

## 7. Baralho de Eventos de TV (23 Eventos — 10 por partida)
| Evento | Rodada Mín. | Efeito |
|---|---:|---|
| **PLANTÃO DA GLOBO** | 1 | Notícia urgente interrompe a programação! +3 cartas no baralho de Jornalismo. |
| **FINAL DA COPA DO MUNDO** | 1 | O Brasil parou! +3 cartas em Esportes e atrações de Esportes custam -1 dinheiro. |
| **CAPÍTULO FINAL DA NOVELA** | 1 | Quem matou Odete Roitman? +3 cartas em Dramaturgia e +6 de audiência para cada atração de Dramaturgia. |
| **DOMINGO NO PARQUE** | 1 | Auditório lotado! +3 cartas em Auditório e todas as emissoras ganham +1 dinheiro. |
| **FÉRIAS ESCOLARES** | 1 | Criançada em casa! +3 cartas em Humor & Infantil e a faixa da Manhã fica mais popular. |
| **VIRADA CULTURAL NA TV** | 1 | Restrições de Classificação Etária suspensas nesta rodada! |
| **APAGÃO NACIONAL** | 1 | Queda de energia derruba a popularidade de todas as faixas horárias, mas Comerciais pagam +1 extra. |
| **TRETA AO VIVO NO ESTÚDIO** | 1 | Barraco ao vivo! Atrações C.E. 16 e 18 ganham +6 de audiência e +1 carta em Auditório e Jornalismo. |
| **SHOW DE PATROCÍNIO** | 1 | Anunciantes em peso! Todas as atrações custam -1 dinheiro (mín. 0) nesta rodada. |
| **VALE A PENA VER DE NOVO** | 1 | Nostalgia total: +1 carta em todos os 5 baralhos de demanda e sem fadiga ao Manter Grade! |
| **TROFÉU IMPRENSA** | 4 | Noite de gala! Quem liderar cada horário nesta rodada ganha +2 IBOPE bônus de prestígio! |
| **TELETON AO VIVO** | 1 | Maratona solidária! +2 em Auditório e Humor; quem tiver atração C.E. Livre ganha +2 dinheiro e +4 de audiência nela. |
| **CRIANÇA ESPERANÇA** | 1 | Show de estrelas! A faixa do Horário Nobre fica com audiência recorde nesta rodada e todos ganham +1 dinheiro. |
| **HORÁRIO ELEITORAL GRATUITO** | 1 | Metade do Brasil desliga a TV: as faixas da Noite e do Horário Nobre ficam com baixa popularidade, mas comerciais rendem +1 extra. |
| **DEBATE PRESIDENCIAL** | 1 | Clima quente no estúdio! +3 cartas em Jornalismo e Jornalismo dobra a audiência no Horário Nobre! |
| **FINAL DA LIBERTADORES** | 1 | Decisão sul-americana! +3 em Esportes e a faixa da Noite fica muito popular. |
| **APURAÇÃO DAS ESCOLAS DE SAMBA** | 1 | Dez! Nota dez! O Brasil inteiro gruda na tela: a faixa da Tarde fica muito popular nesta rodada! |
| **GRANDE FINAL DO BBB** | 1 | Votação recorde! +2 em Dramaturgia e Auditório; a faixa da Madrugada fica mais popular. |
| **GREVE DOS ROTEIRISTAS** | 1 | Crise nos estúdios! Dramaturgia perde -2 cartas do baralho, mas Horários Alugados pagam +2 dinheiro extra! |
| **ESPECIAL DE FIM DE ANO** | 5 | Roberto Carlos na tela! +1 carta em todos os baralhos e todos os Combos valem o dobro nesta rodada! |
| **CORTE DE ORÇAMENTO NA TV** | 2 | Passaralho nas redações! Emissoras com mais de 2 cartas na mão descartam 1 carta aleatória (volta ao baralho) e todos ganham +2 dinheiro. |
| **ASSÉDIO DA CONCORRÊNCIA** | 3 | Briga pelos passes! Todas as emissoras (exceto a última colocada) descartam 1 carta aleatória da mão; a última colocada ganha +2 dinheiro. |
| **VAZOU NOS BASTIDORES!** | 3 | Escândalo na imprensa! Emissoras sem blindagem com 4 ou mais cartas na mão descartam 1 carta aleatória (volta ao baralho); +2 em Jornalismo. |

---

## 8. Glossário de Habilidades das Cartas
| Código | Nome | Efeito Mecânico |
|---|---|---|
| `evergreen` | **Clássico Imortal** | Ganha +2 de audiência a cada rodada consecutiva no ar (até +8) e é imune à fadiga ao Manter Grade. |
| `steal_share` | **Guerra de Audiência** | Ganha +2 e rouba 2 de audiência de cada rival desprotegido competindo no mesmo horário. |
| `lead_in` | **Espera de Audiência** | Ganha +5 de audiência se o horário anterior tiver uma atração (ou +8 se o horário anterior render 20+ de audiência). |
| `break_contract` | **Quebra de Contrato** | Ganha +6 toda rodada; pode entrar por cima de um Horário Alugado ainda sob contrato, encerrando o contrato e ganhando +12 de audiência na rodada. |
| `merchan` | **Merchan ao Vivo** | Gera +1 dinheiro por rodada ao rodar a grade (+2 dinheiro se o baralho de demanda do seu gênero tiver 8+ cartas). |
| `sabotage_rival_genre` | **Derrubar Concorrente** | Ao rodar a grade, ganha +6 de audiência e remove 1 carta do baralho do gênero mais usado pelos rivais neste mesmo horário. |
| `piao_discard` | **Pião do Baú (Descarte)** | Toda rodada ao rodar a grade, gira o Pião (1–6): 5 ou 6 (4–6 no SBT) gera +12 de audiência e faz cada rival desprotegido descartar 1 carta aleatória da mão (1–4 gera +2). |
| `dado_discard` | **Dado pra Você (Descarte)** | Toda rodada ao rodar a grade, rola o Dado (1–6): 5 ou 6 (4–6 no SBT) gera +14 de audiência e faz o rival desprotegido com mais cartas descartar 1 carta aleatória da mão (1–4 gera +3). |
| `combo` | **Combo Clássico** | Gera +3 sozinho — e se o parceiro listado estiver no ar em qualquer emissora da mesa, gera +14 de audiência toda rodada (+24 no Especial de Fim de Ano). |
| `piao` | **Pião do Baú** | Toda rodada ao rodar a grade, gira o Pião (1–6): >3 (bônus +1 no SBT) gera +11 de audiência (+13 no Horário Nobre); caso contrário gera +3. |
| `dado` | **Dado pra Você** | Toda rodada ao rodar a grade, rola o Dado: ao acertar (66%, ou 75% no SBT), gera +8 de audiência (+10 no Horário Nobre). |
| `cash` | **Patrocínio** | Gera +1 dinheiro e +3 de audiência por rodada (cartas de audiência base ≤ 3 também geram +2 dinheiro ao entrar no ar). |
| `steal_cash` | **Roubo de Patrocínio** | Ao entrar no ar, rouba até 2 dinheiro do rival desprotegido com mais caixa; gera +6 de audiência toda rodada. |
| `shield` | **Blindagem** | Enquanto estiver no ar, protege seu dinheiro, sua mão e sua audiência contra roubos e descartes, e gera +4 de audiência/rodada. |
| `boost_genre` | **Impulsionar Gênero** | Ao entrar no ar, repõe +2/+3 cartas da reserva no baralho do gênero; ao rodar, repõe +1 se baralho < 8 e gera +5 de audiência se baralho ≥ 7. |
| `drain_top` | **Secar Maior Baralho** | Ao entrar no ar, devolve 3 cartas do maior baralho de demanda para a reserva. |
| `polemico` | **Polêmico** | Ao entrar no ar, devolve 2 cartas do maior baralho para a reserva; gera +6 de audiência por rodada. |
| `draw` | **Contratação Extra** | Ao entrar no ar, compra cartas extras para sua mão; gera +4 de audiência toda rodada. |
| `all_draw` | **Convidar a Mesa** | Ao entrar no ar, todos os jogadores compram 1 carta e você ganha +3 dinheiro; gera +4 de audiência toda rodada. |
| `bonus_genre_count` | **Grade Temática** | Ao rodar a grade, ganha +7 de audiência por cada outra atração do mesmo gênero no seu tabuleiro. |
| `copy_prev` | **Dobradinha** | Ao rodar a grade, ganha +9 de audiência se o horário imediatamente anterior tiver uma atração. |
| `night_bonus` | **Rei da Noite** | Em Noite, Horário Nobre ou Madrugada, ganha +8 de audiência toda rodada. |
| `morning_bonus` | **Rei do Dia** | Em Manhã ou Tarde, ganha +8 de audiência toda rodada. |

---

## 9. Catálogo Completo das 100 Cartas

### Jornalismo (20 cartas)
| ID | Atração | C.E. | Custo | Base | Habilidade | Lore |
|---:|---|---:|---:|---:|---|---|
| 14 | **Evaristo Costa** | `L` | `8` | `7` | Entrada: +1 carta(s); +4 IBOPE/rd | ** |
| 61 | **Glória Maria** | `12` | `8` | `7` | Entrada: +2 carta(s); +4 IBOPE/rd | ** |
| 13 | **William Bonner** | `L` | `6` | `6` | Espera de Audiência (+5/+8 IBOPE pelo horário anterior) | *Boa noite.* |
| 24 | **Zé do Caixão** | `18` | `6` | `6` | +8 IBOPE em Noite, Nobre ou Madrugada | *A praga do dia!* |
| 66 | **Marcelo Rezende** | `16` | `5` | `5` | Quebra de Contrato (+6/rd; +12 ao quebrar contrato) | *Corta pra mim!* |
| 64 | **Marília Gabriela** | `14` | `5` | `5` | Espera de Audiência (+5/+8 IBOPE pelo horário anterior) | *De frente com Gabi.* |
| 16 | **Pedro Bial** | `L` | `5` | `5` | Entrada: todos +1 carta, você +3 caixa; +4 IBOPE/rd | *Vem ser feliz aqui fora!* |
| 18 | **Ricardo Boechat** | `L` | `5` | `5` | Combo com **Silas Malafaia** (+3 solo / +14 combo) | *Ô Malafaia, vai procurar uma rola. Não me enche o saco.* |
| 15 | **Sandra Annenberg** | `L` | `5` | `5` | Merchan ao Vivo (+1 ou +2 caixa/rd) | *Que deselegante!* |
| 62 | **Sérgio Chapelin** | `12` | `5` | `5` | Entrada: +2 em Jornal; na grade: +1 se <8 e +5 IBOPE se ≥7 | *Hoje, no Globo Reporter.* |
| 63 | **William Waack** | `L` | `5` | `5` | +8 IBOPE em Noite, Nobre ou Madrugada | *Zelda Merda, digo Zelda Melo...* |
| 17 | **Fátima Bernardes** | `L` | `4` | `4` | Espera de Audiência (+5/+8 IBOPE pelo horário anterior) | ** |
| 67 | **Gil Gomes** | `16` | `4` | `4` | Entrada: rouba até 2 caixa; +6 IBOPE/rd | *Aqui, agora!* |
| 65 | **Márcio Canuto** | `16` | `4` | `4` | +1 caixa e +3 IBOPE/rd | ** |
| 23 | **Walter Mercado** | `14` | `4` | `4` | Pião (toda rd, 5–6): +12 IBOPE e rivais descartam 1 carta (+2 erro) | *Ligue djá!* |
| 68 | **Alborghetti** | `18` | `2` | `3` | Derrubar Concorrente (+6 IBOPE/rd e -1 carta rival no horário) | *VÁ A MERDAAAA.* |
| 20 | **Bóris Casoy** | `14` | `2` | `3` | Entrada: -2 cartas do maior baralho; +6 IBOPE/rd | ** |
| 21 | **Louro José** | `L` | `2` | `3` | Combo com **Ana Maria Braga** (+3 solo / +14 combo) | *Ó coitado!* |
| 19 | **Silas Malafaia** | `12` | `2` | `3` | Quebra de Contrato (+6/rd; +12 ao quebrar contrato) | *Você paga aluguel? Pega esse aluguel e oferece 30% para o Senhor™ lhe abrir as portas.* |
| 22 | **Xaropinho** | `16` | `2` | `3` | Combo com **Ratinho** (+3 solo / +14 combo) | *Rapazzz!* |

### Esportes (20 cartas)
| ID | Atração | C.E. | Custo | Base | Habilidade | Lore |
|---:|---|---:|---:|---:|---|---|
| 73 | **Rodrigo Hilbert** | `L` | `8` | `7` | Merchan ao Vivo (+1 ou +2 caixa/rd) | *Homão da porra.* |
| 25 | **Galvão Bueno** | `L` | `6` | `6` | Combo com **Arnaldo Cezar Coelho** (+3 solo / +14 combo) | *É TETRAAAAAA!!!* |
| 31 | **Ronaldo Fenomeno** | `14` | `6` | `6` | Merchan ao Vivo (+1 ou +2 caixa/rd) | *Assim não vai dar Galvão.* |
| 27 | **Cléber Machado** | `L` | `7` | `6` | Dado (toda rd): +8/+10 IBOPE | *HOJE NÃO! HOJE NÃO! Hoje sim.. hoje sim?* |
| 26 | **Arnaldo Cezar Coelho** | `L` | `5` | `5` | Combo com **Galvão Bueno** (+3 solo / +14 combo) | *A regra é clara.* |
| 72 | **Bambam** | `18` | `5` | `5` | Entrada: -2 cartas do maior baralho; +6 IBOPE/rd | *Saí de casa, comi pra caralho. BIRL!* |
| 75 | **Beto Carrero** | `L` | `5` | `5` | Quebra de Contrato (+6/rd; +12 ao quebrar contrato) | *Beeeeetooo carreeirooooo plim blum, plim blim blim blum blum.* |
| 29 | **Casagrande** | `18` | `5` | `5` | Entrada: +2 carta(s); +4 IBOPE/rd | ** |
| 32 | **Luís Roberto** | `L` | `5` | `5` | Entrada: +2 em Esporte; na grade: +1 se <8 e +5 IBOPE se ≥7 | *Esses negros... maravilhosos!* |
| 70 | **Marco Bianchi** | `14` | `5` | `5` | Combo com **Paulo Bonfá** (+3 solo / +14 combo) | *Você não tem envergadura moral para criticar esse jogo!* |
| 28 | **Neto** | `12` | `5` | `5` | Derrubar Concorrente (+6 IBOPE/rd e -1 carta rival no horário) | *Isso é uma verrrgonha!* |
| 36 | **Paulo Bonfá** | `L` | `5` | `5` | +7 IBOPE por outra atração do mesmo gênero na grade | *Totalmente Excelente!* |
| 69 | **Tadeu Schmidt** | `L` | `5` | `5` | Entrada: +2 em Esporte; na grade: +1 se <8 e +5 IBOPE se ≥7 | ** |
| 74 | **Daniela Cicarelli** | `16` | `4` | `4` | Dado (toda rd): +8/+10 IBOPE | ** |
| 34 | **Renata Fan** | `L` | `4` | `4` | +7 IBOPE por outra atração do mesmo gênero na grade | ** |
| 30 | **Silvio Luiz** | `L` | `4` | `4` | Pião (toda rd, >3): +11/+13 IBOPE (+3 erro) | *Olho no lance!* |
| 35 | **Tiago Leifert** | `L` | `4` | `4` | Entrada: rouba até 2 caixa; +6 IBOPE/rd | ** |
| 76 | **Zeca Camargo** | `L` | `4` | `4` | Entrada: +1 carta(s); +4 IBOPE/rd | ** |
| 71 | **Fernando Rocha** | `L` | `2` | `3` | +8 IBOPE em Manhã ou Tarde | *Não fica triste não, a gente se vê dentro do bolo.* |
| 33 | **Milton Neves** | `L` | `2` | `3` | Merchan ao Vivo (+1 ou +2 caixa/rd) | *Agora o ouvinte Sérgio pega no meu pau aqui...* |

### Dramaturgia (20 cartas)
| ID | Atração | C.E. | Custo | Base | Habilidade | Lore |
|---:|---|---:|---:|---:|---|---|
| 54 | **Fernanda Montenegro** | `14` | `9` | `8` | Espera de Audiência (+5/+8 IBOPE pelo horário anterior) | ** |
| 77 | **Suzana Vieira** | `14` | `7` | `7` | +7 IBOPE por outra atração do mesmo gênero na grade | *Eu não tenho paciência para uma pessoa que está começando.* |
| 49 | **Fábio Jr.** | `12` | `6` | `6` | +1 caixa e +3 IBOPE/rd | ** |
| 84 | **Ivete Sangalo** | `L` | `6` | `6` | Merchan ao Vivo (+1 ou +2 caixa/rd) | *Poeeeeeiraaa...* |
| 78 | **Lima Duarte** | `14` | `6` | `6` | Entrada: +2 em Drama; na grade: +1 se <8 e +5 IBOPE se ≥7 | *Eu quero saber, quem foi que desenhou caralinhos voadores na parede do banheiro?* |
| 55 | **Wagner Moura** | `16` | `6` | `6` | +8 IBOPE em Noite, Nobre ou Madrugada | *Gordo malparido!* |
| 53 | **Castelo Rá-Tim-Bum** | `L` | `7` | `6` | Clássico Imortal (+2 IBOPE/rd no ar, máx +8; sem fadiga) | *Bum bum bum, castelo Rá-Tim-Bum.* |
| 81 | **Cláudia Raia** | `14` | `5` | `5` | Pião (toda rd, >3): +11/+13 IBOPE (+3 erro) | ** |
| 79 | **Glória Pires** | `14` | `5` | `5` | Espera de Audiência (+5/+8 IBOPE pelo horário anterior) | *Não estou em condições de opinar.* |
| 80 | **Lazaro Ramos** | `14` | `5` | `5` | Entrada: +1 carta(s); +4 IBOPE/rd | ** |
| 82 | **Miguel Falabella** | `L` | `5` | `5` | Combo com **Sai de Baixo** (+3 solo / +14 combo) | *Cala boca, Magda!* |
| 59 | **Sandy & Junior** | `L` | `5` | `5` | +7 IBOPE por outra atração do mesmo gênero na grade | *Outono é sempre igual... as folhas caem no quintal...* |
| 56 | **Tony Ramos** | `12` | `5` | `5` | +1 caixa e +3 IBOPE/rd | *Por isso, eu só compro carne Friboi™.* |
| 83 | **Fábio Assunção** | `16` | `4` | `4` | +8 IBOPE em Noite, Nobre ou Madrugada | ** |
| 57 | **Gretchen** | `18` | `4` | `4` | Dado (toda rd, 5–6): +14 IBOPE e maior mão rival descarta 1 carta (+3 erro) | ** |
| 60 | **Inês Brasil** | `18` | `4` | `4` | Dado (toda rd, 5–6): +14 IBOPE e maior mão rival descarta 1 carta (+3 erro) | *Alô Alô, Graças a Deus!* |
| 58 | **Supla** | `14` | `4` | `4` | Pião (toda rd, 5–6): +12 IBOPE e rivais descartam 1 carta (+2 erro) | *Papito!* |
| 50 | **Fiuk** | `L` | `2` | `3` | Combo com **Fábio Jr.** (+3 solo / +14 combo) | *Fiuk, é você que me faz forças pra viver.* |
| 51 | **Priscilla** | `L` | `2` | `3` | Combo com **Yudi** (+3 solo / +14 combo) | *Você ganhou um Jogo da Vida!* |
| 52 | **Yudi** | `L` | `2` | `3` | Combo com **Priscilla** (+3 solo / +14 combo) | *Pleysteixo, pleysteixo!* |

### Auditório (20 cartas)
| ID | Atração | C.E. | Custo | Base | Habilidade | Lore |
|---:|---|---:|---:|---:|---|---|
| 38 | **Cid Moreira** | `L` | `6` | `6` | Combo com **Mister M** (+3 solo / +14 combo) | *Jabulaaaani...* |
| 42 | **Gugu Liberato** | `14` | `6` | `6` | Guerra de Audiência (+2 e rouba 2 IBOPE/rival no horário) | *Domingoooo?* |
| 44 | **Jô Soares** | `12` | `6` | `6` | +8 IBOPE em Noite, Nobre ou Madrugada | *Beijo do Gordo!* |
| 86 | **Luciano Huck** | `12` | `6` | `6` | Guerra de Audiência (+2 e rouba 2 IBOPE/rival no horário) | *Loucura, loucura, loucura!* |
| 37 | **Ana Maria Braga** | `L` | `5` | `5` | Combo com **Louro José** (+3 solo / +14 combo) | *Hmmmmmm.* |
| 85 | **Celso Portiolli** | `L` | `5` | `5` | Pião (toda rd, 5–6): +12 IBOPE e rivais descartam 1 carta (+2 erro) | *Passa ou repassa?* |
| 46 | **Chacrinha** | `16` | `5` | `5` | Quebra de Contrato (+6/rd; +12 ao quebrar contrato) | ** |
| 47 | **Erick Jacquin** | `L` | `5` | `5` | Combo com **Paola Carosella** (+3 solo / +14 combo) | *Falta tompêro!* |
| 43 | **Hebe Camargo** | `L` | `5` | `5` | Entrada: +2 em Audit.; na grade: +1 se <8 e +5 IBOPE se ≥7 | *Que gracinha!* |
| 90 | **Henrique Fogaça** | `L` | `5` | `5` | Combo com **Erick Jacquin** (+3 solo / +14 combo) | ** |
| 41 | **Marcos Mion** | `14` | `5` | `5` | Combo com **Mionzinho** (+3 solo / +14 combo) | *Tá loco!* |
| 48 | **Paola Carosella** | `L` | `5` | `5` | Combo com **Erick Jacquin** (+3 solo / +14 combo) | ** |
| 40 | **Ratinho** | `12` | `5` | `5` | Combo com **Xaropinho** (+3 solo / +14 combo) | *Teste de DNA, parabéns, você é o pai!* |
| 88 | **Raul Gil** | `L` | `5` | `5` | +7 IBOPE por outra atração do mesmo gênero na grade | *Pegue o seu banquinho, e saia de mansinho...* |
| 89 | **Serginho Groisman** | `16` | `5` | `5` | +8 IBOPE em Noite, Nobre ou Madrugada | *Fala, garoto!* |
| 91 | **Sônia Abrão** | `14` | `5` | `5` | Derrubar Concorrente (+6 IBOPE/rd e -1 carta rival no horário) | ** |
| 87 | **Rodrigo Faro** | `L` | `6` | `5` | Guerra de Audiência (+2 e rouba 2 IBOPE/rival no horário) | ** |
| 45 | **Datena** | `18` | `4` | `4` | Guerra de Audiência (+2 e rouba 2 IBOPE/rival no horário) | *Comandante Hamilton, eu quero iBagens!* |
| 39 | **Mister M** | `L` | `4` | `4` | Combo com **Cid Moreira** (+3 solo / +14 combo) | *...* |
| 92 | **Liminha** | `L` | `2` | `3` | Entrada: +1 carta(s); +4 IBOPE/rd | *Uba Uba Uba Ê!* |

### Humor & Infantil (20 cartas)
| ID | Atração | C.E. | Custo | Base | Habilidade | Lore |
|---:|---|---:|---:|---:|---|---|
| 8 | **Hermes & Renato** | `16` | `7` | `7` | Entrada: -2 cartas do maior baralho; +6 IBOPE/rd | *PUTA QUE O PARIU!* |
| 1 | **A Grande Família** | `14` | `6` | `6` | Clássico Imortal (+2 IBOPE/rd no ar, máx +8; sem fadiga) | *Essa família é muito unida, e também muito ouriçada, pan pan pan pan.* |
| 5 | **Chico Anysio** | `12` | `6` | `6` | +7 IBOPE por outra atração do mesmo gênero na grade | ** |
| 98 | **Boça** | `16` | `5` | `5` | +7 IBOPE por outra atração do mesmo gênero na grade | *Puta mundo injusto meo.* |
| 93 | **Carlos Alberto de Nóbrega** | `L` | `5` | `5` | Combo com **A Praça é Nossa** (+3 solo / +14 combo) | *Haaaa haa ha.* |
| 94 | **Dercy Gonçalves** | `18` | `5` | `5` | Derrubar Concorrente (+6 IBOPE/rd e -1 carta rival no horário) | *VÁ PRA PUTA QUE O PARIU, PORRA.* |
| 4 | **Os Trapalhões** | `16` | `5` | `5` | Clássico Imortal (+2 IBOPE/rd no ar, máx +8; sem fadiga) | *Ô da poltrona!* |
| 11 | **Pedro & Bino** | `14` | `5` | `5` | Blindagem (protege caixa/mão/IBOPE) e +4 IBOPE/rd | *É uma cilada, Bino!* |
| 95 | **Sai de Baixo** | `16` | `5` | `5` | Combo com **Miguel Falabella** (+3 solo / +14 combo) | *A família do Largo do Arouche.* |
| 99 | **Eliana** | `L` | `6` | `5` | Guerra de Audiência (+2 e rouba 2 IBOPE/rival no horário) | *Eles se saúdam, e se vão!* |
| 2 | **A Praça é Nossa** | `16` | `4` | `4` | Combo com **Chaves** (+3 solo / +14 combo) | *Ela é muito nossa.* |
| 6 | **Casseta e Planeta** | `16` | `4` | `4` | Derrubar Concorrente (+6 IBOPE/rd e -1 carta rival no horário) | ** |
| 3 | **Chaves** | `L` | `4` | `4` | Clássico Imortal (+2 IBOPE/rd no ar, máx +8; sem fadiga) | *Isso, isso, isso, isso!* |
| 7 | **Choque de Cultura** | `14` | `4` | `4` | Entrada: rouba até 2 caixa; +6 IBOPE/rd | *Achou que não iria ter carta do Choque de Cultura? Achou errado otário.* |
| 10 | **Nazaré** | `14` | `4` | `4` | Entrada: rouba até 2 caixa; +6 IBOPE/rd | ** |
| 96 | **Sérgio Malandro** | `16` | `4` | `4` | Dado (toda rd, 5–6): +14 IBOPE e maior mão rival descarta 1 carta (+3 erro) | *Glu Glu, Raaá!* |
| 12 | **Tom Cavalcanti** | `14` | `4` | `4` | +9 IBOPE se o horário anterior tiver atração | ** |
| 100 | **Maísa** | `L` | `2` | `3` | Entrada: +1 carta(s); +4 IBOPE/rd | *É peruca Silvio Santos!* |
| 9 | **Mionzinho** | `12` | `2` | `3` | Combo com **Marcos Mion** (+3 solo / +14 combo) | *...* |
| 97 | **Tiririca** | `12` | `2` | `3` | +2 caixa entrada, +1 caixa e +3 IBOPE/rd | *Abestado!* |
