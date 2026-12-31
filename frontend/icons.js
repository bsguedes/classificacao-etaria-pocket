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
};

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

// Prominent Ability Banner on Hand Cards (pure integers, green cash, IBOPE icon)
function cardAbilityBadgesHtml(card) {
  const ab = card.ability_type;
  const p = card.ability_param || {};

  if (ab === "intern") {
    return `<div class="ab-banner ab-info">${svgIcon("users", "ic")}<span>TAPA-BURACO</span></div>`;
  }
  if (ab === "evergreen") {
    return `<div class="ab-banner ab-up">${svgIcon("evergreen", "ic")}${svgIcon("ibope", "ic-sm")}<span>+2/RD</span></div>`;
  }
  if (ab === "steal_share") {
    return `<div class="ab-banner ab-down">${svgIcon("steal", "ic")}${svgIcon("ibope", "ic-sm")}<span>+2 / ROUBA 2</span></div>`;
  }
  if (ab === "lead_in") {
    return `<div class="ab-banner ab-combo">${svgIcon("lead_in", "ic")}${svgIcon("ibope", "ic-sm")}<span>+5/+8</span></div>`;
  }
  if (ab === "break_contract") {
    return `<div class="ab-banner ab-piao">${svgIcon("unlock", "ic")}<span>QUEBRA (+6/+12)</span></div>`;
  }
  if (ab === "merchan") {
    return `<div class="ab-banner ab-cash">${svgIcon("cash", "ic")}<span>+1/+2 MERCHAN</span></div>`;
  }
  if (ab === "sabotage_rival_genre") {
    return `<div class="ab-banner ab-down">${svgIcon("trend_down", "ic")}${svgIcon("ibope", "ic-sm")}<span>+6 DRENA</span></div>`;
  }
  if (ab === "cash") {
    return `<div class="ab-banner ab-cash">${svgIcon("cash", "ic")}<span>+${card.base_success <= 3 ? "2/+1" : "1"}</span>${svgIcon("ibope", "ic-sm")}<span>+3</span></div>`;
  }
  if (ab === "draw") {
    return `<div class="ab-banner ab-info">${svgIcon("draw", "ic")}<span>+${p.count || 1}</span>${svgIcon("ibope", "ic-sm")}<span>+4</span></div>`;
  }
  if (ab === "all_draw") {
    return `<div class="ab-banner ab-info">${svgIcon("users", "ic")}${svgIcon("draw", "ic-sm")}<span>+1</span><span class="cash-val">+3 ${svgIcon("cash", "ic-xs")}</span></div>`;
  }
  if (ab === "combo") {
    const partnerShort = (p.partner || "").split(" ")[0].toUpperCase();
    return `<div class="ab-banner ab-combo">${svgIcon("combo", "ic")}<span>${partnerShort}</span>${svgIcon("ibope", "ic-sm")}<span>+14</span></div>`;
  }
  if (ab === "piao_discard") {
    return `<div class="ab-banner ab-piao">${svgIcon("piao", "ic")}<span>5–6: +12/-1 MÃO</span></div>`;
  }
  if (ab === "dado_discard") {
    return `<div class="ab-banner ab-dado">${svgIcon("dado", "ic")}<span>5–6: +14/-1 MÃO</span></div>`;
  }
  if (ab === "piao") {
    return `<div class="ab-banner ab-piao">${svgIcon("piao", "ic")}<span>&gt;${p.threshold || 3}</span>${svgIcon("ibope", "ic-sm")}<span>+11/+13</span></div>`;
  }
  if (ab === "dado") {
    return `<div class="ab-banner ab-dado">${svgIcon("dado", "ic")}${svgIcon("ibope", "ic-sm")}<span>+8/+10</span></div>`;
  }
  if (ab === "boost_genre") {
    const gIcon = p.genre ? `genre_${p.genre}` : "trend_up";
    return `<div class="ab-banner ab-up">${svgIcon("trend_up", "ic")}${svgIcon(gIcon, "ic-sm")}<span>+${(p.delta || 1) + 1}</span></div>`;
  }
  if (ab === "drain_top") {
    return `<div class="ab-banner ab-down">${svgIcon("trend_down", "ic")}<span>-3 MAIOR</span></div>`;
  }
  if (ab === "steal_cash") {
    return `<div class="ab-banner ab-down">${svgIcon("steal", "ic")}<span class="cash-val">2 ${svgIcon("cash", "ic-xs")}</span>${svgIcon("ibope", "ic-sm")}<span>+6</span></div>`;
  }
  if (ab === "shield") {
    return `<div class="ab-banner ab-info">${svgIcon("shield", "ic")}${svgIcon("ibope", "ic-sm")}<span>+4</span></div>`;
  }
  if (ab === "polemico") {
    return `<div class="ab-banner ab-down">${svgIcon("polemico", "ic")}${svgIcon("ibope", "ic-sm")}<span>+6 / -2</span></div>`;
  }
  if (ab === "night_bonus") {
    return `<div class="ab-banner ab-combo">${svgIcon("slot_noite", "ic")}${svgIcon("slot_nobre", "ic-sm")}${svgIcon("slot_madrugada", "ic-sm")}<span>+8</span></div>`;
  }
  if (ab === "morning_bonus") {
    return `<div class="ab-banner ab-cash">${svgIcon("slot_manha", "ic")}${svgIcon("slot_tarde", "ic-sm")}<span>+8</span></div>`;
  }
  if (ab === "bonus_genre_count") {
    const gIcon = p.genre ? `genre_${p.genre}` : "ibope";
    return `<div class="ab-banner ab-up">${svgIcon(gIcon, "ic-sm")}${svgIcon("ibope", "ic-sm")}<span>+7/PAR</span></div>`;
  }
  if (ab === "copy_prev") {
    return `<div class="ab-banner ab-combo">${svgIcon("copy", "ic")}${svgIcon("ibope", "ic-sm")}<span>+9</span></div>`;
  }
  return `<div class="ab-banner ab-info">${svgIcon("ibope", "ic")}<span>${card.base_success}</span></div>`;
}

