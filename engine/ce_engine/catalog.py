from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .models import AgeRating, BroadcasterSpec, Card, GenreId, IndependentShow

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

GENRE_META: dict[GenreId, dict[str, str]] = {
    GenreId.JORNALISMO: {
        "id": "jornalismo",
        "name": "Jornalismo",
        "short": "Jornal",
        "icon": "genre_jornalismo",
        "color": "#3b82f6",
    },
    GenreId.ESPORTES: {
        "id": "esportes",
        "name": "Esportes",
        "short": "Esporte",
        "icon": "genre_esportes",
        "color": "#10b981",
    },
    GenreId.DRAMATURGIA: {
        "id": "dramaturgia",
        "name": "Dramaturgia",
        "short": "Drama",
        "icon": "genre_dramaturgia",
        "color": "#8b5cf6",
    },
    GenreId.AUDITORIO: {
        "id": "auditorio",
        "name": "Auditório",
        "short": "Audit.",
        "icon": "genre_auditorio",
        "color": "#ec4899",
    },
    GenreId.INFANTIL: {
        "id": "infantil",
        "name": "Humor & Infantil",
        "short": "Humor",
        "icon": "genre_infantil",
        "color": "#f59e0b",
    },
}

LEGACY_GENRE_MAP: dict[str, GenreId] = {
    "jornalismo": GenreId.JORNALISMO,
    "esporte": GenreId.ESPORTES,
    "esportes": GenreId.ESPORTES,
    "novela_show": GenreId.DRAMATURGIA,
    "dramaturgia": GenreId.DRAMATURGIA,
    "entretenimento": GenreId.AUDITORIO,
    "auditorio": GenreId.AUDITORIO,
    "humor": GenreId.INFANTIL,
    "infantil": GenreId.INFANTIL,
}

def load_abilities() -> list[dict[str, Any]]:
    """Load tunable card ability definitions & numeric parameters from `engine/data/abilities.json`."""
    path = DATA_DIR / "abilities.json"
    if not path.is_file():
        return []
    return json.loads(path.read_text(encoding="utf-8"))


ABILITY_METADATA: list[dict[str, Any]] = load_abilities()
ABILITY_CONFIG: dict[str, dict[str, Any]] = {a["id"]: a for a in ABILITY_METADATA}


def ab_val(ab_id: str, key: str, default: int) -> int:
    """Read a configured integer parameter for an ability from `abilities.json`."""
    cfg = ABILITY_CONFIG.get(ab_id)
    if not cfg:
        return default
    vals = cfg.get("values") or {}
    if key not in vals:
        return default
    return int(vals[key])

