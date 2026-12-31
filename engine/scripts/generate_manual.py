"""Generate an always-in-sync MANUAL.md directly from the live v2 catalog, models, and cards."""
from __future__ import annotations

import sys
from pathlib import Path

ENGINE_ROOT = Path(__file__).resolve().parent.parent
if str(ENGINE_ROOT) not in sys.path:
    sys.path.insert(0, str(ENGINE_ROOT))

from ce_engine import (
    ABILITY_METADATA,
    ALL_CARDS,
    BROADCASTERS,
    GENRE_META,
    GenreId,
    INDEPENDENT_SHOWS,
    INITIAL_STACK_CARDS,
    INTERN_CARDS,
    MAX_STACK_CARDS,
    SLOT_META,
    SLOT_ORDER,
    TV_EVENTS,
)

ABILITY_DESC_GUIDE: list[tuple[str, str, str]] = [
    (a["id"], a["name"], a["desc"]) for a in ABILITY_METADATA
]


def short_ability(card) -> str:
    ab = card.ability_type
    p = card.ability_param or {}
    if ab == "combo":
        return f"Combo com **{p.get('partner', '?')}** (+3 solo / +14 combo)"
    if ab == "evergreen":
        return "Clássico Imortal (+2 IBOPE/rd no ar, máx +8; sem fadiga)"
    if ab == "steal_share":
        return "Guerra de Audiência (+2 e rouba 2 IBOPE/rival no horário)"
    if ab == "lead_in":
        return "Espera de Audiência (+5/+8 IBOPE pelo horário anterior)"
    if ab == "break_contract":
        return "Quebra de Contrato (+6/rd; +12 ao quebrar contrato)"
    if ab == "merchan":
        return "Merchan ao Vivo (+1 ou +2 caixa/rd)"
    if ab == "sabotage_rival_genre":
        return "Derrubar Concorrente (+6 IBOPE/rd e -1 carta rival no horário)"
    if ab == "piao_discard":
        return "Pião (toda rd, 5–6): +12 IBOPE e rivais descartam 1 carta (+2 erro)"
    if ab == "dado_discard":
        return "Dado (toda rd, 5–6): +14 IBOPE e maior mão rival descarta 1 carta (+3 erro)"
    if ab == "piao":
        return "Pião (toda rd, >3): +11/+13 IBOPE (+3 erro)"
    if ab == "dado":
        return "Dado (toda rd): +8/+10 IBOPE"
    if ab == "cash":
        return "+2 caixa entrada, +1 caixa e +3 IBOPE/rd" if card.base_success <= 3 else "+1 caixa e +3 IBOPE/rd"
    if ab == "steal_cash":
        return "Entrada: rouba até 2 caixa; +6 IBOPE/rd"
    if ab == "shield":
        return "Blindagem (protege caixa/mão/IBOPE) e +4 IBOPE/rd"
    if ab == "boost_genre":
        g = GENRE_META[GenreId(p.get("genre", card.genre.value))]["short"]
        d = int(p.get("delta", 1)) + 1
        return f"Entrada: +{d} em {g}; na grade: +1 se <8 e +5 IBOPE se ≥7"
    if ab == "drain_top":
        return "Entrada: -3 cartas do maior baralho"
    if ab == "polemico":
        return "Entrada: -2 cartas do maior baralho; +6 IBOPE/rd"
    if ab == "draw":
        return f"Entrada: +{p.get('count', 1)} carta(s); +4 IBOPE/rd"
    if ab == "all_draw":
        return "Entrada: todos +1 carta, você +3 caixa; +4 IBOPE/rd"
    if ab == "bonus_genre_count":
        return "+7 IBOPE por outra atração do mesmo gênero na grade"
    if ab == "copy_prev":
        return "+9 IBOPE se o horário anterior tiver atração"
    if ab == "night_bonus":
        return "+8 IBOPE em Noite, Nobre ou Madrugada"
    if ab == "morning_bonus":
        return "+8 IBOPE em Manhã ou Tarde"
    return ab


