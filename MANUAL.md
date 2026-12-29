# Manual Oficial — Classificação Etária Pocket

**Classificação Etária Pocket** é um jogo de tabuleiro digital simultâneo de montagem de grade de TV aberta brasileira (2 a 6 jogadores, ~10–15 minutos por partida). Cada jogador comanda uma grande emissora, contrata personalidades e programas icônicos respeitando a **Classificação Indicativa** de cada faixa de horário, manipula a **Demanda de Audiência (IBOPE)** em pilhas compartilhadas e disputa a liderança ao final de **10 turnos**.

---

## 1. Componentes e Conceitos Principais

- **Jogadores:** 2 a 6 emissoras (humanos via código de sala e/ou Bots de TV).
- **Duração:** **10 turnos simultâneos**.
- **100 Cartas de Atrações (físicas, sem fichas abstratas)** divididas igualmente em **5 Gêneros** (20 cartas cada): *Jornalismo*, *Esportes*, *Dramaturgia*, *Auditório* e *Humor & Infantil*.
- **5 Emissoras Assimétricas:** Globo, SBT, Record, Band e MTV — cada uma com **1 Passiva permanente** e **1 Trunfo de uso único por partida**.
- **10 Eventos de TV (Plantões):** sorteados no início de cada turno, movendo cartas entre a Reserva e as Pilhas de Demanda ou alterando regras temporárias.
- **Controle Remoto (Marcador de Prioridade):** gira 1 jogador por turno e define a ordem determinística de resolução em empates ou conflitos simultâneos.
- **Recursos:**
  - **Dinheiro / Patrocínio (`$`):** usado para colocar atrações no ar.
  - **Sucesso:** produzido quando sua grade roda; permite repor cartas da **Reserva** nas **Pilhas de Demanda** e gera hype direto de IBOPE.
  - **Pilha de Demanda / Compra (`0` a `12` cartas físicas):** a pilha de compra na mesa **é** a demanda daquele gênero! Toda carta comprada sai diretamente de uma das 5 pilhas, reduzindo a demanda em `-1`. Cada pilha nunca ultrapassa **12 cartas físicas** — e se todas as 20 cartas de um gênero estiverem nas mãos ou nos tabuleiros dos jogadores, sua demanda cai naturalmente para `0`!

---

## 2. Preparação da Mesa (Setup)

1. Cada jogador escolhe sua **Emissora** no lobby.
2. As **100 cartas** são embaralhadas por gênero (20 de cada): **10 cartas** de cada gênero formam a **Pilha de Demanda** visível na mesa (máximo `12`), e as outras **10 cartas** ficam na **Reserva** fora da mesa.
3. Cada emissora começa com:
   - **Tabuleiro vazio** de 5 horários (`06:00` a `00:00`);
   - **`3$`** em caixa;
   - **4 cartas iniciais** compradas diretamente das Pilhas de Demanda na mesa;
   - **Limite de mão:** máximo de **5 cartas**;
   - **Trunfo da Emissora** disponível (1 uso na partida).
4. O jogador #1 recebe o **Controle Remoto** no Turno 1.

---

## 3. As 5 Emissoras Assimétricas

| Emissora | Campeão | Passiva Permanente | Trunfo (1x por partida) |
|---|---|---|---|
| **Globo** | Faustão | **Padrão Globo:** Horário Nobre gera +1 Sucesso e +1 pt bônus quando sua grade roda. | **Plantão Urgente:** 1x/jogo: Injeta +3 fichas de demanda em um gênero e ganha +2 pts. |
| **SBT** | Silvio Santos | **Quem Quer Dinheiro?:** Comerciais rendem +4 $, +1 carta e +1 pt; bônus em Pião/Dado. | **Aviãozinho:** 1x/jogo: Ganhe +4 $ e +3 pts imediatamente. |
| **Record** | Xuxa | **Só Para Baixinhos:** Dramaturgia/Humor custam -1 $; ter atração C.E. Livre rende +1 pt/turno. | **Nave da Xuxa:** 1x/jogo: Ignora a Classificação Etária do slot neste turno e ganha +4 pts. |
| **Band** | Ana Paula Padrão | **Faltam 10 Segundos!:** Madrugada gera +1 $/turno (e +1 pt nos turnos finais 7–10). | **Cine Band Privê:** 1x/jogo: Ganhe +2 fichas extras de injeção e +6 pts. |
| **MTV** | João Gordo | **Quebrou Minha Mesa!:** Atrações C.E. 16 ou 18 geram +1 pt por turno (máx. +3/turno). | **Sabotagem:** 1x/jogo: Retira -4 de demanda do gênero escolhido e ganha +8 pts. |

---

## 4. O Tabuleiro de 5 Horários & Classificação Etária

Cada emissora possui uma grade com **5 slots fixos** que rodam sempre em ordem cronológica (**Manhã → Madrugada**). Uma atração só pode ser encaixada em um horário cujo limite de Classificação Etária (`C.E.`) seja **maior ou igual** à sua classificação (salvo pelo Trunfo *Nave da Xuxa* da Record ou pelo evento *Virada Cultural na TV*).