# ---------------- 7 Brazilian TV Broadcasters ----------------
BROADCASTERS: dict[str, BroadcasterSpec] = {
    "globo": BroadcasterSpec(
        id="globo",
        name="Globo",
        champion="Faustão",
        logo="assets/emissoras/logo02globo.png",
        champion_img="assets/emissoras/ch_faustao.jpg",
        color="#0ea5e9",
        starting_cash=6,
        passive_title="Padrão Globo",
        passive_desc="Sua atração no Horário Nobre ganha +7 de audiência toda rodada.",
        passive_badge="Nobre +7",
        trump_name="Plantão Urgente",
        trump_desc="1x/jogo: Repõe +3 cartas em uma pilha de gênero e dá +6 de audiência às suas atrações desse gênero nesta rodada.",
        trump_badge="+3 Dem / Boost",
    ),
    "sbt": BroadcasterSpec(
        id="sbt",
        name="SBT",
        champion="Silvio Santos",
        logo="assets/emissoras/logo05sbt.png",
        champion_img="assets/emissoras/ch_silvio.jpg",
        color="#eab308",
        starting_cash=5,
        passive_title="Quem Quer Dinheiro?",
        passive_desc="1º comercial rende +1 dinheiro extra; atrações de Auditório ganham +1 de audiência; sorte ampliada em Pião e Dado.",
        passive_badge="Caixa / Audit.+1 / Pião",
        trump_name="Aviãozinho",
        trump_desc="1x/jogo: Ganhe +6 dinheiro imediatamente e +8 de audiência em Auditório/Humor nesta rodada.",
        trump_badge="+6 Caixa",
    ),
    "record": BroadcasterSpec(
        id="record",
        name="Record",
        champion="Xuxa",
        logo="assets/emissoras/logo04record.png",
        champion_img="assets/emissoras/ch04xuxa.jpg",
        color="#ef4444",
        starting_cash=5,
        passive_title="Só Para Baixinhos",
        passive_desc="Dramaturgia e Humor custam -1 dinheiro; atrações C.E. Livre ganham +3 de audiência.",
        passive_badge="-1 Custo / L +3",
        trump_name="Nave da Xuxa",
        trump_desc="1x/jogo: Ignora a Classificação Etária nesta rodada, ganha +2 dinheiro e a atração baixada ganha +14 de audiência.",
        trump_badge="C.E. Livre +14",
    ),
    "band": BroadcasterSpec(
        id="band",
        name="Band",
        champion="Ana Paula Padrão",
        logo="assets/emissoras/logo01band.png",
        champion_img="assets/emissoras/ch_ana.jpg",
        color="#22c55e",
        starting_cash=5,
        passive_title="Faltam 10 Segundos!",
        passive_desc="Atração na Madrugada gera +1 dinheiro e +4 de audiência toda rodada (+7 nos turnos 7–10).",
        passive_badge="Madrug. +Caixa/IBOPE",
        trump_name="Cine Band Privê",
        trump_desc="1x/jogo: Dobra a audiência da sua Madrugada nesta rodada e rende +3 dinheiro.",
        trump_badge="2x Madrug. +3",
    ),
    "mtv": BroadcasterSpec(
        id="mtv",
        name="MTV",
        champion="João Gordo",
        logo="assets/emissoras/logo03mtv.png",
        champion_img="assets/emissoras/ch_gordo.jpg",
        color="#a855f7",
        starting_cash=5,
        passive_title="Quebrou Minha Mesa!",
        passive_desc="Atrações C.E. 16 ou 18 ganham +7 de audiência toda rodada (C.E. 14 ganha +3).",
        passive_badge="14/16/18 +3/+7",
        trump_name="Sabotagem",
        trump_desc="1x/jogo: Retira -4 cartas da pilha de gênero escolhida e dá +8 de audiência para suas atrações 16/18 na rodada.",
        trump_badge="-4 Demanda",
    ),
    "cultura": BroadcasterSpec(
        id="cultura",
        name="TV Cultura",
        champion="Castelo Rá-Tim-Bum",
        logo="assets/emissoras/logo06cultura.svg",
        champion_img="assets/emissoras/ch_castelo.jpg",
        color="#0d9488",
        starting_cash=4,
        passive_title="Acervo Clássico",
        passive_desc="Imune à fadiga ao Manter Grade; atrações C.E. Livre ou Jornalismo ganham +3 de audiência na Manhã e Tarde.",
        passive_badge="Sem Fadiga / Manhã-Tarde",
        trump_name="Roda Viva Especial",
        trump_desc="1x/jogo: Repõe +2 cartas em duas pilhas de demanda e dá +12 de audiência à sua melhor atração de Manhã ou Tarde.",
        trump_badge="+2/+2 Dem / 2x",
    ),
    "redetv": BroadcasterSpec(
        id="redetv",
        name="RedeTV!",
        champion="João Kléber",
        logo="assets/emissoras/logo07redetv.svg",
        champion_img="assets/emissoras/ch_joaokleber.jpg",
        color="#dc2626",
        starting_cash=5,
        passive_title="Para, Para, Para!",
        passive_desc="Ao Alugar Horário, ganha +2 dinheiro extra, contrato dura -1 rodada e Produções Independentes geram +12 de audiência!",
        passive_badge="Aluguel +2/+12 / -1 Rd",
        trump_name="Teste de Fidelidade",
        trump_desc="1x/jogo: Rouba 12 de audiência de cada rival no horário da sua maior C.E. e ganha +3 dinheiro.",
        trump_badge="Rouba 12 +3",
    ),
}