// Concise card-specific ability lines (NO redundant base text, NO "força", pure integers, green cash!)
function cardMechanicLines(card) {
  const ab = card.ability_type;
  const p = card.ability_param || {};
  const lines = [];

  if (card.base_cash > 0) {
    lines.push({
      icon: "cash",
      html:
        card.base_success <= 3
          ? `Ao entrar no ar: gera ${cashValHtml("+2")}; ao rodar a grade: gera ${cashValHtml("+1")} e ${ibopeValHtml("+3")} por rodada.`
          : `Ao rodar a grade: gera ${cashValHtml(`+${card.base_cash}`)} e ${ibopeValHtml("+3")} por rodada.`,
    });
  }

  if (ab === "intern") {
    lines.push({
      icon: "users",
      html: `Talento reserva entregue quando o baralho secou. Ao ser substituído, sai de jogo sem alterar baralhos de demanda.`,
    });
  } else if (ab === "evergreen") {
    lines.push({
      icon: "evergreen",
      html: `<strong>Clássico Imortal:</strong> ganha ${ibopeValHtml("+2")} a cada rodada consecutiva no ar (até +8) e nunca sofre fadiga ao Manter Grade.`,
    });
  } else if (ab === "steal_share") {
    lines.push({
      icon: "steal",
      html: `<strong>Guerra de Audiência:</strong> ganha ${ibopeValHtml("+2")} e rouba ${ibopeValHtml("2")} de cada rival competindo no <strong>mesmo horário</strong>.`,
    });
  } else if (ab === "lead_in") {
    lines.push({
      icon: "lead_in",
      html: `<strong>Espera de Audiência:</strong> ganha ${ibopeValHtml("+5")} se o horário anterior tiver uma atração (ou ${ibopeValHtml("+8")} se o horário anterior render 20+ ${sym("ibope", "sym-ibope")}).`,
    });
  } else if (ab === "break_contract") {
    lines.push({
      icon: "unlock",
      html: `<strong>Quebra de Contrato:</strong> ganha ${ibopeValHtml("+6")} toda rodada; pode entrar por cima de um Horário Alugado sob ${sym("lock", "sym-brass")} contrato, encerrando-o e ganhando ${ibopeValHtml("+12")} na rodada.`,
    });
  } else if (ab === "merchan") {
    lines.push({
      icon: "cash",
      html: `<strong>Merchan ao Vivo:</strong> gera ${cashValHtml("+1")} por rodada (sobe para ${cashValHtml("+2")} se o baralho do gênero tiver 8+ cartas).`,
    });
  } else if (ab === "sabotage_rival_genre") {
    lines.push({
      icon: "trend_down",
      html: `<strong>Derrubar Concorrente:</strong> ao rodar a grade, gera ${ibopeValHtml("+6")} e remove <strong>1</strong> carta do baralho do gênero mais usado pelos rivais neste mesmo horário.`,
    });
  } else if (ab === "combo") {
    lines.push({
      icon: "combo",
      html: `Gera ${ibopeValHtml("+3")} sozinho — e se <strong>${p.partner}</strong> estiver no ar em qualquer emissora da mesa, sobe para ${ibopeValHtml("+14")} toda rodada.`,
    });
  } else if (ab === "piao_discard") {
    lines.push({
      icon: "piao",
      html: `<strong>Toda rodada ao rodar a grade:</strong> gira o Pião (1–6); resultado <strong>5 ou 6</strong> (4–6 no SBT) gera ${ibopeValHtml("+12")} e faz cada rival desprotegido descartar <strong>1</strong> ${sym("draw", "sym-brass")} aleatória da mão (1–4 gera ${ibopeValHtml("+2")}).`,
    });
  } else if (ab === "dado_discard") {
    lines.push({
      icon: "dado",
      html: `<strong>Toda rodada ao rodar a grade:</strong> rola o Dado (1–6); resultado <strong>5 ou 6</strong> (4–6 no SBT) gera ${ibopeValHtml("+14")} e faz o rival desprotegido com mais cartas descartar <strong>1</strong> ${sym("draw", "sym-brass")} aleatória da mão (1–4 gera ${ibopeValHtml("+3")}).`,
    });
  } else if (ab === "piao") {
    lines.push({
      icon: "piao",
      html: `Toda rodada ao rodar a grade: gira o Pião (1–6); resultado maior que <strong>${p.threshold || 3}</strong> gera ${ibopeValHtml("+11")} (${ibopeValHtml("+13")} em ${sym("slot_nobre", "sym-brass")}); caso contrário gera ${ibopeValHtml("+3")}.`,
    });
  } else if (ab === "dado") {
    lines.push({
      icon: "dado",
      html: `Toda rodada ao rodar a grade: rola o Dado pra Você; ao acertar, gera ${ibopeValHtml("+8")} (${ibopeValHtml("+10")} em ${sym("slot_nobre", "sym-brass")}).`,
    });
  } else if (ab === "steal_cash") {
    lines.push({
      icon: "steal",
      html: `Ao entrar no ar: rouba até ${cashValHtml("2")} do rival desprotegido com mais dinheiro; gera ${ibopeValHtml("+6")} toda rodada.`,
    });
  } else if (ab === "shield") {
    lines.push({
      icon: "shield",
      html: `Protege seu ${sym("cash", "sym-cash")}, sua mão e seu ${sym("ibope", "sym-ibope")} contra roubos e descartes enquanto estiver no ar, e gera ${ibopeValHtml("+4")} por rodada.`,
    });
  } else if (ab === "night_bonus") {
    lines.push({
      icon: "slot_noite",
      html: `Em ${sym("slot_noite", "sym-brass")}, ${sym("slot_nobre", "sym-brass")} ou ${sym("slot_madrugada", "sym-brass")}: ganha ${ibopeValHtml("+8")} toda rodada.`,
    });
  } else if (ab === "morning_bonus") {
    lines.push({
      icon: "slot_manha",
      html: `Em ${sym("slot_manha", "sym-brass")} ou ${sym("slot_tarde", "sym-brass")}: ganha ${ibopeValHtml("+8")} toda rodada.`,
    });
  } else if (ab === "boost_genre") {
    const gIcon = p.genre ? `genre_${p.genre}` : "trend_up";
    const d = (p.delta || 1) + 1;
    lines.push({
      icon: "trend_up",
      html: `Ao entrar no ar: repõe <strong>+${d}</strong> ${sym("draw", "sym-brass")} em ${sym(gIcon)}; ao rodar a grade, repõe <strong>+1</strong> carta se baralho < 8 e gera ${ibopeValHtml("+5")} se baralho ≥ 7.`,
    });
  } else if (ab === "drain_top") {
    lines.push({
      icon: "trend_down",
      html: `Ao entrar no ar: remove <strong>3</strong> cartas do maior baralho de demanda para a reserva.`,
    });
  } else if (ab === "draw") {
    lines.push({
      icon: "draw",
      html: `Ao entrar no ar: compra <strong>+${p.count || 1}</strong> ${sym("draw", "sym-brass")} extra para sua mão; gera ${ibopeValHtml("+4")} toda rodada.`,
    });
  } else if (ab === "all_draw") {
    lines.push({
      icon: "users",
      html: `Ao entrar no ar: todas as emissoras compram <strong>1</strong> ${sym("draw", "sym-brass")} e você ganha ${cashValHtml("+3")}; gera ${ibopeValHtml("+4")} toda rodada.`,
    });
  } else if (ab === "bonus_genre_count") {
    const gIcon = p.genre ? `genre_${p.genre}` : "ibope";
    lines.push({
      icon: "ibope",
      html: `Ao rodar a grade: ganha ${ibopeValHtml("+7")} para cada outra atração do mesmo gênero ${sym(gIcon)} na sua grade.`,
    });
  } else if (ab === "copy_prev") {
    lines.push({
      icon: "copy",
      html: `Ao rodar a grade: ganha ${ibopeValHtml("+9")} se o horário imediatamente anterior tiver uma atração.`,
    });
  } else if (ab === "polemico") {
    lines.push({
      icon: "polemico",
      html: `Ao entrar no ar: remove <strong>2</strong> cartas do maior baralho de demanda; gera ${ibopeValHtml("+6")} por rodada.`,
    });
  }
  return lines;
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
  cardMechanicLines,
  cardFluffText,
  broadcasterVisualSummary,
};
})();