| Horário | Faixa | C.E. Máxima Permitida | Classificações Aceitas | Observações |
|---|---|---|---|---|
| `06:00` | **Manhã** | `12` | `L`, `10`, `12` | Ativa habilidades `morning_bonus` (*Castelo Rá-Tim-Bum*). |
| `13:00` | **Tarde** | `14` | `L`, `10`, `12`, `14` | Faixa intermediária para programas até `14`. |
| `19:00` | **Noite** | `16` | `L`, `10`, `12`, `14`, `16` | Ativa habilidades `night_bonus`. |
| `21:00` | **Horário Nobre** | `16` | `L`, `10`, `12`, `14`, `16` | Passiva da **Globo**; ativa `night_bonus`, **Pião do Baú** e **Dado pra Você™** todo turno! |
| `00:00` | **Madrugada** | `18` | `L`, `10`, `12`, `14`, `16`, `18` | Passiva da **Band**; aceita qualquer classificação, inclusive `18`; ativa `night_bonus`. |

**Substituição de Horário:** Você pode colocar uma nova atração em um slot **já ocupado** (pagando o custo normalmente). A atração anterior volta para a **Reserva** do seu gênero (podendo voltar à mesa em futuras injeções ou eventos).

---

## 5. Estrutura do Turno (Os 4 Passos)

Cada um dos **10 turnos** segue exatamente 4 passos:

### Passo 1 — Esfriamento do Público & Evento do Turno (Plantão)

- **Esfriamento Natural (a partir do Turno 2):** toda pilha de gênero com **mais de `8` cartas** devolve **`1` carta física** do fundo para a Reserva, mantendo o mercado dinâmico entre `0` e `12`.
- **Evento do Turno:** um dos 10 eventos abaixo é revelado em tela cheia para toda a mesa (sem repetir até esgotar o baralho de eventos):

| Evento | Efeito na Mesa |
|---|---|
| **PLANTÃO DA GLOBO** | Notícia urgente! +3 demanda em Jornalismo. |
| **FINAL DA COPA DO MUNDO** | O Brasil parou! +3 demanda em Esportes e Esportes custam -1 $. |
| **CAPÍTULO FINAL DA NOVELA** | Quem matou Odete Roitman? +3 demanda em Dramaturgia. |
| **DOMINGO NO PARQUE** | Auditório lotado! +3 demanda em Auditório e todos ganham +1 $. |
| **FÉRIAS ESCOLARES** | Criançada em casa! +3 demanda em Humor & Infantil. |
| **VIRADA CULTURAL NA TV** | Restrições de Classificação Etária suspensas neste turno! |
| **APAGÃO NACIONAL** | Caiu a energia! Comerciais rendem +1 $ extra neste turno. |
| **TRETA AO VIVO NO ESTÚDIO** | Polêmica! Shows C.E. 16 e 18 geram +1 Sucesso extra neste turno. |
| **SHOW DE PATROCÍNIO** | Todas as atrações custam -1 $ (mín. 0) neste turno! |
| **VALE A PENA VER DE NOVO** | Saudade da TV clássica: +1 demanda em todos os gêneros! |

### Passo 2 — Ação Principal Simultânea (+ Trunfo Opcional)

Todos os jogadores escolhem **em segredo e ao mesmo tempo** 1 ação principal (podendo acionar junto o seu **Trunfo 1x/jogo**):

1. **Colocar no Ar (`play`):** Pague o custo efetivo em `$` (já descontando passiva da Record ou eventos de desconto) e encaixe 1 carta da mão em um slot compatível com sua C.E. (vazio ou substituindo). Dispara imediatamente habilidades do tipo *Ao Entrar*.
2. **Contratar / Sabotar Pilha (`draft`):** Escolha uma das 5 pilhas da mesa (com cartas disponíveis e estando abaixo do limite de 5 cartas na mão). Você compra **até 2 cartas** daquela pilha — **reduzindo imediatamente a demanda daquele gênero** (excelente tanto para buscar cartas quanto para sabotar rivais!).
3. **Exibir Comerciais (`commercials`):** Ganhe **`+3$`** (`+4$` para o SBT, `+1$` extra durante *Apagão Nacional*). Apenas o **SBT** também compra `+1` carta e ganha `+1 pt` ao exibir comerciais.

*Quando o último jogador trava sua jogada, as ações principais são resolvidas em ordem determinística a partir de quem segura o **Controle Remoto**.*

### Passo 3 — Motor da Grade (`06:00 Manhã → 00:00 Madrugada`)

A grade de cada jogador é avaliada sequencialmente do primeiro ao último horário, somando:
- **Sucesso base** e **Patrocínio (`$`)** de cada carta;
- **Passivas da Emissora** e modificadores do Evento do turno;
- **Habilidades recorrentes** das cartas (*Combos*, *Pião*, *Dado*, *Polêmico*, *Sinergia*, etc.).

**Conversão de Sucesso gerado no turno:**
- **Fichas de Injeção:** `Sucesso // 3` (se gerar exatamente `2` de Sucesso, ganha `1` ficha; teto de **3 fichas por turno** por jogador, somadas a eventuais fichas do Trunfo da Band).
- **Hype Direto de IBOPE:** `Sucesso // 2` pontos imediatos somados ao seu placar de bônus.

### Passo 4 — Injeção de Audiência & Revelação Simultânea

- Todos os jogadores que geraram pontos de injeção escolhem **simultaneamente** em quais das 5 pilhas repor cartas físicas vindas da **Reserva** (cada pilha nunca ultrapassa **`12` cartas físicas**; se não houver cartas na reserva, nada é adicionado).
- Em seguida abre a tela **NO AR (Resolução do Turno)** mostrando todas as jogadas, ativações e variações de demanda da rodada.
- Quando todos confirmam, o **Controle Remoto** gira para o próximo jogador e começa o turno seguinte.