# ---------------- 8 Independent Shows (Alugar Horário / Produção Independente) ----------------
INDEPENDENT_SHOWS: dict[str, IndependentShow] = {
    "show_da_fe": IndependentShow(
        id="show_da_fe",
        name="Show da Fé",
        tagline="Fé e faturamento garantido na grade",
        contract_turns=3,
        upfront_cash=1,
        per_turn_cash=2,
        effect_type="prime_recurring",
        desc="Contrato de 3 rodadas. Rende +2 dinheiro por turno (+3 na Noite, Horário Nobre ou Madrugada).",
        icon="commercials",
        accent="#eab308",
    ),
    "tapete_persa": IndependentShow(
        id="tapete_persa",
        name="Feirão de Tapetes Persas",
        tagline="Última semana! Queima total de estoque!",
        contract_turns=2,
        upfront_cash=4,
        per_turn_cash=1,
        effect_type="big_upfront",
        desc="Contrato de 2 rodadas. Paga +4 dinheiro na assinatura (+ bônus do horário) e +1 dinheiro por turno.",
        icon="cash",
        accent="#d97706",
    ),
    "quiz_0900": IndependentShow(
        id="quiz_0900",
        name="Ligue Já! Quiz 0900",
        tagline="Qual fruta tem 4 letras? R$ 4,99/min!",
        contract_turns=2,
        upfront_cash=2,
        per_turn_cash=1,
        effect_type="rival_tax",
        desc="Contrato de 2 rodadas. Paga +2 na assinatura (+ bônus do horário) e fatura +1 dinheiro extra por rival passando atração neste horário.",
        icon="steal",
        accent="#ec4899",
    ),
    "polishop": IndependentShow(
        id="polishop",
        name="Polishop — Grill Elétrico",
        tagline="Mas espera que tem mais!",
        contract_turns=2,
        upfront_cash=3,
        per_turn_cash=1,
        effect_type="draw_one",
        desc="Contrato de 2 rodadas. Paga +3 na assinatura (+ bônus do horário), +1/turno e compra 1 carta grátis da maior pilha.",
        icon="draw",
        accent="#ef4444",
    ),
    "tekpix": IndependentShow(
        id="tekpix",
        name="Tekpix — A Mais Vendida",
        tagline="A filmadora digital 7 em 1 do Brasil!",
        contract_turns=2,
        upfront_cash=3,
        per_turn_cash=1,
        effect_type="next_discount",
        desc="Contrato de 2 rodadas. Paga +3 na assinatura (+ bônus do horário) e sua próxima atração custa -2 dinheiro.",
        icon="tv",
        accent="#3b82f6",
    ),
    "top_therm": IndependentShow(
        id="top_therm",
        name="Ômega 3 da Top Therm",
        tagline="Aracy garante: dá um gás na grade!",
        contract_turns=3,
        upfront_cash=2,
        per_turn_cash=2,
        effect_type="replenish_lowest",
        desc="Contrato de 3 rodadas. Paga +2 na assinatura (+ bônus do horário), +2/turno e repõe +1 carta na menor pilha toda rodada.",
        icon="trend_up",
        accent="#10b981",
    ),
    "tele_sena": IndependentShow(
        id="tele_sena",
        name="Carnê do Baú / Tele Sena",
        tagline="Quem não arrisca não fatura!",
        contract_turns=2,
        upfront_cash=2,
        per_turn_cash=1,
        effect_type="piao_cash",
        desc="Contrato de 2 rodadas. Paga +2 na assinatura (+ bônus do horário) e gira o Pião do Baú (+1 ou +3 dinheiro extra!).",
        icon="piao",
        accent="#f59e0b",
    ),
    "taro_0900": IndependentShow(
        id="taro_0900",
        name="Disque-Tarô da Madrugada",
        tagline="Ligue agora e descubra seu destino!",
        contract_turns=2,
        upfront_cash=2,
        per_turn_cash=1,
        effect_type="late_cult",
        desc="Contrato de 2 rodadas. Paga +2 na assinatura (+ bônus do horário), +1/turno e gera audiência cult na Madrugada.",
        icon="slot_madrugada",
        accent="#8b5cf6",
    ),
}

