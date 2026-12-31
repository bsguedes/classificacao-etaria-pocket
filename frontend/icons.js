// Custom Drawn SVG Iconography System for Classificação Etária Pocket v2 (Zero Emojis, Pure Integers, Green Cash)
(() => {
const SVG_PATHS = {
  tv: `<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M8 21h8M12 6 8 2m4 4 4-4"/>`,
  cash: `<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5h.01M18 14.5h.01M5.5 14.5c1.2 0 2 .8 2 2M18.5 9.5c-1.2 0-2-.8-2-2"/>`,
  success: `<path d="M12 2.5 14.9 8.4l6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z"/>`,
  ibope: `<path d="M3 20h18"/><rect x="4.5" y="13" width="3" height="7" rx="0.8"/><rect x="10.5" y="9" width="3" height="11" rx="0.8"/><rect x="16.5" y="4.5" width="3" height="15.5" rx="0.8"/><path d="M5 9.5 11.5 5 18 2.5" stroke-width="1.6"/>`,
  remote: `<rect x="7" y="2" width="10" height="20" rx="3"/><circle cx="12" cy="7" r="1.4" fill="currentColor"/><circle cx="10" cy="12" r="1" fill="currentColor"/><circle cx="14" cy="12" r="1" fill="currentColor"/><circle cx="10" cy="16" r="1" fill="currentColor"/><circle cx="14" cy="16" r="1" fill="currentColor"/>`,
  trump: `<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>`,
  sound_on: `<path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>`,
  sound_off: `<path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="m16 9 5 6m0-6-5 6"/>`,
  info: `<circle cx="12" cy="12" r="9"/><path d="M12 16v-4m0-4h.01"/>`,
  history: `<path d="M4 5h16M4 10h12M4 15h14M4 20h9"/><circle cx="19" cy="17" r="3"/><path d="M19 15.8v1.4l1 .6"/>`,
  link: `<path d="M10 13a5 5 0 0 0 7.1 0l2.1-2.1a5 5 0 0 0-7.1-7.1L10.5 5.4"/><path d="M14 11a5 5 0 0 0-7.1 0L4.8 13.1a5 5 0 0 0 7.1 7.1l1.6-1.6"/>`,
  bot: `<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6"/>`,
  crown: `<path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18z"/>`,
  check: `<path d="m5 12.5 4.5 4.5L19 7.5"/>`,
  clock: `<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>`,
  lock: `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`,
  unlock: `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>`,
  swap: `<path d="m17 3 4 4-4 4"/><path d="M3 7h18"/><path d="m7 21-4-4 4-4"/><path d="M21 17H3"/>`,
  download: `<path d="M12 3v12m0 0-4-4m4 4 4-4M4 19h16"/>`,
  refresh: `<path d="M20 11a8 8 0 1 0 2 5.3M20 4v7h-7"/>`,
  close: `<path d="m6 6 12 12M18 6 6 18"/>`,
  users: `<circle cx="9" cy="8" r="3.5"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.3c2.5.4 4.5 2 4.5 4.7"/>`,
  trophy: `<path d="M6 4h12v5a6 6 0 0 1-12 0V4z"/><path d="M6 6H3v2a3 3 0 0 0 3 3m12-5h3v2a3 3 0 0 1-3 3M12 15v5m-4 0h8"/>`,
  play: `<polygon points="7,4 20,12 7,20"/>`,
  help: `<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 0 1 5 .8c0 1.7-2.5 2-2.5 3.7M12 17.5h.01"/>`,
  chevron_left: `<path d="m15 6-6 6 6 6"/>`,
  chevron_right: `<path d="m9 6 6 6-6 6"/>`,
  evergreen: `<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>`,
  lead_in: `<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/><circle cx="5" cy="12" r="2" fill="currentColor"/>`,
  contract: `<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/><circle cx="16.5" cy="16.5" r="2.2"/>`,

  // 5 Distinct Drawn Time-Slot Icons
  slot_manha: `<path d="M12 3v3M5.6 6.6l2.1 2.1M18.4 6.6l-2.1 2.1M2.5 16h19"/><path d="M6.5 16a5.5 5.5 0 0 1 11 0"/><path d="M7 20h10"/>`,
  slot_tarde: `<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>`,
  slot_noite: `<path d="M3 17h18"/><path d="M15.5 14a5.2 5.2 0 0 1-6.5-6.5 5.5 5.5 0 1 0 6.5 6.5z"/><path d="M17.5 6h.01M19.5 9h.01"/>`,
  slot_nobre: `<path d="M12 2.5 14.6 8l6 .8-4.4 4.2 1 6-5.2-2.8L6.8 19l1-6-4.4-4.2 6-.8L12 2.5z"/><circle cx="12" cy="11.5" r="2"/>`,
  slot_madrugada: `<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/><path d="M16 4l.6 1.4L18 6l-1.4.6L16 8l-.6-1.4L14 6l1.4-.6L16 4z"/>`,

  // 5 Genres
  genre_jornalismo: `<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h6M7 12h10M7 16h10M16 8h1"/>`,
  genre_esportes: `<circle cx="12" cy="12" r="9"/><polygon points="12,7.5 15.8,10.3 14.3,14.8 9.7,14.8 8.2,10.3"/><path d="M12 3v4.5M15.8 10.3l4.2-1.5M14.3 14.8l2.5 3.6M9.7 14.8l-2.5 3.6M8.2 10.3 4 8.8"/>`,
  genre_dramaturgia: `<path d="M4 5c0 8 2 13 8 15 6-2 8-7 8-15l-8 2-8-2z"/><path d="M9 11h.01M15 11h.01M9.5 15c1.5 1.2 3.5 1.2 5 0"/>`,
  genre_auditorio: `<path d="M12 3a3.5 3.5 0 0 1 3.5 3.5V11a3.5 3.5 0 0 1-7 0V6.5A3.5 3.5 0 0 1 12 3z"/><path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5V21m-3.5 0h7"/>`,
  genre_infantil: `<circle cx="12" cy="12" r="9"/><path d="M8.5 10.2c.5-.8 1.5-.8 2 0M13.5 10.2c.5-.8 1.5-.8 2 0M8 14.5c1.3 2 6.7 2 8 0"/>`,

  // Card Abilities & TV Events
  commercials: `<path d="M3 10v4h3l5 4V6L6 10H3z"/><path d="M15 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/>`,
  draw: `<rect x="4" y="5" width="11" height="15" rx="2"/><path d="M15 8h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-1"/><path d="M9.5 10v4m-2-2h4"/>`,
  combo: `<circle cx="8" cy="12" r="3.5"/><circle cx="16" cy="12" r="3.5"/><path d="M11.5 12h1"/>`,
  piao: `<path d="M12 2v3M5 9h14l-7 12L5 9z"/><path d="M7 9l5-4 5 4M8.5 13h7"/>`,
  dado: `<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/>`,
  trend_up: `<path d="M4 17 10 11l4 4 6-8"/><path d="M15 7h5v5"/>`,
  trend_down: `<path d="M4 7l6 6 4-4 6 8"/><path d="M15 17h5v-5"/>`,
  steal: `<path d="M3 11c2-4 6-6 9-6s7 2 9 6c-2 4-6 6-9 6s-7-2-9-6z"/><circle cx="12" cy="11" r="2.5"/><path d="m5 19 14-14"/>`,
  shield: `<path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3z"/>`,
  polemico: `<path d="M12 3 2.5 19.5h19L12 3z"/><path d="M12 10v4m0 3h.01"/>`,
  event_plantao: `<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.6 4.6a10.5 10.5 0 0 0 0 14.8M19.4 4.6a10.5 10.5 0 0 1 0 14.8"/>`,
  copy: `<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>`,

  // 4 Ability Trigger Categories (Ao Rodar a Grade, Estreia, Passiva de Horário, Passiva de Parceiro)
  cat_on_run: `<path d="M20.5 12a8.5 8.5 0 0 1-14.6 5.9M3.5 12A8.5 8.5 0 0 1 18.1 6.1"/><path d="M18.2 2.8v3.6h-3.6"/><path d="M5.8 21.2v-3.6h3.6"/><polygon points="10.2,8.8 15.6,12 10.2,15.2" fill="currentColor" stroke="none"/>`,
  cat_debut: `<path d="M12 2.5 14.3 9.7 21.5 12l-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3L12 2.5z"/><path d="M19 4.5v2M18 5.5h2M5 17.5v2M4 18.5h2"/>`,
  cat_slot_passive: `<circle cx="12" cy="12" r="9"/><path d="M12 6.8V12l3.8 2.2"/><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21"/>`,
  cat_partner_passive: `<circle cx="8.5" cy="9.5" r="3"/><path d="M3.5 19c0-2.6 2.2-4.5 5-4.5"/><circle cx="15.5" cy="9.5" r="3"/><path d="M20.5 19c0-2.6-2.2-4.5-5-4.5"/><path d="M9.5 16.5h5M12 14v5"/>`,
};

const ABILITY_CATEGORIES = {
  on_run: {
    id: "on_run",
    name: "Ao Rodar a Grade",
    short: "Rodar",
    desc: "Dispara toda rodada enquanto a atração está no ar.",
    icon: "cat_on_run",
    color: "#d97706",
    bg: "#2b1c0b",
    text: "#fde68a",
  },
  debut: {
    id: "debut",
    name: "Estreia",
    short: "Estreia",
    desc: "Dispara quando a atração entra na grade pela primeira vez.",
    icon: "cat_debut",
    color: "#06b6d4",
    bg: "#0b242c",
    text: "#a5f3fc",
  },
  slot_passive: {
    id: "slot_passive",
    name: "Passiva de Horário",
    short: "Horário",
    desc: "Ativa conforme o horário ou posição onde a atração está escalada.",
    icon: "cat_slot_passive",
    color: "#6366f1",
    bg: "#161836",
    text: "#c7d2fe",
  },
  partner_passive: {
    id: "partner_passive",
    name: "Passiva de Parceiro",
    short: "Parceiro",
    desc: "Ativa conforme a presença de parceiro(s) ou elenco no ar.",
    icon: "cat_partner_passive",
    color: "#c026d3",
    bg: "#2c1033",
    text: "#f5d0fe",
  },
};

const TIMESLOT_GROUPS_UI = {
  manha: { label: "Manhã", icons: ["slot_manha"] },
  tarde: { label: "Tarde", icons: ["slot_tarde"] },
  noite: { label: "Noite", icons: ["slot_noite"] },
  horario_nobre: { label: "Horário Nobre", icons: ["slot_nobre"] },
  madrugada: { label: "Madrugada", icons: ["slot_madrugada"] },
  manha_tarde: { label: "Manhã ou Tarde", icons: ["slot_manha", "slot_tarde"] },
  noite_nobre_madrugada: { label: "Noite, Nobre ou Madrugada", icons: ["slot_noite", "slot_nobre", "slot_madrugada"] },
  nobre_madrugada: { label: "Horário Nobre ou Madrugada", icons: ["slot_nobre", "slot_madrugada"] },
};

let ABILITY_CATEGORY_MAP = {
  evergreen: "on_run",
  cash: "on_run",
  merchan: "on_run",
  shield: "on_run",
  steal_share: "on_run",
  sabotage_rival_genre: "on_run",
  piao: "on_run",
  dado: "on_run",
  boost_genre: "debut",
  drain_top: "debut",
  draw: "debut",
  all_draw: "debut",
  steal_cash: "debut",
  break_contract: "debut",
  timeslot_bonus: "slot_passive",
  prev_slot_bonus: "slot_passive",
  combo: "partner_passive",
  bonus_genre_count: "partner_passive",
};

const GENRE_LABELS_UI = {
  jornalismo: "Jornalismo",
  esportes: "Esportes",
  dramaturgia: "Dramaturgia",
  auditorio: "Auditório",
  infantil: "Humor & Infantil",
};

const ABILITY_MAIN_ICON = {
  evergreen: "evergreen",
  cash: "cash",
  merchan: "cash",
  shield: "shield",
  steal_share: "steal",
  sabotage_rival_genre: "trend_down",
  piao: "piao",
  dado: "dado",
  boost_genre: "trend_up",
  drain_top: "trend_down",
  draw: "draw",
  all_draw: "users",
  steal_cash: "steal",
  break_contract: "unlock",
  timeslot_bonus: "slot_nobre",
  prev_slot_bonus: "lead_in",
  combo: "combo",
  bonus_genre_count: "ibope",
};

const ABILITY_CATALOG = {
  evergreen: {
    name: "Clássico da Telinha",
    category: "on_run",
    desc: "Ganha #{per_turn} a cada rodada consecutiva no ar (até #{max_streak} rodadas, máx. #{max_total}) e é imune à fadiga ao Manter Grade.",
    values: { per_turn: 2, max_streak: 4 },
  },
  cash: {
    name: "Patrocínio",
    category: "on_run",
    desc: "Ao rodar a grade, gera #{cash_gain} toda rodada enquanto estiver no ar.",
    values: { cash_gain: 1 },
  },
  merchan: {
    name: "Merchan ao Vivo",
    category: "on_run",
    desc: "Ao rodar a grade, gera #{base_cash} por rodada — e sobe para #{high_cash} se o baralho do seu gênero tiver #{demand_threshold}+ cartas.",
    values: { base_cash: 1, high_cash: 2, demand_threshold: 8 },
  },
  shield: {
    name: "Blindagem",
    category: "on_run",
    desc: "Enquanto estiver no ar, protege seu dinheiro, mão e audiência contra roubos e descartes#{?audience_bonus: e soma #{audience_bonus}}.",
    values: { audience_bonus: 4 },
  },
  steal_share: {
    name: "Guerra de Audiência",
    category: "on_run",
    desc: "Ao rodar a grade, #{?audience_bonus:ganha #{audience_bonus} e }rouba #{steal_per_rival} de cada rival desprotegido no mesmo horário.",
    values: { steal_per_rival: 2, audience_bonus: 2 },
  },
  sabotage_rival_genre: {
    name: "Derrubar Concorrente",
    category: "on_run",
    desc: "Ao rodar a grade, #{?audience_bonus:soma #{audience_bonus} e }remove #{drain_amount} carta(s) do baralho do gênero mais usado pelos rivais neste mesmo horário.",
    values: { drain_amount: 1, audience_bonus: 6 },
  },
  piao: {
    name: "Pião do Baú",
    category: "on_run",
    desc: "Toda rodada, gira o Pião (1–6, +1 no SBT): acima de #{threshold} ganha #{win_bonus}#{?discard_rivals: e faz cada rival desprotegido descartar 1 carta da mão}#{?miss_bonus:; senão ganha #{miss_bonus}}.",
    values: { threshold: 3, win_bonus: 11, miss_bonus: 3 },
  },
  dado: {
    name: "Dado pra Você",
    category: "on_run",
    desc: "Toda rodada, rola o Dado (1–6, +1 no SBT): com #{win_threshold} ou mais ganha #{win_bonus}#{?discard_rival: e faz o rival desprotegido com mais cartas descartar 1 carta}#{?miss_bonus:; senão ganha #{miss_bonus}}.",
    values: { win_threshold: 3, win_bonus: 9, miss_bonus: 0 },
  },
  boost_genre: {
    name: "Impulsionar Baralho",
    category: "debut",
    desc: "Na estreia, repõe +#{add_cards} carta(s) da reserva no baralho de #{genre}.",
    values: { add_cards: 3 },
  },
  drain_top: {
    name: "Secar Maior Baralho",
    category: "debut",
    desc: "Na estreia, devolve #{drain_amount} carta(s) do maior baralho de demanda da mesa para a reserva.",
    values: { drain_amount: 3 },
  },
  draw: {
    name: "Contratação Extra",
    category: "debut",
    desc: "Na estreia, compra +#{count} carta(s) extra(s) dos baralhos de demanda direto para sua mão.",
    values: { count: 2 },
  },
  all_draw: {
    name: "Convidar a Mesa",
    category: "debut",
    desc: "Na estreia, todas as emissoras compram #{draw_all} carta(s) e você ganha #{entry_cash}.",
    values: { draw_all: 1, entry_cash: 3 },
  },
  steal_cash: {
    name: "Roubo de Patrocínio",
    category: "debut",
    desc: "Na estreia, rouba até #{steal_amount} do rival desprotegido com maior caixa na mesa.",
    values: { steal_amount: 3 },
  },
  break_contract: {
    name: "Quebra de Contrato",
    category: "debut",
    desc: "Pode estrear por cima de um Horário Alugado sob contrato, encerrando-o e ganhando #{break_bonus} na rodada da estreia.",
    values: { break_bonus: 14 },
  },
  timeslot_bonus: {
    name: "Especialista de Horário",
    category: "slot_passive",
    desc: "Ganha #{audience_bonus} toda rodada quando escalada em #{timeslot}.",
    values: { timeslot: "noite_nobre_madrugada", audience_bonus: 8 },
  },
  prev_slot_bonus: {
    name: "Carona na Grade",
    category: "slot_passive",
    desc: "Ganha #{audience_bonus} se o horário imediatamente anterior tiver uma atração#{?high_bonus: (sobe para #{high_bonus} se a anterior atingir #{prev_threshold}+ de audiência bruta)}.",
    values: { audience_bonus: 7, high_bonus: 0, prev_threshold: 20 },
  },
  combo: {
    name: "Combo Clássico",
    category: "partner_passive",
    desc: "Se #{partner} estiver no ar em qualquer emissora da mesa, ganha #{combo_bonus} toda rodada#{?solo_bonus: (ou #{solo_bonus} sozinho)}.",
    values: { combo_bonus: 14, solo_bonus: 2 },
  },
  bonus_genre_count: {
    name: "Grade Temática",
    category: "partner_passive",
    desc: "Ganha #{bonus_per_other} para cada outra atração de #{genre} no ar na sua própria grade.",
    values: { bonus_per_other: 7 },
  },
};

function setAbilityCatalog(catalog) {
  if (!catalog) return;
  const list = Array.isArray(catalog) ? catalog : Object.values(catalog);
  list.forEach((ab) => {
    if (!ab || !ab.id) return;
    ABILITY_CATALOG[ab.id] = {
      ...(ABILITY_CATALOG[ab.id] || {}),
      ...ab,
    };
    if (ab.category) {
      ABILITY_CATEGORY_MAP[ab.id] = ab.category;
    }
  });
}

function setAbilityCategoryMap(map) {
  if (map && typeof map === "object") {
    ABILITY_CATEGORY_MAP = { ...ABILITY_CATEGORY_MAP, ...map };
  }
}

function getAbilityCategory(abilityType) {
  if (abilityType === "intern") return null;
  const catId = ABILITY_CATEGORY_MAP[abilityType] || "on_run";
  return ABILITY_CATEGORIES[catId] || ABILITY_CATEGORIES.on_run;
}

function abilityCategoryBadgeHtml(abilityType) {
  const cat = getAbilityCategory(abilityType);
  if (!cat) return "";
  return `<span class="ab-cat-pill" style="--cat-color:${cat.color};--cat-bg:${cat.bg};--cat-text:${cat.text}" title="${cat.desc}">${svgIcon(cat.icon, "ic-sm")}<span>${cat.name}</span></span>`;
}

function svgIcon(name, cls = "ic") {
  const inner = SVG_PATHS[name] || SVG_PATHS.tv;
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

function sym(iconName, colorClass = "") {
  return `<span class="inline-sym ${colorClass}">${svgIcon(iconName, "ic-sm")}</span>`;
}

function cashValHtml(amountText) {
  return `<span class="cash-val">${amountText} ${svgIcon("cash", "ic-sm")}</span>`;
}

function ibopeValHtml(amountText) {
  return `<span class="ibope-val">${amountText} ${svgIcon("ibope", "ic-sm")}</span>`;
}

function resolveAsset(path) {
  return window.CEConfig ? window.CEConfig.assetUrl(path) : path;
}

function ceBadgeHtml(age, extraCls = "") {
  const safe = ["L", "12", "14", "16", "18"].includes(String(age)) ? String(age) : "L";
  return `<img class="ce-img-badge ${extraCls}" src="${resolveAsset(`assets/icons/${safe}.png`)}" alt="C.E. ${safe}" />`;
}

function broadcasterLogoHtml(broadcaster, cls = "em-logo") {
  if (!broadcaster || !broadcaster.logo) return svgIcon("tv", cls);
  return `<img class="${cls}" src="${resolveAsset(broadcaster.logo)}" alt="${broadcaster.name}" />`;
}

// 12-segment visual demand bar gauge
function demandBarsHtml(count, maxCards = 12, accentColor = "#d4a853", showExact = false) {
  const n = Math.max(0, Math.min(maxCards, Number(count) || 0));
  const bars = [];
  for (let i = 0; i < maxCards; i++) {
    const on = i < n;
    const style = on ? `style="background:${accentColor}"` : "";
    bars.push(`<span class="dem-bar ${on ? "on" : ""}" ${style}></span>`);
  }
  const titleAttr = showExact ? ` title="${n}/${maxCards} cartas no baralho"` : "";
  return `<div class="dem-bars-wrap"${titleAttr}>${bars.join("")}</div>`;
}

// Prominent Ability Banner on Hand Cards — Styled by the 4 Trigger Categories!
function cardAbilityBadgesHtml(card) {
  const ab = card.ability_type;
  const p = card.ability_param || {};

  if (ab === "intern") {
    return `<div class="ab-banner ab-info">${svgIcon("users", "ic")}<span>TAPA-BURACO</span></div>`;
  }

  const cat = getAbilityCategory(ab);
  const catCls = cat ? `ab-cat-${cat.id}` : "ab-info";
  const wrap = (inner) => `<div class="ab-banner ${catCls}" title="${cat ? cat.name : ""}"><span class="ab-banner-inner">${inner}</span></div>`;

  if (ab === "evergreen") {
    const pt = Number(p.per_turn ?? 2);
    return wrap(`${svgIcon("evergreen", "ic-sm")}${svgIcon("ibope", "ic-xs")}<span>+${pt}/RD</span>`);
  }
  if (ab === "steal_share") {
    const st = Number(p.steal_per_rival ?? 2);
    const bb = Number(p.audience_bonus ?? 2);
    return wrap(`${svgIcon("steal", "ic-sm")}${svgIcon("ibope", "ic-xs")}<span>${bb > 0 ? `+${bb}/` : ""}ROUBA ${st}</span>`);
  }
  if (ab === "prev_slot_bonus") {
    const bb = Number(p.audience_bonus ?? 7);
    const hb = Number(p.high_bonus ?? 0);
    return wrap(`${svgIcon("lead_in", "ic-sm")}${svgIcon("ibope", "ic-xs")}<span>+${bb}${hb > 0 ? `/+${hb}` : ""}</span>`);
  }
  if (ab === "timeslot_bonus") {
    const ts = TIMESLOT_GROUPS_UI[p.timeslot] || TIMESLOT_GROUPS_UI.noite_nobre_madrugada;
    const bb = Number(p.audience_bonus ?? 8);
    const icHtml = ts.icons.map((ic, i) => svgIcon(ic, i === 0 ? "ic-sm" : "ic-xs")).join("");
    return wrap(`${icHtml}<span>+${bb}</span>`);
  }
  if (ab === "break_contract") {
    const bb = Number(p.break_bonus ?? 14);
    return wrap(`${svgIcon("unlock", "ic-sm")}<span>QUEBRA +${bb}</span>`);
  }
  if (ab === "merchan") {
    const bc = Number(p.base_cash ?? 1);
    const hc = Number(p.high_cash ?? 2);
    return wrap(`${svgIcon("cash", "ic-sm")}<span>+${bc}/+${hc}</span>`);
  }
  if (ab === "sabotage_rival_genre") {
    const bb = Number(p.audience_bonus ?? 6);
    const dr = Number(p.drain_amount ?? 1);
    return wrap(`${svgIcon("trend_down", "ic-sm")}${svgIcon("ibope", "ic-xs")}<span>+${bb} / -${dr}</span>`);
  }
  if (ab === "cash") {
    const cg = Number(p.cash_gain ?? card.base_cash ?? 1);
    return wrap(`${svgIcon("cash", "ic-sm")}<span>+${cg}/RD</span>`);
  }
  if (ab === "draw") {
    const cnt = Number(p.count ?? 2);
    return wrap(`${svgIcon("draw", "ic-sm")}<span>+${cnt} CARTA${cnt > 1 ? "S" : ""}</span>`);
  }
  if (ab === "all_draw") {
    const da = Number(p.draw_all ?? 1);
    const ec = Number(p.entry_cash ?? 3);
    return wrap(`${svgIcon("users", "ic-sm")}${svgIcon("draw", "ic-xs")}<span>+${da}</span><span class="cash-val">+${ec} ${svgIcon("cash", "ic-xs")}</span>`);
  }
  if (ab === "combo") {
    const partnerShort = (p.partner || "").split(" ")[0].toUpperCase();
    const cb = Number(p.combo_bonus ?? 14);
    return wrap(`${svgIcon("combo", "ic-sm")}<span>${partnerShort}</span>${svgIcon("ibope", "ic-xs")}<span>+${cb}</span>`);
  }
  if (ab === "piao") {
    const thr = Number(p.threshold ?? 3);
    const wb = Number(p.win_bonus ?? 11);
    const disc = Boolean(p.discard_rivals);
    return wrap(`${svgIcon("piao", "ic-sm")}<span>&gt;${thr}: +${wb}${disc ? "/-1 MÃO" : ""}</span>`);
  }
  if (ab === "dado") {
    const thr = Number(p.win_threshold ?? 3);
    const wb = Number(p.win_bonus ?? 9);
    const disc = Boolean(p.discard_rival);
    return wrap(`${svgIcon("dado", "ic-sm")}<span>≥${thr}: +${wb}${disc ? "/-1 MÃO" : ""}</span>`);
  }
  if (ab === "boost_genre") {
    const gIcon = p.genre ? `genre_${p.genre}` : "trend_up";
    const addN = Number(p.add_cards ?? 3);
    return wrap(`${svgIcon("trend_up", "ic-sm")}${svgIcon(gIcon, "ic-xs")}<span>+${addN}</span>`);
  }
  if (ab === "drain_top") {
    const dr = Number(p.drain_amount ?? 3);
    return wrap(`${svgIcon("trend_down", "ic-sm")}<span>-${dr} MAIOR</span>`);
  }
  if (ab === "steal_cash") {
    const sa = Number(p.steal_amount ?? 3);
    return wrap(`${svgIcon("steal", "ic-sm")}<span class="cash-val">ROUBA ${sa} ${svgIcon("cash", "ic-xs")}</span>`);
  }
  if (ab === "shield") {
    const bb = Number(p.audience_bonus ?? 4);
    return wrap(`${svgIcon("shield", "ic-sm")}${bb > 0 ? `${svgIcon("ibope", "ic-xs")}<span>+${bb}</span>` : `<span>BLINDAGEM</span>`}`);
  }
  if (ab === "bonus_genre_count") {
    const gIcon = p.genre ? `genre_${p.genre}` : "ibope";
    const bp = Number(p.bonus_per_other ?? 7);
    return wrap(`${svgIcon(gIcon, "ic-xs")}${svgIcon("ibope", "ic-xs")}<span>+${bp}/PAR</span>`);
  }
  return wrap(`${svgIcon("ibope", "ic-sm")}<span>${card.base_success}</span>`);
}

function slotAbilityBannerHtml(card) {
  if (!card || card.ability_type === "intern") return "";
  const cat = getAbilityCategory(card.ability_type);
  const catId = card.ability_category || cat?.id;
  if (!catId || catId === "debut") return "";
  return cardAbilityBadgesHtml(card).replace('class="ab-banner ', 'class="ab-banner slot-ab-banner ');
}

const AUDIENCE_PLUS_PH = new Set([
  "per_turn",
  "max_total",
  "audience_bonus",
  "win_bonus",
  "miss_bonus",
  "break_bonus",
  "high_bonus",
  "combo_bonus",
  "solo_bonus",
  "bonus_per_other",
  "audience",
]);
const AUDIENCE_RAW_PH = new Set(["steal_per_rival"]);
const CASH_PLUS_PH = new Set(["cash_gain", "base_cash", "high_cash", "entry_cash", "cash"]);
const CASH_RAW_PH = new Set(["steal_amount"]);

function escapeTemplateHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function evalTemplateConditionals(text, params) {
  let out = "";
  let i = 0;
  const n = text.length;
  while (i < n) {
    if (text.slice(i, i + 3) === "#{?") {
      const colon = text.indexOf(":", i + 3);
      if (colon === -1) {
        out += text.slice(i);
        break;
      }
      const key = text.slice(i + 3, colon).trim();
      let depth = 1;
      let j = colon + 1;
      while (j < n && depth > 0) {
        if (text.slice(j, j + 2) === "#{") {
          depth += 1;
          j += 2;
          continue;
        }
        if (text[j] === "}") {
          depth -= 1;
          if (depth === 0) break;
        }
        j += 1;
      }
      if (depth === 0) {
        const body = text.slice(colon + 1, j);
        const val = params[key];
        const truthy = typeof val === "boolean" ? val : val !== undefined && val !== null && val !== "" && val !== 0 && val !== "0" && val !== false;
        if (truthy) {
          out += evalTemplateConditionals(body, params);
        }
        i = j + 1;
        continue;
      }
    }
    out += text[i];
    i += 1;
  }
  return out;
}

function resolveTemplateParams(card, abDef = null) {
  const abId = card?.ability_type || abDef?.id || "";
  const cfg = abDef || ABILITY_CATALOG[abId] || {};
  const merged = {};
  (cfg.params || []).forEach((pdef) => {
    if (pdef && pdef.default !== undefined) merged[pdef.key] = pdef.default;
  });
  Object.entries(cfg.values || {}).forEach(([k, v]) => {
    merged[k] = v;
  });
  Object.entries(card?.ability_param || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") merged[k] = v;
  });
  if (card?.genre && !merged.genre) merged.genre = card.genre;
  if (abId === "cash" && merged.cash_gain === undefined && card?.base_cash !== undefined) {
    merged.cash_gain = card.base_cash;
  }
  if (merged.per_turn !== undefined && merged.max_streak !== undefined) {
    const pt = Number(merged.per_turn);
    const ms = Number(merged.max_streak);
    if (!Number.isNaN(pt) && !Number.isNaN(ms)) merged.max_total = pt * ms;
  }
  if (merged.audience === undefined) {
    for (const ak of ["audience_bonus", "win_bonus", "combo_bonus", "per_turn", "break_bonus", "bonus_per_other"]) {
      if (merged[ak] !== undefined) {
        merged.audience = merged[ak];
        break;
      }
    }
  }
  if (merged.cash === undefined) {
    for (const ck of ["cash_gain", "entry_cash", "base_cash", "steal_amount"]) {
      if (merged[ck] !== undefined) {
        merged.cash = merged[ck];
        break;
      }
    }
  }
  return merged;
}

function formatAbilityTemplateHtml(template, card, abDef = null) {
  if (!template) return "";
  const params = resolveTemplateParams(card, abDef);
  const resolvedCond = evalTemplateConditionals(String(template), params);
  const safe = escapeTemplateHtml(resolvedCond);
  return safe.replace(/#\{([a-zA-Z0-9_]+)\}/g, (match, key) => {
    if (!(key in params)) {
      return `<code class="ph-unknown">#{${key}}</code>`;
    }
    const val = params[key];
    if (key === "timeslot") {
      const ts = TIMESLOT_GROUPS_UI[val] || TIMESLOT_GROUPS_UI.noite_nobre_madrugada;
      const icRow = ts.icons.map((ic) => sym(ic, "sym-brass")).join(" ");
      return `${icRow} <strong>${escapeTemplateHtml(ts.label)}</strong>`;
    }
    if (key === "genre") {
      const gId = String(val || card?.genre || "auditorio");
      const gLabel = GENRE_LABELS_UI[gId] || gId;
      return `${sym(`genre_${gId}`)} <strong>${escapeTemplateHtml(gLabel)}</strong>`;
    }
    if (key === "partner") {
      return `<strong>${escapeTemplateHtml(val || "seu parceiro")}</strong>`;
    }
    if (AUDIENCE_PLUS_PH.has(key)) {
      return ibopeValHtml(`+${val}`);
    }
    if (AUDIENCE_RAW_PH.has(key)) {
      return ibopeValHtml(String(val));
    }
    if (CASH_PLUS_PH.has(key)) {
      return cashValHtml(`+${val}`);
    }
    if (CASH_RAW_PH.has(key)) {
      return cashValHtml(String(val));
    }
    return `<strong>${escapeTemplateHtml(String(val))}</strong>`;
  });
}

// Concise, 100% dynamic card-specific ability lines powered by #{placeholder} templates!
function cardMechanicLines(card) {
  const ab = card.ability_type;
  const p = card.ability_param || {};

  if (ab === "intern") {
    return [
      {
        icon: "users",
        html: `Talento reserva entregue quando o baralho secou. Ao ser substituído, sai de jogo sem alterar baralhos de demanda.`,
      },
    ];
  }

  const cfg = ABILITY_CATALOG[ab];
  if (cfg && cfg.desc) {
    let icon = ABILITY_MAIN_ICON[ab] || "ibope";
    if (ab === "timeslot_bonus") {
      const ts = TIMESLOT_GROUPS_UI[p.timeslot] || TIMESLOT_GROUPS_UI.noite_nobre_madrugada;
      icon = ts.icons[0] || "slot_nobre";
    }
    const bodyHtml = formatAbilityTemplateHtml(cfg.desc, card, cfg);
    return [
      {
        icon,
        html: `<strong>${escapeTemplateHtml(cfg.name || ab)}:</strong> ${bodyHtml}`,
      },
    ];
  }
  return [];
}

function cardFluffText(card) {
  if (card.lore && card.lore.trim()) return card.lore.trim();
  const raw = (card.ability_text || "").trim();
  const split = raw.split(/[!?.]/);
  if (split.length > 1 && split[0].length <= 42) {
    return `${split[0].trim()}!`;
  }
  return `Clássico da TV brasileira (${card.label}${card.year ? `, ${card.year}` : ""}).`;
}

// Visual icon summaries for all 10 Broadcasters (100% pure integers, NO "força", green cash!)
function broadcasterVisualSummary(bId, bSpec = null) {
  const map = {
    globo: {
      passiveHtml: `${sym("slot_nobre", "sym-brass")} ganha ${ibopeValHtml("+7")} toda rodada.`,
      trumpHtml: `Repõe <strong>+3</strong> ${sym("draw", "sym-brass")} em um gênero e dá ${ibopeValHtml("+6")} às suas atrações desse gênero na rodada.`,
      trumpChip: `${svgIcon("trump", "ic-sm")}<span>+3</span>${svgIcon("draw", "ic-xs")}`,
    },
    sbt: {
      passiveHtml: `1º comercial rende ${cashValHtml("+1")} extra; ${sym("genre_auditorio")} ganha ${ibopeValHtml("+1")}; sorte ampliada em ${sym("piao")} e ${sym("dado")}.`,
      trumpHtml: `Recebe ${cashValHtml("+6")} imediatamente e ${ibopeValHtml("+8")} em ${sym("genre_auditorio")}/${sym("genre_infantil")}.`,
      trumpChip: `${svgIcon("trump", "ic-sm")}<span class="cash-val">+6 ${svgIcon("cash", "ic-xs")}</span>`,
    },
    record: {
      passiveHtml: `${sym("genre_dramaturgia")} e ${sym("genre_infantil")} custam ${cashValHtml("-1")}; atrações ${ceBadgeHtml("L", "ce-inline")} ganham ${ibopeValHtml("+3")}.`,
      trumpHtml: `Ignora Classificação Etária nesta rodada, ganha ${cashValHtml("+2")} e a atração baixada ganha ${ibopeValHtml("+14")}.`,
      trumpChip: `${svgIcon("trump", "ic-sm")}${svgIcon("unlock", "ic-xs")}<span>+14</span>`,
    },
    band: {
      passiveHtml: `${sym("slot_madrugada", "sym-brass")} gera ${cashValHtml("+1")} e ${ibopeValHtml("+4")} (${ibopeValHtml("+7")} nos turnos 7–10).`,
      trumpHtml: `Dobra o ${sym("ibope", "sym-ibope")} da ${sym("slot_madrugada", "sym-brass")} nesta rodada e rende ${cashValHtml("+3")}.`,
      trumpChip: `${svgIcon("trump", "ic-sm")}<span>2x</span>${svgIcon("slot_madrugada", "ic-xs")}`,
    },
    mtv: {
      passiveHtml: `Atrações ${ceBadgeHtml("16", "ce-inline")}/${ceBadgeHtml("18", "ce-inline")} ganham ${ibopeValHtml("+7")} (${ceBadgeHtml("14", "ce-inline")} ganha ${ibopeValHtml("+3")}).`,
      trumpHtml: `Sabota <strong>-4</strong> cartas de um baralho e dá ${ibopeValHtml("+8")} para ${ceBadgeHtml("16", "ce-inline")}/${ceBadgeHtml("18", "ce-inline")}.`,
      trumpChip: `${svgIcon("trump", "ic-sm")}<span>-4</span>${svgIcon("trend_down", "ic-xs")}`,
    },
    cultura: {
      passiveHtml: `Imune à fadiga ao Manter Grade; ${ceBadgeHtml("L", "ce-inline")} ou ${sym("genre_jornalismo")} ganham ${ibopeValHtml("+3")} em ${sym("slot_manha", "sym-brass")}/${sym("slot_tarde", "sym-brass")}.`,
      trumpHtml: `Repõe <strong>+2</strong> em dois baralhos e dá ${ibopeValHtml("+12")} na melhor atração de ${sym("slot_manha", "sym-brass")}/${sym("slot_tarde", "sym-brass")}.`,
      trumpChip: `${svgIcon("trump", "ic-sm")}<span>+2/+2</span>${svgIcon("trend_up", "ic-xs")}`,
    },
    redetv: {
      passiveHtml: `Ao Alugar Horário, ganha ${cashValHtml("+2")} extra, contrato dura <strong>-1 rd</strong> e Produções Independentes geram ${ibopeValHtml("+12")}.`,
      trumpHtml: `Rouba ${ibopeValHtml("12")} de cada rival no horário da sua maior Classificação Etária e ganha ${cashValHtml("+3")}.`,
      trumpChip: `${svgIcon("trump", "ic-sm")}${svgIcon("steal", "ic-xs")}<span>+12</span>`,
    },
    manchete: {
      passiveHtml: `${sym("genre_dramaturgia")}/${sym("genre_infantil")} em ${sym("slot_tarde", "sym-brass")}/${sym("slot_noite", "sym-brass")} ganham ${ibopeValHtml("+4")}; baixar ${sym("genre_dramaturgia")} repõe <strong>+1</strong> carta.`,
      trumpHtml: `Dá ${ibopeValHtml("+14")} à melhor atração de ${sym("genre_dramaturgia")}/${sym("genre_infantil")} e repõe <strong>+2</strong> em ambos os baralhos.`,
      trumpChip: `${svgIcon("trump", "ic-sm")}<span>+14</span>${svgIcon("genre_dramaturgia", "ic-xs")}`,
    },
    redevida: {
      passiveHtml: `${sym("shield", "sym-brass")} Blindagem permanente contra roubos/descartes; atrações ${ceBadgeHtml("L", "ce-inline")} ganham ${ibopeValHtml("+4")}.`,
      trumpHtml: `Todas as atrações ${ceBadgeHtml("L", "ce-inline")} ganham ${ibopeValHtml("+8")} na rodada e você recebe ${cashValHtml("+3")}.`,
      trumpChip: `${svgIcon("trump", "ic-sm")}${svgIcon("shield", "ic-xs")}<span>L +8</span>`,
    },
    tvbrasil: {
      passiveHtml: `${sym("genre_jornalismo")}/${sym("genre_esportes")} ganham ${ibopeValHtml("+4")}; em rodadas com Evento ativo, ganha ${cashValHtml("+1")}.`,
      trumpHtml: `Dá ${ibopeValHtml("+6")} em todas as suas atrações no ar e repõe <strong>+2</strong> cartas no menor baralho.`,
      trumpChip: `${svgIcon("trump", "ic-sm")}<span>+6</span>${svgIcon("tv", "ic-xs")}`,
    },
  };
  if (map[bId]) return map[bId];
  return {
    passiveHtml: bSpec?.passive_desc || "",
    trumpHtml: bSpec?.trump_desc || "",
    trumpChip: `${svgIcon("trump", "ic-sm")}<span>TRUNFO</span>`,
  };
}

window.CEIcons = {
  svgIcon,
  sym,
  cashValHtml,
  ibopeValHtml,
  ceBadgeHtml,
  broadcasterLogoHtml,
  demandBarsHtml,
  cardAbilityBadgesHtml,
  slotAbilityBannerHtml,
  cardMechanicLines,
  cardFluffText,
  broadcasterVisualSummary,
  ABILITY_CATEGORIES,
  setAbilityCatalog,
  setAbilityCategoryMap,
  getAbilityCategory,
  abilityCategoryBadgeHtml,
  formatAbilityTemplateHtml,
};
})();