---

## 6. Pontuação Final e Critério de Desempate

Ao encerrar o **Turno 10**, o IBOPE final de cada emissora é a soma de **5 parcelas**:

1. **Base das Cartas:** para cada atração na sua grade final, **`Sucesso × 4 + 2`** (`S1 = 6 pts`, `S2 = 10 pts`, `S3 = 14 pts`).
2. **Demanda das Pilhas (Multiplicador de IBOPE):** cada carta física restante na pilha daquele gênero (`0` a `12`) vale **`2` pontos de IBOPE** (`0` a `24 pts` por atração na grade) — com **retornos decrescentes** para evitar abuso de 5 cartas iguais:
   - **1ª e 2ª carta** do mesmo gênero: **`100%`** da demanda da pilha;
   - **3ª carta** do mesmo gênero: **`90%`** (arredondado);
   - **4ª carta** do mesmo gênero: **`65%`**;
   - **5ª carta** do mesmo gênero: **`50%`**.
3. **Bônus de Diversidade (Grade Eclética):**
   - 3 gêneros distintos na grade: **`+3 pts`**;
   - 4 gêneros distintos: **`+10 pts`**;
   - 5 gêneros distintos (um de cada!): **`+18 pts`**.
4. **Bônus Acumulados:** todos os pontos ganhos durante a partida via habilidades, combos, passivas, trunfos e hype direto do motor.
5. **Caixa Restante:** **`Dinheiro // 2`** pontos.

**Critério de Desempate:** maior número de **cartas na mão** ao final do jogo.

---

## 7. Referência Completa de Todas as 15 Habilidades

| Habilidade | Quando Dispara | Efeito Mecânico Exato | Cartas (Qtd) |
|---|---|---|---|
| **Patrocínio (`cash`)** | Ao rodar a grade (e ao entrar se S1) | Gera `+1$` todo turno ao rodar a grade. Cartas de Sucesso 1 (*Milton Neves*) também ganham `+2$` imediatos ao entrar no ar. | Chaves, Sandra Annenberg, Ronaldo Fenomeno, Milton Neves, Chacrinha, Fábio Jr., Tony Ramos, Márcio Canuto, Rodrigo Hilbert, Ivete Sangalo, Tiririca (**11**) |
| **Combo de Dupla (`combo`)** | Ao rodar a grade (todo turno) | Se a atração parceira estiver em jogo em **qualquer tabuleiro da mesa** (seu ou de um rival), gera `+1 Sucesso` extra e `+2 pts` (`+3 pts` para sidekicks S1). | A Praça é Nossa, Mionzinho, Ricardo Boechat, Louro José, Xaropinho, Galvão Bueno, Arnaldo Cezar Coelho, Ana Maria Braga, Cid Moreira, Mister M, Ratinho, Marcos Mion, Erick Jacquin, Paola Carosella, Fiuk, Priscilla, Yudi, Marco Bianchi, Miguel Falabella, Henrique Fogaça, Carlos Alberto de Nóbrega, Sai de Baixo (**22**) |
| **Pião do Baú (`piao`)** | Ao entrar no ar **ou** todo turno no Horário Nobre | Rola 1d6 (`+1` para o SBT). Se resultado `> 3`, gera `+2 Sucesso` e `+2 pts`; caso contrário, nada. | Walter Mercado, Silvio Luiz, Gugu Liberato, Supla, Cláudia Raia, Celso Portiolli (**6**) |
| **Dado pra Você™ (`dado`)** | Ao entrar no ar **ou** todo turno no Horário Nobre | Teste de sorte (`66%` de chance; `75%` para o SBT). Em caso de sucesso, gera `+2 Sucesso` e `+3 pts`. | Cléber Machado, Gretchen, Inês Brasil, Daniela Cicarelli, Rodrigo Faro, Sérgio Malandro (**6**) |
| **Impulsionar Gênero (`boost_genre`)** | Ao entrar + ao rodar a grade | Ao entrar: repõe `+(delta+1)` cartas físicas da reserva na pilha do gênero (até o limite de 12) e ganha `+2 pts`. Ao rodar a grade: ganha `+1 pt` se a pilha tiver `>= 8` cartas. | Os Trapalhões, William Bonner, Fátima Bernardes, Luís Roberto, Hebe Camargo, Fernanda Montenegro, Sérgio Chapelin, Tadeu Schmidt, Lima Duarte (**9**) |
| **Zoeira / Sabotagem (`drain_top`)** | Ao entrar + ao rodar a grade | Ao entrar: devolve `-3` cartas físicas da maior pilha para a reserva e ganha `+3 pts`. Ao rodar a grade: ganha `+1 pt` por turno. | Casseta e Planeta, Sônia Abrão (**2**) |
| **Polêmico (`polemico`)** | Ao entrar + ao rodar a grade | Ao entrar: devolve `-2` cartas da maior pilha para a reserva (cartas S1 também ganham `+3 pts`). Ao rodar a grade: gera `+1 pt` por turno. | Hermes & Renato, Silas Malafaia, Bóris Casoy, Neto, Datena, Marcelo Rezende, Alborghetti, Bambam, Dercy Gonçalves (**9**) |
| **Contratação (`draw`)** | Ao entrar no ar | Compra até `N` cartas aleatórias (respeitando o limite de 5 cartas na mão) e ganha `+3 pts`. | A Grande Família, Evaristo Costa, Casagrande, Glória Maria, Zeca Camargo, Lazaro Ramos, Liminha, Maísa (**8**) |
| **Elenco Aberto (`all_draw`)** | Ao entrar no ar | Todos os jogadores na mesa compram 1 carta (se abaixo do limite de mão) e você ganha `+5 pts`. | Pedro Bial (**1**) |
| **Roubar Caixa (`steal_cash`)** | Ao entrar + ao rodar a grade | Ao entrar: rouba `1$` do rival desprotegido com mais dinheiro e ganha `+2 pts`. Nos turnos seguintes ao rodar a grade: ganha `+1 pt`. | Choque de Cultura, Nazaré, Tiago Leifert, Gil Gomes, Luciano Huck (**5**) |
| **Escudo (`shield`)** | Ao rodar a grade (todo turno) | Protege seu caixa contra habilidades de roubo naquele turno e gera `+1 pt`. | Pedro & Bino, Beto Carrero (**2**) |
| **Sinergia de Gênero (`bonus_genre_count`)** | Ao rodar a grade (todo turno) | Ganha `+1 pt` para cada **outra** atração do mesmo gênero presente na sua própria grade. | Chico Anysio, Renata Fan, Paulo Bonfá, Sandy & Junior, Suzana Vieira, Raul Gil, Boça (**7**) |
| **Especialista da Manhã (`morning_bonus`)** | Ao rodar a grade (se na Manhã) | Se posicionada no slot `06:00 Manhã`, gera `+1 Sucesso` e `+1 pt` extras todo turno. | Castelo Rá-Tim-Bum, Fernando Rocha, Eliana (**3**) |
| **Especialista Noturno (`night_bonus`)** | Ao rodar a grade (se à noite) | Se posicionada em `19:00 Noite`, `21:00 Horário Nobre` ou `00:00 Madrugada`, gera `+1 Sucesso` e `+1 pt` extras todo turno. | Zé do Caixão, Jô Soares, Wagner Moura, William Waack, Fábio Assunção, Serginho Groisman (**6**) |
| **Imitador (`copy_prev`)** | Ao rodar a grade (todo turno) | Se houver qualquer atração posicionada no horário imediatamente anterior ao seu, gera `+1 pt` extra. | Tom Cavalcanti, Marília Gabriela, Glória Pires (**3**) |