# ---------------- 5 Fallback Estagiário / Influencer Cards (when demand stack cannot supply) ----------------
INTERN_CARDS: dict[GenreId, Card] = {
    GenreId.JORNALISMO: Card(
        id=901,
        name="Estagiário de Redação",
        genre=GenreId.JORNALISMO,
        label="Estagiário",
        age=AgeRating.L,
        year="2026",
        cost=1,
        base_success=1,
        base_cash=0,
        ability_type="intern",
        ability_param={},
        ability_text="Entregue quando a pilha de Jornalismo secou. Tapa-buraco barato sem habilidade especial.",
        lore="Cobra só um vale-transporte e café requentado da redação.",
        img="",
        is_intern=True,
    ),
    GenreId.ESPORTES: Card(
        id=902,
        name="Influencer Fitness",
        genre=GenreId.ESPORTES,
        label="Influencer",
        age=AgeRating.L,
        year="2026",
        cost=1,
        base_success=1,
        base_cash=0,
        ability_type="intern",
        ability_param={},
        ability_text="Entregue quando a pilha de Esportes secou. Tapa-buraco barato sem habilidade especial.",
        lore="Faz publipost de whey ao vivo entre um lance e outro.",
        img="",
        is_intern=True,
    ),
    GenreId.DRAMATURGIA: Card(
        id=903,
        name="Figurante de Novela",
        genre=GenreId.DRAMATURGIA,
        label="Figurante",
        age=AgeRating.L,
        year="2026",
        cost=1,
        base_success=1,
        base_cash=0,
        ability_type="intern",
        ability_param={},
        ability_text="Entregue quando a pilha de Dramaturgia secou. Tapa-buraco barato sem habilidade especial.",
        lore="Passa no fundo da padaria cenográfica tomando café de mentira.",
        img="",
        is_intern=True,
    ),
    GenreId.AUDITORIO: Card(
        id=904,
        name="Coach de Plateia",
        genre=GenreId.AUDITORIO,
        label="Influencer",
        age=AgeRating.L,
        year="2026",
        cost=1,
        base_success=1,
        base_cash=0,
        ability_type="intern",
        ability_param={},
        ability_text="Entregue quando a pilha de Auditório secou. Tapa-buraco barato sem habilidade especial.",
        lore="Manda o auditório levantar a mão e gritar o próprio nome.",
        img="",
        is_intern=True,
    ),
    GenreId.INFANTIL: Card(
        id=905,
        name="TikToker de Dancinha",
        genre=GenreId.INFANTIL,
        label="Influencer",
        age=AgeRating.L,
        year="2026",
        cost=1,
        base_success=1,
        base_cash=0,
        ability_type="intern",
        ability_param={},
        ability_text="Entregue quando a pilha de Humor & Infantil secou. Tapa-buraco barato sem habilidade especial.",
        lore="Grava challenge de 15 segundos no corredor do estúdio.",
        img="",
        is_intern=True,
    ),
}

