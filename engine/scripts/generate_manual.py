"""Generate an always-in-sync MANUAL.md directly from the live v2 catalog, models, and cards."""
from __future__ import annotations

import sys
from pathlib import Path

ENGINE_ROOT = Path(__file__).resolve().parent.parent
if str(ENGINE_ROOT) not in sys.path:
    sys.path.insert(0, str(ENGINE_ROOT))

from ce_engine import (
    ABILITY_CATEGORIES,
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
    TIMESLOT_GROUPS,
    TV_EVENTS,
    card_param,
)

ABILITY_DESC_GUIDE: list[tuple[str, str, str]] = [
    (a["id"], a["name"], a["desc"]) for a in ABILITY_METADATA
]


def short_ability(card) -> str:
    ab = card.ability_type
    p = card.ability_param or {}
    if ab == "combo":
        cb = int(card_param(card, "combo_bonus", 14))
        sb = int(card_param(card, "solo_bonus", 2))
        return f"Combo com **{p.get('partner', '?')}** (+{sb} solo / +{cb} combo)"
    if ab == "evergreen":
        pt = int(card_param(card, "per_turn", 2))
        ms = int(card_param(card, "max_streak", 4))
        return f"Clássico (+{pt} IBOPE/rd no ar, máx +{pt * ms}; sem fadiga)"
    if ab == "steal_share":
        st = int(card_param(card, "steal_per_rival", 2))
        bb = int(card_param(card, "audience_bonus", 2))
        return f"Guerra (+{bb} e rouba {st} IBOPE/rival no horário)"
    if ab == "prev_slot_bonus":
        bb = int(card_param(card, "audience_bonus", 7))
        hb = int(card_param(card, "high_bonus", 0))
        return f"Carona (+{bb}/+{hb} IBOPE pelo horário anterior)" if hb > 0 else f"Carona (+{bb} IBOPE se houver atração anterior)"
    if ab == "timeslot_bonus":
        ts = str(card_param(card, "timeslot", "noite_nobre_madrugada"))
        ts_lbl = TIMESLOT_GROUPS.get(ts, {}).get("label", ts)
        bb = int(card_param(card, "audience_bonus", 8))
        return f"+{bb} IBOPE em **{ts_lbl}**"
    if ab == "break_contract":
        bb = int(card_param(card, "break_bonus", 14))
        return f"Estreia: quebra contrato de Aluguel (+{bb} IBOPE na estreia)"
    if ab == "merchan":
        bc = int(card_param(card, "base_cash", 1))
        hc = int(card_param(card, "high_cash", 2))
        thr = int(card_param(card, "demand_threshold", 8))
        return f"Merchan (+{bc} ou +{hc} caixa/rd se baralho ≥ {thr})"
    if ab == "sabotage_rival_genre":
        bb = int(card_param(card, "audience_bonus", 6))
        dr = int(card_param(card, "drain_amount", 1))
        return f"Derrubar (+{bb} IBOPE/rd e -{dr} carta rival no horário)"
    if ab == "piao":
        thr = int(card_param(card, "threshold", 3))
        wb = int(card_param(card, "win_bonus", 11))
        mb = int(card_param(card, "miss_bonus", 3))
        disc = " + rivais descartam 1 carta" if bool(card_param(card, "discard_rivals", False)) else ""
        return f"Pião (>{thr}): +{wb} IBOPE{disc} (+{mb} erro)"
    if ab == "dado":
        thr = int(card_param(card, "win_threshold", 3))
        wb = int(card_param(card, "win_bonus", 9))
        mb = int(card_param(card, "miss_bonus", 0))
        disc = " + maior mão rival descarta 1" if bool(card_param(card, "discard_rival", False)) else ""
        err_s = f" (+{mb} erro)" if mb > 0 else ""
        return f"Dado (≥{thr}): +{wb} IBOPE{disc}{err_s}"
    if ab == "cash":
        cg = int(card_param(card, "cash_gain", 1))
        return f"Patrocínio (+{cg} caixa/rd)"
    if ab == "steal_cash":
        sa = int(card_param(card, "steal_amount", 3))
        return f"Estreia: rouba até {sa} caixa do rival mais rico"
    if ab == "shield":
        bb = int(card_param(card, "audience_bonus", 4))
        return f"Blindagem (protege caixa/mão/IBOPE) e +{bb} IBOPE/rd"
    if ab == "boost_genre":
        g = GENRE_META[GenreId(p.get("genre", card.genre.value))]["short"]
        add_n = int(card_param(card, "add_cards", 3))
        return f"Estreia: +{add_n} cartas em {g}"
    if ab == "drain_top":
        dr = int(card_param(card, "drain_amount", 3))
        return f"Estreia: -{dr} cartas do maior baralho"
    if ab == "draw":
        cnt = int(card_param(card, "count", 2))
        return f"Estreia: compra +{cnt} carta(s)"
    if ab == "all_draw":
        da = int(card_param(card, "draw_all", 1))
        ec = int(card_param(card, "entry_cash", 3))
        return f"Estreia: todos +{da} carta(s) e você +{ec} caixa"
    if ab == "bonus_genre_count":
        g = GENRE_META[GenreId(p.get("genre", card.genre.value))]["short"]
        bp = int(card_param(card, "bonus_per_other", 7))
        return f"+{bp} IBOPE por outra atração de {g} na grade"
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
    lines.append("## 8. Glossário de Habilidades das Cartas (por Subtipo)")
    for cat_id in ("on_run", "debut", "slot_passive", "partner_passive"):
        cat = ABILITY_CATEGORIES[cat_id]
        cat_abs = [a for a in ABILITY_METADATA if a.get("category", "on_run") == cat_id]
        lines.append("")
        lines.append(f"### {cat['name']} ({len(cat_abs)} habilidades) — *{cat['desc']}*")
        lines.append("| Código | Nome | Efeito Mecânico |")
        lines.append("|---|---|---|")
        for a in cat_abs:
            lines.append(f"| `{a['id']}` | **{a['name']}** | {a['desc']} |")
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