---

## 8. Catálogo Completo das 100 Cartas

Todas as 100 atrações físicas do deck atual, organizadas nos **5 Gêneros** (20 cartas por gênero).

### Jornalismo (20 cartas)

| # | Carta | Atributo / Ano | C.E. | Custo | Sucesso | Habilidade | Mecânica Exata | Lore / Flavor |
|---:|---|---|---|---:|---:|---|---|---|
| 13 | **William Bonner** | Jornalista (1963) | `L` | `3$` | `2` | `boost_genre` | Ao entrar: repõe +2 cartas em Jornalismo e +2 pts; +1 pt/turno se pilha >= 8 | Boa noite. |
| 14 | **Evaristo Costa** | Jornalista (1976) | `L` | `3$` | `3` | `draw` | Ao entrar: compra até 1 carta(s) e +3 pts | *Carisma puro!* |
| 15 | **Sandra Annenberg** | Jornalista (1968) | `L` | `2$` | `2` | `cash` | +1$/turno na grade | Que deselegante! |
| 16 | **Pedro Bial** | Jornalista (1958) | `L` | `2$` | `2` | `all_draw` | Ao entrar: todos compram 1 carta e você ganha +5 pts | Vem ser feliz aqui fora! |
| 17 | **Fátima Bernardes** | Jornalista (1962) | `L` | `2$` | `2` | `boost_genre` | Ao entrar: repõe +2 cartas em Auditório e +2 pts; +1 pt/turno se pilha >= 8 | *Jornalista (1962)* |
| 18 | **Ricardo Boechat** | Jornalista (1952) | `L` | `2$` | `2` | `combo` | Com **Silas Malafaia** na mesa: +1 Sucesso e +2 pts/turno | Ô Malafaia, vai procurar uma rola. Não me enche o saco. |
| 19 | **Silas Malafaia** | Esotérico (1958) | `12` | `1$` | `1` | `polemico` | Ao entrar: -2 na maior pilha e +3 pts; +1 pt/turno | Você paga aluguel? Pega esse aluguel e oferece 30% para o Senhor™ lhe abrir as portas. |
| 20 | **Bóris Casoy** | Jornalista (1941) | `14` | `1$` | `1` | `polemico` | Ao entrar: -2 na maior pilha e +3 pts; +1 pt/turno | *Isso é uma vergonha!* |
| 21 | **Louro José** | Esotérico (1997) | `L` | `1$` | `1` | `combo` | Com **Ana Maria Braga** na mesa: +1 Sucesso e +3 pts/turno | Ó coitado! |
| 22 | **Xaropinho** | Esotérico (1998) | `16` | `1$` | `1` | `combo` | Com **Ratinho** na mesa: +1 Sucesso e +3 pts/turno | Rapazzz! |
| 23 | **Walter Mercado** | Esotérico (1932) | `14` | `2$` | `2` | `piao` | Ao entrar ou no Nobre: gira Pião (1–6); >3 dá +2 Sucesso e +2 pts | Ligue djá! |
| 24 | **Zé do Caixão** | Esotérico (1936) | `18` | `3$` | `2` | `night_bonus` | Em Noite, Nobre ou Madrugada: +1 Sucesso e +1 pt/turno | A praga do dia! |
| 61 | **Glória Maria** | Jornalista (1949) | `12` | `3$` | `3` | `draw` | Ao entrar: compra até 2 carta(s) e +3 pts | *Fantástico pelo mundo!* |
| 62 | **Sérgio Chapelin** | Jornalista (1941) | `12` | `2$` | `2` | `boost_genre` | Ao entrar: repõe +2 cartas em Jornalismo e +2 pts; +1 pt/turno se pilha >= 8 | Hoje, no Globo Reporter. |
| 63 | **William Waack** | Jornalista (1952) | `L` | `2$` | `2` | `night_bonus` | Em Noite, Nobre ou Madrugada: +1 Sucesso e +1 pt/turno | Zelda Merda, digo Zelda Melo... |
| 64 | **Marília Gabriela** | Jornalista (1948) | `14` | `2$` | `2` | `copy_prev` | +1 pt/turno se houver atração no horário anterior | De frente com Gabi. |
| 65 | **Márcio Canuto** | Jornalista (1946) | `16` | `2$` | `2` | `cash` | +1$/turno na grade | *Reportagem popular!* |
| 66 | **Marcelo Rezende** | Apresentador (1951) | `16` | `2$` | `2` | `polemico` | Ao entrar: -2 na maior pilha; +1 pt/turno | Corta pra mim! |
| 67 | **Gil Gomes** | Apresentador (1940) | `16` | `2$` | `2` | `steal_cash` | Ao entrar: rouba 1$ do rival mais rico e +2 pts; +1 pt/turno depois | Aqui, agora! |
| 68 | **Alborghetti** | Apresentador (1945) | `18` | `1$` | `1` | `polemico` | Ao entrar: -2 na maior pilha e +3 pts; +1 pt/turno | VÁ A MERDAAAA. |