# ---------------- 20 Brazilian TV Events (10 drawn per match!) ----------------
TV_EVENTS: list[dict[str, Any]] = [
    {
        "id": "plantao_globo",
        "title": "PLANTÃO DA GLOBO",
        "desc": "Notícia urgente interrompe a programação! +3 cartas na pilha de Jornalismo.",
        "icon": "event_plantao",
        "accent": "#ef4444",
        "badges": [{"icon": "genre_jornalismo", "text": "+3"}],
        "sfx": "plantao",
        "stack_deltas": {"jornalismo": 3},
    },
    {
        "id": "final_copa",
        "title": "FINAL DA COPA DO MUNDO",
        "desc": "O Brasil parou! +3 cartas em Esportes e atrações de Esportes custam -1 dinheiro.",
        "icon": "genre_esportes",
        "accent": "#10b981",
        "badges": [{"icon": "genre_esportes", "text": "+3"}, {"icon": "cash", "text": "-1"}],
        "sfx": "copa",
        "stack_deltas": {"esportes": 3},
        "discount_genre": "esportes",
    },
    {
        "id": "capitulo_final",
        "title": "CAPÍTULO FINAL DA NOVELA",
        "desc": "Quem matou Odete Roitman? +3 cartas em Dramaturgia e +6 de audiência para cada atração de Dramaturgia.",
        "icon": "genre_dramaturgia",
        "accent": "#8b5cf6",
        "badges": [{"icon": "genre_dramaturgia", "text": "+3"}],
        "sfx": "fanfare",
        "stack_deltas": {"dramaturgia": 3},
        "boost_genre_flat": {"dramaturgia": 6},
    },
    {
        "id": "domingo_parque",
        "title": "DOMINGO NO PARQUE",
        "desc": "Auditório lotado! +3 cartas em Auditório e todas as emissoras ganham +1 dinheiro.",
        "icon": "piao",
        "accent": "#ec4899",
        "badges": [{"icon": "genre_auditorio", "text": "+3"}, {"icon": "cash", "text": "+1"}],
        "sfx": "piao",
        "stack_deltas": {"auditorio": 3},
        "cash_all": 1,
    },
    {
        "id": "ferias_escolares",
        "title": "FÉRIAS ESCOLARES",
        "desc": "Criançada em casa! +3 cartas em Humor & Infantil e teto da Manhã sobe para 22.",
        "icon": "genre_infantil",
        "accent": "#f59e0b",
        "badges": [{"icon": "genre_infantil", "text": "+3"}, {"icon": "slot_manha", "text": "22"}],
        "sfx": "fanfare",
        "stack_deltas": {"infantil": 3},
        "slot_caps": {"manha": 22},
    },
    {
        "id": "classificacao_livre",
        "title": "VIRADA CULTURAL NA TV",
        "desc": "Restrições de Classificação Etária suspensas nesta rodada!",
        "icon": "unlock",
        "accent": "#06b6d4",
        "badges": [{"icon": "unlock", "text": "C.E. Livre"}],
        "sfx": "fanfare",
        "stack_deltas": {},
        "ignore_age": True,
    },
    {
        "id": "apagao_nacional",
        "title": "APAGÃO NACIONAL",
        "desc": "Queda de energia derruba o teto de todos os horários em 20%, mas Comerciais pagam +1 extra.",
        "icon": "trump",
        "accent": "#eab308",
        "badges": [{"icon": "commercials", "text": "+1"}, {"icon": "ibope", "text": "-20%"}],
        "sfx": "plantao",
        "stack_deltas": {},
        "cap_multiplier": 0.8,
        "extra_commercial_cash": 1,
    },
    {
        "id": "treta_ao_vivo",
        "title": "TRETA AO VIVO NO ESTÚDIO",
        "desc": "Barraco ao vivo! Atrações C.E. 16 e 18 ganham +6 de audiência e +1 carta em Auditório e Jornalismo.",
        "icon": "polemico",
        "accent": "#f97316",
        "badges": [{"icon": "polemico", "text": "16/18 +6"}],
        "sfx": "plantao",
        "stack_deltas": {"auditorio": 1, "jornalismo": 1},
        "adult_power_bonus": 6,
    },
    {
        "id": "black_friday",
        "title": "SHOW DE PATROCÍNIO",
        "desc": "Anunciantes em peso! Todas as atrações custam -1 dinheiro (mín. 0) nesta rodada.",
        "icon": "cash",
        "accent": "#22c55e",
        "badges": [{"icon": "cash", "text": "-1 Todos"}],
        "sfx": "piao",
        "stack_deltas": {},
        "discount_all": 1,
    },
    {
        "id": "festival_reprise",
        "title": "VALE A PENA VER DE NOVO",
        "desc": "Nostalgia total: +1 carta em todas as 5 pilhas de demanda e sem fadiga ao Manter Grade!",
        "icon": "tv",
        "accent": "#6366f1",
        "badges": [{"icon": "trend_up", "text": "+1 Todos"}],
        "sfx": "fanfare",
        "stack_deltas": {
            "jornalismo": 1,
            "esportes": 1,
            "dramaturgia": 1,
            "auditorio": 1,
            "infantil": 1,
        },
        "no_fatigue": True,
    },
    # --- 10 NEW CLASSIC BRAZILIAN TV EVENTS ---
    {
        "id": "trofeu_imprensa",
        "title": "TROFÉU IMPRENSA",
        "desc": "Noite de gala! Quem liderar cada horário nesta rodada ganha +2 IBOPE bônus de prestígio!",
        "icon": "crown",
        "accent": "#d4a853",
        "badges": [{"icon": "crown", "text": "Líder +2"}],
        "sfx": "fanfare",
        "stack_deltas": {"auditorio": 1, "dramaturgia": 1},
        "slot_winner_bonus": 2,
        "min_turn": 4,
    },
    {
        "id": "teleton",
        "title": "TELETON AO VIVO",
        "desc": "Maratona solidária! +2 em Auditório e Humor; quem tiver atração C.E. Livre ganha +2 dinheiro e +4 de audiência nela.",
        "icon": "users",
        "accent": "#0ea5e9",
        "badges": [{"icon": "genre_auditorio", "text": "+2"}, {"icon": "genre_infantil", "text": "+2"}],
        "sfx": "piao",
        "stack_deltas": {"auditorio": 2, "infantil": 2},
        "livre_bonus_cash": 2,
        "livre_power_bonus": 4,
    },
    {
        "id": "crianca_esperanca",
        "title": "CRIANÇA ESPERANÇA",
        "desc": "Show de estrelas! Teto do Horário Nobre sobe para 40 nesta rodada e todos ganham +1 dinheiro.",
        "icon": "slot_nobre",
        "accent": "#f43f5e",
        "badges": [{"icon": "slot_nobre", "text": "40"}, {"icon": "cash", "text": "+1"}],
        "sfx": "fanfare",
        "stack_deltas": {"auditorio": 1, "infantil": 1},
        "slot_caps": {"horario_nobre": 40},
        "cash_all": 1,
    },
    {
        "id": "horario_eleitoral",
        "title": "HORÁRIO ELEITORAL GRATUITO",
        "desc": "Metade do Brasil desliga a TV: tetos de Noite (10) e Horário Nobre (16) caem, mas comerciais rendem +1 extra.",
        "icon": "genre_jornalismo",
        "accent": "#64748b",
        "badges": [{"icon": "slot_nobre", "text": "16"}, {"icon": "commercials", "text": "+1"}],
        "sfx": "plantao",
        "stack_deltas": {"jornalismo": 2},
        "slot_caps": {"noite": 10, "horario_nobre": 16},
        "extra_commercial_cash": 1,
    },
    {
        "id": "debate_presidencial",
        "title": "DEBATE PRESIDENCIAL",
        "desc": "Clima quente no estúdio! +3 cartas em Jornalismo e Jornalismo dobra a audiência no Horário Nobre!",
        "icon": "event_plantao",
        "accent": "#2563eb",
        "badges": [{"icon": "genre_jornalismo", "text": "+3 / 2x"}],
        "sfx": "plantao",
        "stack_deltas": {"jornalismo": 3},
        "prime_jornalismo_double": True,
    },
    {
        "id": "final_libertadores",
        "title": "FINAL DA LIBERTADORES",
        "desc": "Decisão sul-americana! +3 em Esportes e o teto da Noite sobe para 28.",
        "icon": "genre_esportes",
        "accent": "#16a34a",
        "badges": [{"icon": "genre_esportes", "text": "+3"}, {"icon": "slot_noite", "text": "28"}],
        "sfx": "copa",
        "stack_deltas": {"esportes": 3},
        "slot_caps": {"noite": 28},
    },
    {
        "id": "apuracao_carnaval",
        "title": "APURAÇÃO DAS ESCOLAS DE SAMBA",
        "desc": "Dez! Nota dez! O Brasil inteiro gruda na Tarde: teto da Tarde dispara para 32 nesta rodada!",
        "icon": "slot_tarde",
        "accent": "#ec4899",
        "badges": [{"icon": "slot_tarde", "text": "32"}],
        "sfx": "fanfare",
        "stack_deltas": {"auditorio": 2},
        "slot_caps": {"tarde": 32},
    },
    {
        "id": "final_bbb",
        "title": "GRANDE FINAL DO BBB",
        "desc": "Votação recorde! +2 em Dramaturgia e Auditório; teto da Madrugada sobe para 24.",
        "icon": "slot_madrugada",
        "accent": "#a855f7",
        "badges": [{"icon": "slot_madrugada", "text": "24"}, {"icon": "genre_auditorio", "text": "+2"}],
        "sfx": "piao",
        "stack_deltas": {"dramaturgia": 2, "auditorio": 2},
        "slot_caps": {"madrugada": 24},
    },
    {
        "id": "greve_roteiristas",
        "title": "GREVE DOS ROTEIRISTAS",
        "desc": "Crise nos estúdios! Dramaturgia perde -2 cartas da pilha, mas Horários Alugados pagam +2 dinheiro extra!",
        "icon": "trend_down",
        "accent": "#b91c1c",
        "badges": [{"icon": "genre_dramaturgia", "text": "-2"}, {"icon": "commercials", "text": "+2"}],
        "sfx": "plantao",
        "stack_deltas": {"dramaturgia": -2},
        "extra_indie_cash": 2,
    },
    {
        "id": "especial_fim_ano",
        "title": "ESPECIAL DE FIM DE ANO",
        "desc": "Roberto Carlos na tela! +1 carta em todas as pilhas e todos os Combos valem o dobro nesta rodada!",
        "icon": "combo",
        "accent": "#d4a853",
        "badges": [{"icon": "combo", "text": "2x"}, {"icon": "trend_up", "text": "+1"}],
        "sfx": "fanfare",
        "stack_deltas": {
            "jornalismo": 1,
            "esportes": 1,
            "dramaturgia": 1,
            "auditorio": 1,
            "infantil": 1,
        },
        "double_combos": True,
        "min_turn": 5,
    },
    {
        "id": "demissao_massa",
        "title": "CORTE DE ORÇAMENTO NA TV",
        "desc": "Passaralho nas redações! Emissoras com mais de 2 cartas na mão descartam 1 carta aleatória (volta à pilha) e todos ganham +2 dinheiro.",
        "icon": "trend_down",
        "accent": "#ef4444",
        "badges": [{"icon": "draw", "text": "-1 Mão"}, {"icon": "cash", "text": "+2"}],
        "sfx": "plantao",
        "stack_deltas": {},
        "cash_all": 2,
        "discard_rule": "over_2",
        "min_turn": 2,
    },
    {
        "id": "caca_talentos",
        "title": "ASSÉDIO DA CONCORRÊNCIA",
        "desc": "Briga pelos passes! Todas as emissoras (exceto a última colocada) descartam 1 carta aleatória da mão; a última colocada ganha +2 dinheiro.",
        "icon": "steal",
        "accent": "#f97316",
        "badges": [{"icon": "steal", "text": "-1 Líderes"}, {"icon": "cash", "text": "+2 Último"}],
        "sfx": "plantao",
        "stack_deltas": {},
        "discard_rule": "non_last",
        "min_turn": 3,
    },
    {
        "id": "escandalo_bastidores",
        "title": "VAZOU NOS BASTIDORES!",
        "desc": "Escândalo na imprensa! Emissoras sem blindagem com 4 ou mais cartas na mão descartam 1 carta aleatória (volta à pilha); +2 em Jornalismo.",
        "icon": "polemico",
        "accent": "#dc2626",
        "badges": [{"icon": "polemico", "text": "4+ Mão -1"}, {"icon": "genre_jornalismo", "text": "+2"}],
        "sfx": "plantao",
        "stack_deltas": {"jornalismo": 2},
        "discard_rule": "hoarders_4",
        "min_turn": 3,
    },
]