def build_manual() -> str:
    lines: list[str] = []
    lines.append("# Classificação Etária Pocket — Manual Completo (v2)")
    lines.append("")
    lines.append(
        f"Manual oficial e sempre sincronizado com o código do jogo (**2 a 6 emissoras**, **10 rodadas simultâneas**, **100 cartas reais**, **{len(BROADCASTERS)} emissoras**, **{len(INDEPENDENT_SHOWS)} Produções Independentes** e **{len(TV_EVENTS)} Eventos de TV**)."
    )
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append("## 1. Objetivo e Preparação")
    lines.append("- **Objetivo:** Acumular o maior total de **pontos de IBOPE** ao longo de **10 rodadas**. Não há bônus separado de fim de jogo — cada rodada apura a audiência real dos 5 horários e soma ao placar.")
    lines.append("- **Grade Inicial:** Todas as emissoras começam com os **5 horários ocupados por Intervalos Comerciais** básicos (cada comercial gera `+1` dinheiro por rodada e audiência mínima).")
    lines.append("- **Mão Inicial:** Cada jogador começa com **3 cartas** compradas aleatoriamente dos baralhos de demanda. **A mão não tem limite de cartas.**")
    lines.append("- **Caixa Inicial:** Varia de **4 a 6 dinheiro** conforme a emissora escolhida (para balanceamento assimétrico).")
    lines.append(f"- **Baralhos Físicos de Demanda:** As **100 cartas reais** dividem-se em 5 gêneros (20 por gênero). Cada baralho começa com **{INITIAL_STACK_CARDS} cartas** visíveis (máximo **{MAX_STACK_CARDS}**) e **10 cartas na reserva** fora da mesa.")
    lines.append("- **Controle Remoto (Prioridade):** Gira em sentido horário a cada rodada e define a ordem determinística de desempate em compras, eventos e habilidades.")
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append("## 2. Estrutura de Cada Rodada (Turnos Simultâneos)")
    lines.append("1. **Evento da Rodada:** Revela 1 evento do baralho de **23 Eventos** (sem repetir na mesma partida). Aplica alterações imediatas nos baralhos, caixa ou descartes de mão. Exige toque/clique para continuar.")
    lines.append("2. **Fase 1 — Contratação Grátis:** Todos escolhem simultaneamente **1 dos 5 Baralhos de Demanda** para contratar 1 talento grátis para a mão. Comprar de um baralho reduz a demanda daquele gênero em `-1`. Se o baralho estiver vazio (ou acabar durante o desempate pelo Controle Remoto), o jogador recebe um **Estagiário / Influencer** daquele gênero sem mexer no baralho.")
    lines.append("   - **Devolver Carta da Mão ao Baralho (Descarte Estratégico):** Durante a Fase 1 ou Fase 2 (antes de confirmar sua jogada), você pode devolver qualquer carta real da sua mão de volta para o baralho do gênero dela (o baralho é embaralhado e ganha `+1` demanda, até o limite de 12). Porém, **se você contratar do mesmo baralho para o qual devolveu uma carta**, receberá um **Estagiário / Influencer** e a demanda desse baralho **não será reduzida**.")
    lines.append("3. **Fase 2 — Programação (1 Ação + Trunfo opcional 1x/jogo):**")
    lines.append("   - **Colocar Atração no Ar:** Pague o custo em dinheiro e encaixe 1 carta da mão em um horário compatível com a Classificação Etária e sem contrato ativo (salvo cartas de *Quebra de Contrato*). Se já havia uma atração real naquele horário, **ela volta embaralhada para seu baralho de demanda** (até o máximo de 12; excesso vai à reserva).")
    lines.append("   - **Alugar Horário (Produção Independente):** Escolha 1 de **2 propostas sorteadas** na rodada e encaixe em um horário sem contrato ativo. Paga dinheiro na assinatura (horários mais nobres pagam mais!) e renda/efeito por turno, mas **trava o horário em contrato por 2 ou 3 rodadas**.")
    lines.append("   - **Manter Grade:** Roda a programação atual sem baixar carta nem alugar horário, sofrendo **fadiga de reprise (-4 de audiência por atração nesta rodada)** — imune para a **TV Cultura**, cartas **Clássico Imortal** e evento *Vale a Pena Ver de Novo*.")
    lines.append("4. **Fase 3 — Rodar Programação & Apuração do IBOPE (Teto de 100):**")
    lines.append("   - Comerciais, Produções Independentes e atrações geram caixa e disparam habilidades recorrentes (incluindo *Pião*, *Dado*, *Combos*, *Guerra de Audiência* e manipulação de baralhos).")
    lines.append("   - A audiência é apurada **horário por horário**, respeitando o teto de cada faixa (total padrão **100 pontos** por rodada). No início do jogo, com muitos comerciais, a maioria das TVs fica desligada; nas rodadas finais, as grades completas disputam o bolo próximo de 100 em *share* proporcional.")
    lines.append("   - Contratos ativos perdem `-1` rodada restante. O resumo da rodada mostra o share, o placar acumulado e a disputa em cada um dos 5 horários.")
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append("## 3. Os 5 Horários, Classificação Etária e Popularidade das Faixas")
    lines.append("Na interface padrão do jogo, os tetos numéricos de cada faixa ficam ocultos e aparecem como **níveis de popularidade** (*Muito Baixa*, *Baixa*, *Normal*, *Muito Popular*, *Audiência Recorde*). No **Modo Desenvolvedor / Raio-X** (`?dev=1`, 5 toques rápidos no número da rodada ou `Shift+D`), os tetos, multiplicadores e fórmulas completas de IBOPE são exibidos ao vivo.")
    lines.append("")
    lines.append("| Horário | Faixa | C.E. Máxima | Popularidade Padrão | Teto Interno | Bônus ao Alugar Horário |")
    lines.append("|---|---|---:|---|---:|---:|")
    tcs = {"manha": "06:00", "tarde": "13:00", "noite": "19:00", "horario_nobre": "21:00", "madrugada": "00:00"}
    pops = {"manha": "Baixa", "tarde": "Normal", "noite": "Normal", "horario_nobre": "Muito Popular", "madrugada": "Baixa"}
    for sl in SLOT_ORDER:
        m = SLOT_META[sl]
        lines.append(
            f"| **{m['name']}** | `{tcs[sl.value]}` | `{m['max_age_label']}` | {pops[sl.value]} | **{m['ibope_cap']}** | `+{m['rent_bonus']}` caixa |"
        )
    lines.append("| **Total por Rodada** | — | — | — | **100** | — |")
    lines.append("")
    lines.append("### Categorias de Demanda dos Baralhos de Audiência")
    lines.append("Na interface, a demanda de cada gênero aparece em 5 categorias (**Muito Baixa** a **Popular**). Internamente, cada atração multiplica sua **Audiência Base (`2` a `8`)** pelo fator correspondente:")
    lines.append("")
    lines.append("| Cartas no Baralho | Categoria na Interface | Multiplicador Interno |")
    lines.append("|---:|---|---:|")
    lines.append("| `0 – 2` cartas | **Muito Baixa** | `×1` |")
    lines.append("| `3 – 5` cartas | **Baixa** | `×2` |")
    lines.append("| `6 – 8` cartas | **Normal** | `×3` |")
    lines.append("| `9 – 11` cartas | **Alta** | `×4` |")
    lines.append("| `12` cartas (lotada) | **Popular** | `×5` |")
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append(f"## 4. As {len(BROADCASTERS)} Emissoras")
    lines.append("| Emissora | Campeão | Caixa Inicial | Passiva | Trunfo (1x por partida) |")
    lines.append("|---|---|---:|---|---|")
    for b in BROADCASTERS.values():
        lines.append(
            f"| **{b.name}** | {b.champion} | `{b.starting_cash}` | **{b.passive_title}:** {b.passive_desc} | **{b.trump_name}:** {b.trump_desc} |"
        )
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append(f"## 5. Produções Independentes — Alugar Horário ({len(INDEPENDENT_SHOWS)} Propostas)")
    lines.append("| Programa | Contrato | Assinatura | Por Turno | Efeito |")
    lines.append("|---|---:|---:|---:|---|")
    for ind in INDEPENDENT_SHOWS.values():
        lines.append(
            f"| **{ind.name}** | {ind.contract_turns} rd | `+{ind.upfront_cash}` (+horário) | `+{ind.per_turn_cash}` | {ind.desc} |"
        )
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append("## 6. Estagiários / Influencers (Baralho Vazio)")
    lines.append("Entregues automaticamente quando o baralho escolhido na Fase 1 está vazio (sem alterar baralhos; saem de jogo ao serem substituídos). Todos têm **C.E. `L`**, **Custo `1`** e **Audiência Base `1`**.")
    lines.append("")
    lines.append("| Gênero | Carta | Lore |")
    lines.append("|---|---|---|")
    for g in GenreId:
        ic = INTERN_CARDS[g]
        lines.append(f"| {GENRE_META[g]['name']} | **{ic.name}** | *{ic.lore}* |")
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append(f"## 7. Baralho de Eventos de TV ({len(TV_EVENTS)} Eventos — 10 por partida)")
    lines.append("| Evento | Rodada Mín. | Efeito |")
    lines.append("|---|---:|---|")
    for ev in TV_EVENTS:
        lines.append(f"| **{ev['title']}** | {ev.get('min_turn', 1)} | {ev['desc']} |")
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append("## 8. Glossário de Habilidades das Cartas")
    lines.append("| Código | Nome | Efeito Mecânico |")
    lines.append("|---|---|---|")
    for code, title, desc in ABILITY_DESC_GUIDE:
        lines.append(f"| `{code}` | **{title}** | {desc} |")
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append(f"## 9. Catálogo Completo das {len(ALL_CARDS)} Cartas")
    for g in GenreId:
        g_cards = [c for c in ALL_CARDS if c.genre == g]
        g_cards.sort(key=lambda c: (-c.base_success, c.cost, c.name))
        lines.append("")
        lines.append(f"### {GENRE_META[g]['name']} ({len(g_cards)} cartas)")
        lines.append("| ID | Atração | C.E. | Custo | Base | Habilidade | Lore |")
        lines.append("|---:|---|---:|---:|---:|---|---|")
        for c in g_cards:
            lore = (c.lore or "").replace("\n", " ").replace("|", "/")
            lines.append(
                f"| {c.id} | **{c.name}** | `{c.age.value}` | `{c.cost}` | `{c.base_success}` | {short_ability(c)} | *{lore}* |"
            )

    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    out = ENGINE_ROOT.parent / "MANUAL.md"
    out.write_text(build_manual(), encoding="utf-8")
    print(f"GENERATED {out} ({out.stat().st_size} bytes, {len(ALL_CARDS)} cards, {len(BROADCASTERS)} broadcasters, {len(TV_EVENTS)} events)")