### Esportes (20 cartas)

| # | Carta | Atributo / Ano | C.E. | Custo | Sucesso | Habilidade | Mecânica Exata | Lore / Flavor |
|---:|---|---|---|---:|---:|---|---|---|
| 25 | **Galvão Bueno** | Esportivo (1950) | `L` | `3$` | `2` | `combo` | Com **Arnaldo Cezar Coelho** na mesa: +1 Sucesso e +2 pts/turno | É TETRAAAAAA!!! |
| 26 | **Arnaldo Cezar Coelho** | Esportivo (1943) | `L` | `2$` | `2` | `combo` | Com **Galvão Bueno** na mesa: +1 Sucesso e +2 pts/turno | A regra é clara. |
| 27 | **Cléber Machado** | Esportivo (1962) | `L` | `3$` | `2` | `dado` | Ao entrar ou no Nobre: rola Dado (66% / 75% SBT); sucesso dá +2 Sucesso e +3 pts | HOJE NÃO! HOJE NÃO! Hoje sim.. hoje sim? |
| 28 | **Neto** | Esportivo (1966) | `12` | `2$` | `2` | `polemico` | Ao entrar: -2 na maior pilha; +1 pt/turno | Isso é uma verrrgonha! |
| 29 | **Casagrande** | Esportivo (1963) | `18` | `2$` | `2` | `draw` | Ao entrar: compra até 2 carta(s) e +3 pts | *Esportivo (1963)* |
| 30 | **Silvio Luiz** | Esportivo (1934) | `L` | `2$` | `2` | `piao` | Ao entrar ou no Nobre: gira Pião (1–6); >3 dá +2 Sucesso e +2 pts | Olho no lance! |
| 31 | **Ronaldo Fenomeno** | Esportivo (1976) | `14` | `3$` | `2` | `cash` | +1$/turno na grade | Assim não vai dar Galvão. |
| 32 | **Luís Roberto** | Esportivo (1961) | `L` | `2$` | `2` | `boost_genre` | Ao entrar: repõe +2 cartas em Esportes e +2 pts; +1 pt/turno se pilha >= 8 | Esses negros... maravilhosos! |
| 33 | **Milton Neves** | Esportivo (1951) | `L` | `1$` | `1` | `cash` | +2$ ao entrar; +1$/turno na grade | Agora o ouvinte Sérgio pega no meu pau aqui... |
| 34 | **Renata Fan** | Esportivo (1977) | `L` | `2$` | `2` | `bonus_genre_count` | +1 pt/turno por cada outro show de Esportes na sua grade | *Esportivo (1977)* |
| 35 | **Tiago Leifert** | Esportivo (1980) | `L` | `2$` | `2` | `steal_cash` | Ao entrar: rouba 1$ do rival mais rico e +2 pts; +1 pt/turno depois | *Esportivo (1980)* |
| 36 | **Paulo Bonfá** | Humor (1972) | `L` | `2$` | `2` | `bonus_genre_count` | +1 pt/turno por cada outro show de Esportes na sua grade | Totalmente Excelente! |
| 69 | **Tadeu Schmidt** | Jornalista (1974) | `L` | `2$` | `2` | `boost_genre` | Ao entrar: repõe +2 cartas em Esportes e +2 pts; +1 pt/turno se pilha >= 8 | *Cavalinhos do Fantástico!* |
| 70 | **Marco Bianchi** | Humor (1972) | `14` | `2$` | `2` | `combo` | Com **Paulo Bonfá** na mesa: +1 Sucesso e +2 pts/turno | Você não tem envergadura moral para criticar esse jogo! |
| 71 | **Fernando Rocha** | Apresentador (1967) | `L` | `1$` | `1` | `morning_bonus` | Em 06:00 Manhã: +1 Sucesso e +1 pt/turno | Não fica triste não, a gente se vê dentro do bolo. |
| 72 | **Bambam** | Celebridades (1978) | `18` | `2$` | `2` | `polemico` | Ao entrar: -2 na maior pilha; +1 pt/turno | Saí de casa, comi pra caralho. BIRL! |
| 73 | **Rodrigo Hilbert** | Ator (1980) | `L` | `3$` | `3` | `cash` | +1$/turno na grade | Homão da porra. |
| 74 | **Daniela Cicarelli** | Ator (1978) | `16` | `2$` | `2` | `dado` | Ao entrar ou no Nobre: rola Dado (66% / 75% SBT); sucesso dá +2 Sucesso e +3 pts | *Na praia ou no palco!* |
| 75 | **Beto Carrero** | Celebridades (1937) | `L` | `2$` | `2` | `shield` | Protege seu caixa contra roubos e +1 pt/turno | Beeeeetooo carreeirooooo plim blum, plim blim blim blum blum. |
| 76 | **Zeca Camargo** | Jornalista (1963) | `L` | `2$` | `2` | `draw` | Ao entrar: compra até 1 carta(s) e +3 pts | *Volta ao mundo!* |