LOADING_TIPS: list[str] = [
    "Checando se alguém morreu...",
    "Ajustando a antena com Bombril...",
    "Esperando o Faustão terminar de falar...",
    "Lustrando o Pião do Baú...",
    "Consultando o Ministério da Justiça sobre a Classificação Etária...",
    "Mais atualizado que o Bomba Patch...",
    "Chamando o Plantão da Globo...",
    "Negociando contrato do Feirão de Tapetes Persas...",
]

BOT_NAMES: list[str] = [
    "Bot Faustão",
    "Bot Silvio",
    "Bot Xuxa",
    "Bot João Gordo",
    "Bot Ana Paula",
    "Bot João Kléber",
]


def load_catalog() -> list[Card]:
    raw = json.loads((DATA_DIR / "cards.json").read_text(encoding="utf-8"))
    cards: list[Card] = []
    for item in raw:
        genre = LEGACY_GENRE_MAP.get(item["genre"], GenreId.AUDITORIO)
        age_str = str(item.get("age", "L"))
        if age_str not in ("L", "10", "12", "14", "16", "18"):
            age_str = "L"
        ibope = int(item.get("ibope", 4))
        base_success = max(2, min(8, ibope))
        base_cash = ab_val("cash", "per_turn_cash", 1) if item.get("ability_type") == "cash" else 0
        param = dict(item.get("ability_param", {}))
        if "genre" in param and param["genre"] in LEGACY_GENRE_MAP:
            param["genre"] = LEGACY_GENRE_MAP[param["genre"]].value
        if "drain_genre" in param and param["drain_genre"] in LEGACY_GENRE_MAP:
            param["drain_genre"] = LEGACY_GENRE_MAP[param["drain_genre"]].value

        cards.append(
            Card(
                id=int(item["id"]),
                name=item["name"],
                genre=genre,
                label=item.get("label", ""),
                age=AgeRating(age_str),
                year=str(item.get("year", "")),
                cost=int(item.get("cost", 2)),
                base_success=base_success,
                base_cash=base_cash,
                ability_type=item.get("ability_type", "cash"),
                ability_param=param,
                ability_text=item.get("ability_text", ""),
                lore=item.get("lore", ""),
                img=item.get("img", ""),
                is_intern=False,
            )
        )
    return cards