### Dramaturgia (20 cartas)

| # | Carta | Atributo / Ano | C.E. | Custo | Sucesso | Habilidade | Mecânica Exata | Lore / Flavor |
|---:|---|---|---|---:|---:|---|---|---|
| 49 | **Fábio Jr.** | Músico (1953) | `12` | `3$` | `2` | `cash` | +1$/turno na grade | *Alma gêmea!* |
| 50 | **Fiuk** | Ator (1990) | `L` | `1$` | `1` | `combo` | Com **Fábio Jr.** na mesa: +1 Sucesso e +3 pts/turno | Fiuk, é você que me faz forças pra viver. |
| 51 | **Priscilla** | Infantil (1996) | `L` | `1$` | `1` | `combo` | Com **Yudi** na mesa: +1 Sucesso e +3 pts/turno | Você ganhou um Jogo da Vida! |
| 52 | **Yudi** | Infantil (1992) | `L` | `1$` | `1` | `combo` | Com **Priscilla** na mesa: +1 Sucesso e +3 pts/turno | Pleysteixo, pleysteixo! |
| 53 | **Castelo Rá-Tim-Bum** | Infantil (1994) | `L` | `3$` | `2` | `morning_bonus` | Em 06:00 Manhã: +1 Sucesso e +1 pt/turno | Bum bum bum, castelo Rá-Tim-Bum. |
| 54 | **Fernanda Montenegro** | Ator (1929) | `14` | `4$` | `3` | `boost_genre` | Ao entrar: repõe +3 cartas em Dramaturgia e +2 pts; +1 pt/turno se pilha >= 8 | *Lenda viva!* |
| 55 | **Wagner Moura** | Ator (1976) | `16` | `3$` | `2` | `night_bonus` | Em Noite, Nobre ou Madrugada: +1 Sucesso e +1 pt/turno | Gordo malparido! |
| 56 | **Tony Ramos** | Ator (1948) | `12` | `2$` | `2` | `cash` | +1$/turno na grade | Por isso, eu só compro carne Friboi™. |
| 57 | **Gretchen** | Músico (1959) | `18` | `1$` | `2` | `dado` | Ao entrar ou no Nobre: rola Dado (66% / 75% SBT); sucesso dá +2 Sucesso e +3 pts | *Rainha dos memes!* |
| 58 | **Supla** | Músico (1966) | `14` | `2$` | `2` | `piao` | Ao entrar ou no Nobre: gira Pião (1–6); >3 dá +2 Sucesso e +2 pts | Papito! |
| 59 | **Sandy & Junior** | Infantil (1999) | `L` | `2$` | `2` | `bonus_genre_count` | +1 pt/turno por cada outro show de Dramaturgia na sua grade | Outono é sempre igual... as folhas caem no quintal... |
| 60 | **Inês Brasil** | Celebridades (1969) | `18` | `1$` | `2` | `dado` | Ao entrar ou no Nobre: rola Dado (66% / 75% SBT); sucesso dá +2 Sucesso e +3 pts | Alô Alô, Graças a Deus! |
| 77 | **Suzana Vieira** | Ator (1942) | `14` | `3$` | `3` | `bonus_genre_count` | +1 pt/turno por cada outro show de Dramaturgia na sua grade | Eu não tenho paciência para uma pessoa que está começando. |
| 78 | **Lima Duarte** | Ator (1930) | `14` | `3$` | `2` | `boost_genre` | Ao entrar: repõe +2 cartas em Dramaturgia e +2 pts; +1 pt/turno se pilha >= 8 | Eu quero saber, quem foi que desenhou caralinhos voadores na parede do banheiro? |
| 79 | **Glória Pires** | Ator (1963) | `14` | `2$` | `2` | `copy_prev` | +1 pt/turno se houver atração no horário anterior | Não estou em condições de opinar. |
| 80 | **Lazaro Ramos** | Ator (1978) | `14` | `2$` | `2` | `draw` | Ao entrar: compra até 1 carta(s) e +3 pts | *Foguinho!* |
| 81 | **Cláudia Raia** | Ator (1966) | `14` | `2$` | `2` | `piao` | Ao entrar ou no Nobre: gira Pião (1–6); >3 dá +2 Sucesso e +2 pts | *Show de musical!* |
| 82 | **Miguel Falabella** | Ator (1956) | `L` | `2$` | `2` | `combo` | Com **Sai de Baixo** na mesa: +1 Sucesso e +2 pts/turno | Cala boca, Magda! |
| 83 | **Fábio Assunção** | Ator (1971) | `16` | `2$` | `2` | `night_bonus` | Em Noite, Nobre ou Madrugada: +1 Sucesso e +1 pt/turno | *Galã das 9!* |
| 84 | **Ivete Sangalo** | Jurado (1972) | `L` | `3$` | `2` | `cash` | +1$/turno na grade | Poeeeeeiraaa... |

### Auditório (20 cartas)

| # | Carta | Atributo / Ano | C.E. | Custo | Sucesso | Habilidade | Mecânica Exata | Lore / Flavor |
|---:|---|---|---|---:|---:|---|---|---|
| 37 | **Ana Maria Braga** | Apresentador (1949) | `L` | `2$` | `2` | `combo` | Com **Louro José** na mesa: +1 Sucesso e +2 pts/turno | Hmmmmmm. |
| 38 | **Cid Moreira** | Apresentador (1927) | `L` | `3$` | `2` | `combo` | Com **Mister M** na mesa: +1 Sucesso e +2 pts/turno | Jabulaaaani... |
| 39 | **Mister M** | Celebridades (1956) | `L` | `2$` | `2` | `combo` | Com **Cid Moreira** na mesa: +1 Sucesso e +2 pts/turno | ... |
| 40 | **Ratinho** | Apresentador (1956) | `12` | `2$` | `2` | `combo` | Com **Xaropinho** na mesa: +1 Sucesso e +2 pts/turno | Teste de DNA, parabéns, você é o pai! |
| 41 | **Marcos Mion** | Apresentador (1979) | `14` | `2$` | `2` | `combo` | Com **Mionzinho** na mesa: +1 Sucesso e +2 pts/turno | Tá loco! |
| 42 | **Gugu Liberato** | Apresentador (1959) | `14` | `3$` | `2` | `piao` | Ao entrar ou no Nobre: gira Pião (1–6); >3 dá +2 Sucesso e +2 pts | Domingoooo? |
| 43 | **Hebe Camargo** | Apresentador (1929) | `L` | `2$` | `2` | `boost_genre` | Ao entrar: repõe +2 cartas em Auditório e +2 pts; +1 pt/turno se pilha >= 8 | Que gracinha! |
| 44 | **Jô Soares** | Apresentador (1938) | `12` | `3$` | `2` | `night_bonus` | Em Noite, Nobre ou Madrugada: +1 Sucesso e +1 pt/turno | Beijo do Gordo! |
| 45 | **Datena** | Apresentador (1957) | `18` | `2$` | `2` | `polemico` | Ao entrar: -2 na maior pilha; +1 pt/turno | Comandante Hamilton, eu quero iBagens! |
| 46 | **Chacrinha** | Jurado (1917) | `16` | `2$` | `2` | `cash` | +1$/turno na grade | *Quem não se comunica se trumbica!* |
| 47 | **Erick Jacquin** | Jurado (1964) | `L` | `2$` | `2` | `combo` | Com **Paola Carosella** na mesa: +1 Sucesso e +2 pts/turno | Falta tompêro! |
| 48 | **Paola Carosella** | Jurado (1972) | `L` | `2$` | `2` | `combo` | Com **Erick Jacquin** na mesa: +1 Sucesso e +2 pts/turno | *MasterChef!* |
| 85 | **Celso Portiolli** | Apresentador (1967) | `L` | `2$` | `2` | `piao` | Ao entrar ou no Nobre: gira Pião (1–6); >3 dá +2 Sucesso e +2 pts | Passa ou repassa? |
| 86 | **Luciano Huck** | Apresentador (1971) | `12` | `3$` | `2` | `steal_cash` | Ao entrar: rouba 1$ do rival mais rico e +2 pts; +1 pt/turno depois | Loucura, loucura, loucura! |
| 87 | **Rodrigo Faro** | Apresentador (1973) | `L` | `2$` | `2` | `dado` | Ao entrar ou no Nobre: rola Dado (66% / 75% SBT); sucesso dá +2 Sucesso e +3 pts | *Dança Gatinho!* |
| 88 | **Raul Gil** | Apresentador (1938) | `L` | `2$` | `2` | `bonus_genre_count` | +1 pt/turno por cada outro show de Auditório na sua grade | Pegue o seu banquinho, e saia de mansinho... |
| 89 | **Serginho Groisman** | Apresentador (1950) | `16` | `2$` | `2` | `night_bonus` | Em Noite, Nobre ou Madrugada: +1 Sucesso e +1 pt/turno | Fala, garoto! |
| 90 | **Henrique Fogaça** | Jurado (1974) | `L` | `2$` | `2` | `combo` | Com **Erick Jacquin** na mesa: +1 Sucesso e +2 pts/turno | *MasterChef!* |
| 91 | **Sônia Abrão** | Celebridades (1958) | `14` | `2$` | `2` | `drain_top` | Ao entrar: -3 na maior pilha e +3 pts; +1 pt/turno | *A Tarde é Sua!* |
| 92 | **Liminha** | Celebridades (1965) | `L` | `1$` | `1` | `draw` | Ao entrar: compra até 1 carta(s) e +3 pts | Uba Uba Uba Ê! |