def load_game_settings() -> dict[str, Any]:
    """Load tunable settings from `engine/data/game_settings.json` (if present)."""
    cfg_path = DATA_DIR / "game_settings.json"
    if not cfg_path.is_file():
        return {}
    return json.loads(cfg_path.read_text(encoding="utf-8"))


def apply_game_settings(settings: dict[str, Any] | None = None) -> int:
    """Apply saved game_settings.json overrides to BROADCASTERS, INDEPENDENT_SHOWS and max_turns."""
    cfg = settings if settings is not None else load_game_settings()
    for bid, b_ov in (cfg.get("broadcasters") or {}).items():
        if bid in BROADCASTERS and isinstance(b_ov, dict):
            if "starting_cash" in b_ov:
                BROADCASTERS[bid].starting_cash = max(0, int(b_ov["starting_cash"]))
    for iid, i_ov in (cfg.get("independent_shows") or {}).items():
        if iid in INDEPENDENT_SHOWS and isinstance(i_ov, dict):
            if "contract_turns" in i_ov:
                INDEPENDENT_SHOWS[iid].contract_turns = max(1, int(i_ov["contract_turns"]))
            if "upfront_cash" in i_ov:
                INDEPENDENT_SHOWS[iid].upfront_cash = max(0, int(i_ov["upfront_cash"]))
            if "per_turn_cash" in i_ov:
                INDEPENDENT_SHOWS[iid].per_turn_cash = max(0, int(i_ov["per_turn_cash"]))
    return max(1, min(20, int(cfg.get("max_turns", 10))))


DEFAULT_MAX_TURNS: int = apply_game_settings()
ALL_CARDS: list[Card] = load_catalog()
CARDS_BY_ID: dict[int, Card] = {c.id: c for c in ALL_CARDS}
for _icard in INTERN_CARDS.values():
    CARDS_BY_ID[_icard.id] = _icard