### Humor & Infantil (20 cartas)

| # | Carta | Atributo / Ano | C.E. | Custo | Sucesso | Habilidade | Mecânica Exata | Lore / Flavor |
|---:|---|---|---|---:|---:|---|---|---|
| 1 | **A Grande Família** | Humor (2001) | `14` | `3$` | `2` | `draw` | Ao entrar: compra até 2 carta(s) e +3 pts | Essa família é muito unida, e também muito ouriçada, pan pan pan pan. |
| 2 | **A Praça é Nossa** | Humor (1987) | `16` | `2$` | `2` | `combo` | Com **Chaves** na mesa: +1 Sucesso e +2 pts/turno | Ela é muito nossa. |
| 3 | **Chaves** | Humor (1971) | `L` | `1$` | `2` | `cash` | +1$/turno na grade | Isso, isso, isso, isso! |
| 4 | **Os Trapalhões** | Humor (1969) | `16` | `3$` | `2` | `boost_genre` | Ao entrar: repõe +2 cartas em Humor & Infantil e +2 pts; +1 pt/turno se pilha >= 8 | Ô da poltrona! |
| 5 | **Chico Anysio** | Humor (1931) | `12` | `3$` | `2` | `bonus_genre_count` | +1 pt/turno por cada outro show de Humor & Infantil na sua grade | *Humor (1931)* |
| 6 | **Casseta e Planeta** | Humor (1993) | `16` | `2$` | `2` | `drain_top` | Ao entrar: -3 na maior pilha e +3 pts; +1 pt/turno | *Zoa a concorrência!* |
| 7 | **Choque de Cultura** | Humor (2016) | `14` | `2$` | `2` | `steal_cash` | Ao entrar: rouba 1$ do rival mais rico e +2 pts; +1 pt/turno depois | Achou que não iria ter carta do Choque de Cultura? Achou errado otário. |
| 8 | **Hermes & Renato** | Humor (2000) | `16` | `3$` | `3` | `polemico` | Ao entrar: -2 na maior pilha; +1 pt/turno | PUTA QUE O PARIU! |
| 9 | **Mionzinho** | Humor (1984) | `12` | `1$` | `1` | `combo` | Com **Marcos Mion** na mesa: +1 Sucesso e +3 pts/turno | ... |
| 10 | **Nazaré** | Personagem (1947) | `14` | `2$` | `2` | `steal_cash` | Ao entrar: rouba 1$ do rival mais rico e +2 pts; +1 pt/turno depois | *Personagem (1947)* |
| 11 | **Pedro & Bino** | Personagem (1979) | `14` | `2$` | `2` | `shield` | Protege seu caixa contra roubos e +1 pt/turno | É uma cilada, Bino! |
| 12 | **Tom Cavalcanti** | Humor (1962) | `14` | `2$` | `2` | `copy_prev` | +1 pt/turno se houver atração no horário anterior | *Humor (1962)* |
| 93 | **Carlos Alberto de Nóbrega** | Humor (1936) | `L` | `2$` | `2` | `combo` | Com **A Praça é Nossa** na mesa: +1 Sucesso e +2 pts/turno | Haaaa haa ha. |
| 94 | **Dercy Gonçalves** | Humor (1907) | `18` | `2$` | `2` | `polemico` | Ao entrar: -2 na maior pilha; +1 pt/turno | VÁ PRA PUTA QUE O PARIU, PORRA. |
| 95 | **Sai de Baixo** | Humor (1996) | `16` | `2$` | `2` | `combo` | Com **Miguel Falabella** na mesa: +1 Sucesso e +2 pts/turno | A família do Largo do Arouche. |
| 96 | **Sérgio Malandro** | Humor (1955) | `16` | `2$` | `2` | `dado` | Ao entrar ou no Nobre: rola Dado (66% / 75% SBT); sucesso dá +2 Sucesso e +3 pts | Glu Glu, Raaá! |
| 97 | **Tiririca** | Humor (1965) | `12` | `1$` | `1` | `cash` | +2$ ao entrar; +1$/turno na grade | Abestado! |
| 98 | **Boça** | Personagem (1980) | `16` | `2$` | `2` | `bonus_genre_count` | +1 pt/turno por cada outro show de Humor & Infantil na sua grade | Puta mundo injusto meo. |
| 99 | **Eliana** | Infantil (1973) | `L` | `2$` | `2` | `morning_bonus` | Em 06:00 Manhã: +1 Sucesso e +1 pt/turno | Eles se saúdam, e se vão! |
| 100 | **Maísa** | Infantil (2002) | `L` | `1$` | `1` | `draw` | Ao entrar: compra até 1 carta(s) e +3 pts | É peruca Silvio Santos! |
