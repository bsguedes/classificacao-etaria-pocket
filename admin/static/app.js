// Classificação Etária Pocket — Local Admin Studio Client
const $ = (sel) => document.querySelector(sel);

const admin = {
  originalCards: [],
  cards: [],
  originalSettings: null,
  settings: null,
  originalAbilities: [],
  originalBroadcasters: [],
  originalEvents: [],
  originalBotProfiles: [],
  broadcasters: [],
  events: [],
  botParamDefs: [],
  botProfiles: [],
  independentShows: [],
  abilities: [],
  abilityCategories: {},
  timeslotGroups: {},
  abilityMap: {},
  filterAbCategory: "",
  genres: {},
  selectedCardId: null,
  selectedEventId: null,
  selectedBotId: null,
  sortCol: "id",
  sortDir: "asc",
};

const SLOT_DEFS = [
  { id: "manha", label: "Manhã", defCap: 15 },
  { id: "tarde", label: "Tarde", defCap: 20 },
  { id: "noite", label: "Noite", defCap: 20 },
  { id: "horario_nobre", label: "Nobre", defCap: 30 },
  { id: "madrugada", label: "Madrug.", defCap: 15 },
];

const AGE_RANK = { L: 0, "10": 1, "12": 2, "14": 3, "16": 4, "18": 5 };

function toast(msg, isErr = false) {
  const el = document.createElement("div");
  el.className = `toast ${isErr ? "err" : ""}`;
  el.textContent = msg;
  $("#toast-wrap").appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function isCardDirty(card) {
  const orig = admin.originalCards.find((c) => c.id === card.id);
  if (!orig) return true;
  return JSON.stringify(orig) !== JSON.stringify(card);
}

function isAbilityDirty(ab) {
  const orig = admin.originalAbilities.find((a) => a.id === ab.id);
  if (!orig) return true;
  return JSON.stringify(orig) !== JSON.stringify(ab);
}

function isBroadcasterDirty(b) {
  const orig = admin.originalBroadcasters.find((x) => x.id === b.id);
  if (!orig) return true;
  return JSON.stringify(orig) !== JSON.stringify(b);
}

function isEventDirty(ev) {
  const orig = admin.originalEvents.find((x) => x.id === ev.id);
  if (!orig) return true;
  return JSON.stringify(orig) !== JSON.stringify(ev);
}

function isBotDirty(bp) {
  const orig = admin.originalBotProfiles.find((x) => x.id === bp.id);
  if (!orig) return true;
  return JSON.stringify(orig) !== JSON.stringify(bp);
}

function countDirty() {
  let n = 0;
  for (const c of admin.cards) {
    if (isCardDirty(c)) n += 1;
  }
  for (const a of admin.abilities) {
    if (isAbilityDirty(a)) n += 1;
  }
  for (const b of admin.broadcasters) {
    if (isBroadcasterDirty(b)) n += 1;
  }
  for (const ev of admin.events) {
    if (isEventDirty(ev)) n += 1;
  }
  for (const bp of admin.botProfiles) {
    if (isBotDirty(bp)) n += 1;
  }
  if (admin.events.length !== admin.originalEvents.length) {
    n += Math.abs(admin.events.length - admin.originalEvents.length);
  }
  if (admin.botProfiles.length !== admin.originalBotProfiles.length) {
    n += Math.abs(admin.botProfiles.length - admin.originalBotProfiles.length);
  }
  if (JSON.stringify(admin.originalSettings) !== JSON.stringify(admin.settings)) {
    n += 1;
  }
  return n;
}

function updateDirtyUi() {
  const n = countDirty();
  $("#dirty-count").textContent = String(n);
  $("#dirty-pill").classList.toggle("hidden", n === 0);
  $("#btn-save").disabled = n === 0;
  $("#btn-revert").disabled = n === 0;
}

function formatParamSummary(card) {
  const p = card.ability_param || {};
  const ab = card.ability_type;
  if (ab === "timeslot_bonus") {
    const ts = admin.timeslotGroups[p.timeslot]?.short || p.timeslot || "Horário";
    return `${ts} · +${p.audience_bonus ?? 8}`;
  }
  if (ab === "prev_slot_bonus") {
    const hb = Number(p.high_bonus ?? 0);
    return hb > 0 ? `+${p.audience_bonus ?? 5}/+${hb}` : `+${p.audience_bonus ?? 8}`;
  }
  if (ab === "combo") return `${p.partner || "?"} · +${p.combo_bonus ?? 14}`;
  if (ab === "bonus_genre_count") {
    const g = admin.genres[p.genre]?.short || admin.genres[card.genre]?.short || "";
    return `${g} +${p.bonus_per_other ?? 7}/par`;
  }
  if (ab === "draw") return `+${p.count ?? 2} carta(s)`;
  if (ab === "all_draw") return `Todos +${p.draw_all ?? 1} · +${p.entry_cash ?? 3}$`;
  if (ab === "boost_genre") {
    const g = admin.genres[p.genre]?.short || admin.genres[card.genre]?.short || "";
    return `${g} +${p.add_cards ?? 3}`;
  }
  if (ab === "drain_top") return `-${p.drain_amount ?? 3} maior`;
  if (ab === "steal_cash") return `Rouba ${p.steal_amount ?? 3}$`;
  if (ab === "break_contract") return `Quebra +${p.break_bonus ?? 14}`;
  if (ab === "cash") return `+${p.cash_gain ?? 1}$/rd`;
  if (ab === "merchan") return `+${p.base_cash ?? 1}/+${p.high_cash ?? 2}$ (≥${p.demand_threshold ?? 8})`;
  if (ab === "evergreen") return `+${p.per_turn ?? 2}/rd (máx ${p.max_streak ?? 4})`;
  if (ab === "shield") return `Blindagem +${p.audience_bonus ?? 4}`;
  if (ab === "steal_share") return `Rouba ${p.steal_per_rival ?? 2}/rival`;
  if (ab === "sabotage_rival_genre") return `+${p.audience_bonus ?? 6} / -${p.drain_amount ?? 1}`;
  if (ab === "piao") return `>${p.threshold ?? 3}: +${p.win_bonus ?? 11}${p.discard_rivals ? " (-mão)" : ""}`;
  if (ab === "dado") return `≥${p.win_threshold ?? 3}: +${p.win_bonus ?? 9}${p.discard_rival ? " (-mão)" : ""}`;
  return "";
}

async function loadAdminState() {
  const res = await fetch("/api/admin/state");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();

  admin.originalCards = deepClone(data.cards);
  admin.cards = deepClone(data.cards);
  admin.originalSettings = deepClone(data.settings);
  admin.settings = deepClone(data.settings);
  admin.originalAbilities = deepClone(data.abilities);
  admin.originalBroadcasters = deepClone(data.broadcasters);
  admin.originalEvents = deepClone(data.events || []);
  admin.originalBotProfiles = deepClone(data.bot_profiles || []);
  admin.broadcasters = deepClone(data.broadcasters);
  admin.events = deepClone(data.events || []);
  admin.botParamDefs = data.bot_param_defs || [];
  admin.botProfiles = deepClone(data.bot_profiles || []);
  admin.independentShows = data.independent_shows;
  admin.abilities = deepClone(data.abilities);
  admin.abilityCategories = data.ability_categories || window.CEIcons?.ABILITY_CATEGORIES || {};
  admin.timeslotGroups = data.timeslot_groups || {};
  admin.abilityMap = Object.fromEntries(admin.abilities.map((a) => [a.id, a]));
  admin.genres = data.genres;

  populateFilters();
  renderAll();
}

function populateFilters() {
  const gSel = $("#col-f-genre");
  gSel.innerHTML = `<option value="">Todos</option>`;
  Object.values(admin.genres).forEach((g) => {
    const opt = document.createElement("option");
    opt.value = g.id;
    opt.textContent = g.short;
    gSel.appendChild(opt);
  });

  const aSel = $("#col-f-ability");
  aSel.innerHTML = `<option value="">Todas (${admin.abilities.length})</option>`;
  admin.abilities.forEach((a) => {
    const opt = document.createElement("option");
    opt.value = a.id;
    opt.textContent = a.name;
    aSel.appendChild(opt);
  });
}

function renderAll() {
  admin.abilityMap = Object.fromEntries(admin.abilities.map((a) => [a.id, a]));
  if (window.CEIcons?.setAbilityCatalog) {
    window.CEIcons.setAbilityCatalog(admin.abilities);
  } else if (window.CEIcons?.setAbilityCategoryMap) {
    const catMap = Object.fromEntries(admin.abilities.map((a) => [a.id, a.category || "on_run"]));
    window.CEIcons.setAbilityCategoryMap(catMap);
  }
  $("#tab-cards-count").textContent = String(admin.cards.length);
  $("#tab-abilities-count").textContent = String(admin.abilities.length);
  $("#tab-events-count").textContent = String(admin.events.length);
  $("#tab-bots-count").textContent = String(admin.botProfiles.length);
  renderSummaryStrip();
  renderCardsTable();
  renderInspector();
  renderAbilitiesTab();
  renderEventsTable();
  renderEventInspector();
  renderBotsTable();
  renderBotInspector();
  renderSettingsTab();
  renderLabHistograms();
  updateDirtyUi();
}

function renderBotsTable() {
  const tbody = $("#bots-tbody");
  if (!tbody) return;
  const q = ($("#filter-bot-search")?.value || "").trim().toLowerCase();
  tbody.innerHTML = "";

  const list = admin.botProfiles.filter((bp) => {
    if (!q) return true;
    return `${bp.id} ${bp.name} ${bp.desc}`.toLowerCase().includes(q);
  });

  list.forEach((bp) => {
    const tr = document.createElement("tr");
    tr.className = `${bp.id === admin.selectedBotId ? "selected" : ""} ${isBotDirty(bp) ? "dirty" : ""}`;
    const p = bp.params || {};
    const tags = [
      `Dem:${p.draft_demand_w ?? 1}`,
      `Hate:${p.draft_hate_w ?? 1}`,
      `Custo:${p.play_cost_w ?? 1}`,
      `Nobre:${p.play_cap_exp ?? 1}`,
      `Trunfo:R${p.trump_min_turn ?? 5}`,
      `Ruído:${p.noise ?? 0.6}`,
    ]
      .map((t) => `<span class="ev-badge-pill">${t}</span>`)
      .join("");

    tr.innerHTML = `
      <td>
        <div class="card-title">${bp.name}</div>
        <div class="card-sub">${bp.id} • ${(bp.desc || "").slice(0, 72)}${(bp.desc || "").length > 72 ? "..." : ""}</div>
      </td>
      <td style="text-align:center"><input type="checkbox" data-bot-game="${bp.id}" ${bp.use_in_game ? "checked" : ""} /></td>
      <td style="text-align:center"><input type="checkbox" data-bot-sim="${bp.id}" ${bp.use_in_sim ? "checked" : ""} /></td>
      <td>${tags}</td>
    `;

    tr.querySelector("[data-bot-game]").addEventListener("click", (e) => {
      e.stopPropagation();
      bp.use_in_game = e.target.checked;
      renderBotsTable();
      renderBotInspector();
      updateDirtyUi();
    });
    tr.querySelector("[data-bot-sim]").addEventListener("click", (e) => {
      e.stopPropagation();
      bp.use_in_sim = e.target.checked;
      renderBotsTable();
      renderBotInspector();
      updateDirtyUi();
    });
    tr.addEventListener("click", () => {
      admin.selectedBotId = bp.id;
      renderBotsTable();
      renderBotInspector();
    });
    tbody.appendChild(tr);
  });
}

function renderBotInspector() {
  const box = $("#bot-inspector");
  if (!box) return;
  const bp = admin.botProfiles.find((x) => x.id === admin.selectedBotId);
  if (!bp) {
    box.innerHTML = `<div class="inspector-empty">Selecione um bot na tabela para parametrizar pesos de Draft, Programação, Habilidades, Aluguel e Trunfo.</div>`;
    return;
  }

  const groups = {};
  admin.botParamDefs.forEach((pd) => {
    const g = pd.group || "Geral";
    if (!groups[g]) groups[g] = [];
    groups[g].push(pd);
  });

  const groupsHtml = Object.entries(groups)
    .map(([gName, defs]) => {
      const rows = defs
        .map((pd) => {
          const val = bp.params?.[pd.key] ?? pd.min;
          return `<div class="bot-param-row">
            <label>${pd.label}</label>
            <input type="range" min="${pd.min}" max="${pd.max}" step="${pd.step}" value="${val}" data-bp-range="${pd.key}" />
            <input type="number" min="${pd.min}" max="${pd.max}" step="${pd.step}" value="${val}" data-bp-num="${pd.key}" />
          </div>`;
        })
        .join("");
      return `<div class="params-box">
        <div class="box-kicker" style="font-size:0.8rem;margin-bottom:6px">${gName.toUpperCase()}</div>
        ${rows}
      </div>`;
    })
    .join("");

  box.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;border-bottom:1px solid var(--line-soft);padding-bottom:8px">
      <div>
        <span class="ab-code">${bp.id}</span>
        ${isBotDirty(bp) ? `<span class="dirty-pill" style="margin-left:6px">MODIFICADO</span>` : ""}
      </div>
      <div style="display:flex;gap:6px">
        <button id="btn-dup-bot" class="btn btn-xs btn-outline" type="button">DUPLICAR</button>
        <button id="btn-del-bot" class="btn btn-xs btn-outline" type="button" ${admin.botProfiles.length <= 1 ? "disabled" : ""}>EXCLUIR</button>
      </div>
    </div>

    <div class="field">
      <label>Nome do Perfil de Bot</label>
      <input id="bpi-name" type="text" value="${(bp.name || "").replace(/"/g, "&quot;")}" />
    </div>
    <div class="field">
      <label>Descrição da Estratégia</label>
      <textarea id="bpi-desc" rows="2">${bp.desc || ""}</textarea>
    </div>

    <div class="ev-flag-grid">
      <label class="ev-flag-label"><input id="bpi-game" type="checkbox" ${bp.use_in_game ? "checked" : ""} /> Usar em Partidas (Solo/Online)</label>
      <label class="ev-flag-label"><input id="bpi-sim" type="checkbox" ${bp.use_in_sim ? "checked" : ""} /> Usar nas Simulações Locais</label>
    </div>

    ${groupsHtml}

    <div style="display:flex;gap:8px;justify-content:flex-end">
      <button id="btn-reset-bot" class="btn btn-xs btn-outline" type="button" ${isBotDirty(bp) ? "" : "disabled"}>RESTAURAR BOT</button>
    </div>
  `;

  $("#bpi-name").addEventListener("input", (e) => {
    bp.name = e.target.value;
    renderBotsTable();
    updateDirtyUi();
  });
  $("#bpi-desc").addEventListener("input", (e) => {
    bp.desc = e.target.value;
    renderBotsTable();
    updateDirtyUi();
  });
  $("#bpi-game").addEventListener("change", (e) => {
    bp.use_in_game = e.target.checked;
    renderBotsTable();
    updateDirtyUi();
  });
  $("#bpi-sim").addEventListener("change", (e) => {
    bp.use_in_sim = e.target.checked;
    renderBotsTable();
    updateDirtyUi();
  });

  admin.botParamDefs.forEach((pd) => {
    const rng = box.querySelector(`[data-bp-range="${pd.key}"]`);
    const num = box.querySelector(`[data-bp-num="${pd.key}"]`);
    const applyVal = (raw) => {
      const parsed = pd.is_int ? parseInt(raw, 10) : parseFloat(raw);
      if (Number.isNaN(parsed)) return;
      const clamped = Math.max(pd.min, Math.min(pd.max, parsed));
      bp.params[pd.key] = clamped;
      rng.value = clamped;
      num.value = clamped;
      renderBotsTable();
      updateDirtyUi();
    };
    rng?.addEventListener("input", () => applyVal(rng.value));
    num?.addEventListener("input", () => applyVal(num.value));
  });

  $("#btn-dup-bot")?.addEventListener("click", () => {
    const copy = deepClone(bp);
    copy.id = `${bp.id}_${admin.botProfiles.length + 1}`;
    copy.name = `${bp.name} (Cópia)`;
    admin.botProfiles.push(copy);
    admin.selectedBotId = copy.id;
    renderAll();
  });
  $("#btn-del-bot")?.addEventListener("click", () => {
    if (admin.botProfiles.length <= 1) return;
    admin.botProfiles = admin.botProfiles.filter((x) => x.id !== bp.id);
    admin.selectedBotId = admin.botProfiles[0]?.id || null;
    renderAll();
  });
  $("#btn-reset-bot")?.addEventListener("click", () => {
    const orig = admin.originalBotProfiles.find((x) => x.id === bp.id);
    if (!orig) return;
    const idx = admin.botProfiles.findIndex((x) => x.id === bp.id);
    admin.botProfiles[idx] = deepClone(orig);
    renderBotsTable();
    renderBotInspector();
    updateDirtyUi();
  });
}

function summarizeEventEffects(ev) {
  const pills = [];
  if (ev.cash_all) pills.push(`+${ev.cash_all}$ todos`);
  if (ev.discount_all) pills.push(`-${ev.discount_all}$ geral`);
  if (ev.discount_genre) pills.push(`-1$ ${admin.genres[ev.discount_genre]?.short || ev.discount_genre}`);
  if (ev.extra_commercial_cash) pills.push(`Comercial +${ev.extra_commercial_cash}$`);
  if (ev.extra_indie_cash) pills.push(`Aluguel +${ev.extra_indie_cash}$`);
  if (ev.ignore_age) pills.push("C.E. Livre");
  if (ev.no_fatigue) pills.push("Sem Fadiga");
  if (ev.double_combos) pills.push("Combos 2x");
  if (ev.prime_jornalismo_double) pills.push("Jornal 2x Nobre");
  if (ev.adult_power_bonus) pills.push(`16/18 +${ev.adult_power_bonus}`);
  if (ev.livre_power_bonus) pills.push(`L +${ev.livre_power_bonus}`);
  if (ev.livre_bonus_cash) pills.push(`L +${ev.livre_bonus_cash}$`);
  if (ev.slot_winner_bonus) pills.push(`Líder +${ev.slot_winner_bonus}`);
  if (ev.cap_multiplier && Number(ev.cap_multiplier) !== 1) pills.push(`Tetos ×${ev.cap_multiplier}`);
  if (ev.slot_caps && Object.keys(ev.slot_caps).length) {
    Object.entries(ev.slot_caps).forEach(([s, v]) => pills.push(`${s}:${v}`));
  }
  if (ev.discard_rule) pills.push(`Descarte: ${ev.discard_rule}`);
  return pills;
}

function renderEventsTable() {
  const tbody = $("#events-tbody");
  if (!tbody) return;
  const q = ($("#filter-ev-search")?.value || "").trim().toLowerCase();
  const fEn = $("#filter-ev-enabled")?.value || "";
  tbody.innerHTML = "";

  const list = admin.events.filter((ev) => {
    const isEnabled = ev.enabled !== false;
    if (fEn === "on" && !isEnabled) return false;
    if (fEn === "off" && isEnabled) return false;
    if (q) {
      const hay = `${ev.id} ${ev.title} ${ev.desc}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  list.forEach((ev) => {
    const isEnabled = ev.enabled !== false;
    const tr = document.createElement("tr");
    tr.className = `${ev.id === admin.selectedEventId ? "selected" : ""} ${isEventDirty(ev) ? "dirty" : ""}`;
    if (!isEnabled) tr.style.opacity = "0.52";

    const deltasHtml = Object.entries(ev.stack_deltas || {})
      .filter(([, v]) => Number(v) !== 0)
      .map(([g, v]) => {
        const gm = admin.genres[g] || { short: g, color: "#d4a853" };
        return `<span class="ev-badge-pill" style="border-left:3px solid ${gm.color};color:${Number(v) > 0 ? "var(--cash)" : "var(--ibope)"}">${gm.short} ${Number(v) > 0 ? "+" : ""}${v}</span>`;
      })
      .join("");

    const fxHtml = summarizeEventEffects(ev)
      .map((p) => `<span class="ev-badge-pill">${p}</span>`)
      .join("");

    tr.innerHTML = `
      <td><input type="checkbox" data-toggle-ev="${ev.id}" ${isEnabled ? "checked" : ""} /></td>
      <td>
        <div class="card-title" style="border-left:3px solid ${ev.accent || "#d4a853"};padding-left:6px">${ev.title}</div>
        <div class="card-sub" style="padding-left:9px">${ev.id}</div>
      </td>
      <td style="font-family:var(--font-mono);text-align:center">R${ev.min_turn || 1}</td>
      <td>${deltasHtml || `<span class="muted">—</span>`}</td>
      <td>${fxHtml || `<span class="muted">—</span>`}</td>
    `;

    tr.querySelector("[data-toggle-ev]").addEventListener("click", (e) => {
      e.stopPropagation();
      ev.enabled = e.target.checked;
      renderEventsTable();
      renderEventInspector();
      updateDirtyUi();
    });

    tr.addEventListener("click", () => {
      admin.selectedEventId = ev.id;
      renderEventsTable();
      renderEventInspector();
    });
    tbody.appendChild(tr);
  });
}

function renderEventInspector() {
  const box = $("#event-inspector");
  if (!box) return;
  const ev = admin.events.find((x) => x.id === admin.selectedEventId);
  if (!ev) {
    box.innerHTML = `<div class="inspector-empty">Selecione um evento na tabela para editar seus efeitos, baralhos, tetos e rodada mínima.</div>`;
    return;
  }

  const isEnabled = ev.enabled !== false;
  const deltaInputs = Object.values(admin.genres)
    .map((g) => {
      const val = ev.stack_deltas?.[g.id] ?? 0;
      return `<div class="field" style="margin-bottom:0">
        <label style="color:${g.color}">${g.short}</label>
        <input type="number" min="-6" max="6" value="${val}" data-ev-delta="${g.id}" style="text-align:center" />
      </div>`;
    })
    .join("");

  const slotCapInputs = SLOT_DEFS.map((sl) => {
    const cur = ev.slot_caps?.[sl.id] ?? "";
    return `<div class="field" style="margin-bottom:0">
      <label>${sl.label} (${sl.defCap})</label>
      <input type="number" min="5" max="60" placeholder="${sl.defCap}" value="${cur}" data-ev-cap="${sl.id}" style="text-align:center" />
    </div>`;
  }).join("");

  const discGenreOpts = Object.values(admin.genres)
    .map((g) => `<option value="${g.id}" ${ev.discount_genre === g.id ? "selected" : ""}>${g.name}</option>`)
    .join("");

  box.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;border-bottom:1px solid var(--line-soft);padding-bottom:8px">
      <div>
        <span class="ab-code">${ev.id}</span>
        ${isEventDirty(ev) ? `<span class="dirty-pill" style="margin-left:6px">MODIFICADO</span>` : ""}
      </div>
      <label class="ev-flag-label"><input id="evi-enabled" type="checkbox" ${isEnabled ? "checked" : ""} /> Ativo no baralho</label>
    </div>

    <div class="field">
      <label>Título do Evento</label>
      <input id="evi-title" type="text" value="${(ev.title || "").replace(/"/g, "&quot;")}" />
    </div>
    <div class="field">
      <label>Descrição (Tela de Evento &amp; Manual)</label>
      <textarea id="evi-desc" rows="2">${ev.desc || ""}</textarea>
    </div>

    <div class="insp-grid">
      <div class="field">
        <label>Rodada Mínima (min_turn)</label>
        <input id="evi-min-turn" type="number" min="1" max="20" value="${ev.min_turn || 1}" />
      </div>
      <div class="field">
        <label>Cor de Destaque</label>
        <input id="evi-accent" type="color" value="${ev.accent || "#d4a853"}" style="height:36px;padding:2px" />
      </div>
    </div>

    <div class="params-box">
      <div class="box-kicker" style="font-size:0.8rem;margin-bottom:6px">ALTERAÇÃO NOS 5 BARALHOS DE DEMANDA (-6 a +6)</div>
      <div class="ev-delta-grid">${deltaInputs}</div>
    </div>

    <div class="insp-grid">
      <div class="field">
        <label>Caixa p/ Todos</label>
        <input id="evi-cash-all" type="number" min="0" max="10" value="${ev.cash_all || 0}" />
      </div>
      <div class="field">
        <label>Desconto Geral</label>
        <input id="evi-disc-all" type="number" min="0" max="5" value="${ev.discount_all || 0}" />
      </div>
      <div class="field">
        <label>Extra Comerciais</label>
        <input id="evi-extra-comm" type="number" min="0" max="5" value="${ev.extra_commercial_cash || 0}" />
      </div>
      <div class="field">
        <label>Extra Aluguel Horário</label>
        <input id="evi-extra-indie" type="number" min="0" max="5" value="${ev.extra_indie_cash || 0}" />
      </div>
      <div class="field">
        <label>Bônus C.E. 16/18</label>
        <input id="evi-adult-bonus" type="number" min="0" max="20" value="${ev.adult_power_bonus || 0}" />
      </div>
      <div class="field">
        <label>Bônus C.E. Livre</label>
        <input id="evi-livre-bonus" type="number" min="0" max="20" value="${ev.livre_power_bonus || 0}" />
      </div>
      <div class="field">
        <label>Caixa C.E. Livre</label>
        <input id="evi-livre-cash" type="number" min="0" max="10" value="${ev.livre_bonus_cash || 0}" />
      </div>
      <div class="field">
        <label>Bônus Líder / Horário</label>
        <input id="evi-win-bonus" type="number" min="0" max="10" value="${ev.slot_winner_bonus || 0}" />
      </div>
      <div class="field">
        <label>Desconto em Gênero</label>
        <select id="evi-disc-genre"><option value="">Nenhum</option>${discGenreOpts}</select>
      </div>
      <div class="field">
        <label>Regra de Descarte de Mão</label>
        <select id="evi-discard-rule">
          <option value="" ${!ev.discard_rule ? "selected" : ""}>Nenhuma</option>
          <option value="over_2" ${ev.discard_rule === "over_2" ? "selected" : ""}>Mão &gt; 2 cartas (-1)</option>
          <option value="non_last" ${ev.discard_rule === "non_last" ? "selected" : ""}>Exceto último (-1; último +2$)</option>
          <option value="hoarders_4" ${ev.discard_rule === "hoarders_4" ? "selected" : ""}>Mão &ge; 4 cartas (-1)</option>
        </select>
      </div>
      <div class="field">
        <label>Multiplicador de Tetos (0.2–2.0)</label>
        <input id="evi-cap-mult" type="number" step="0.1" min="0.2" max="2.0" value="${ev.cap_multiplier ?? 1}" />
      </div>
    </div>

    <div class="ev-flag-grid">
      <label class="ev-flag-label"><input id="evi-ignore-age" type="checkbox" ${ev.ignore_age ? "checked" : ""} /> Ignorar C.E.</label>
      <label class="ev-flag-label"><input id="evi-no-fatigue" type="checkbox" ${ev.no_fatigue ? "checked" : ""} /> Sem fadiga ao Manter</label>
      <label class="ev-flag-label"><input id="evi-double-combos" type="checkbox" ${ev.double_combos ? "checked" : ""} /> Dobrar Combos</label>
      <label class="ev-flag-label"><input id="evi-prime-jornal" type="checkbox" ${ev.prime_jornalismo_double ? "checked" : ""} /> Jornal 2x no Nobre</label>
    </div>

    <div class="params-box">
      <div class="box-kicker" style="font-size:0.8rem;margin-bottom:6px">OVERRIDE DE TETOS DE IBOPE POR HORÁRIO (vazio = padrão)</div>
      <div class="ev-delta-grid">${slotCapInputs}</div>
    </div>

    <div style="display:flex;gap:8px;justify-content:flex-end">
      <button id="btn-reset-event" class="btn btn-xs btn-outline" type="button" ${isEventDirty(ev) ? "" : "disabled"}>RESTAURAR EVENTO</button>
    </div>
  `;

  const syncEv = () => {
    ev.enabled = $("#evi-enabled").checked;
    ev.title = $("#evi-title").value;
    ev.desc = $("#evi-desc").value;
    ev.min_turn = Math.max(1, Math.min(20, parseInt($("#evi-min-turn").value, 10) || 1));
    ev.accent = $("#evi-accent").value;

    const deltas = {};
    box.querySelectorAll("[data-ev-delta]").forEach((inp) => {
      const v = parseInt(inp.value, 10) || 0;
      if (v !== 0) deltas[inp.dataset.evDelta] = Math.max(-6, Math.min(6, v));
    });
    ev.stack_deltas = deltas;

    const setIntOrDel = (key, sel) => {
      const v = parseInt($(sel).value, 10) || 0;
      if (v > 0) ev[key] = v;
      else delete ev[key];
    };
    setIntOrDel("cash_all", "#evi-cash-all");
    setIntOrDel("discount_all", "#evi-disc-all");
    setIntOrDel("extra_commercial_cash", "#evi-extra-comm");
    setIntOrDel("extra_indie_cash", "#evi-extra-indie");
    setIntOrDel("adult_power_bonus", "#evi-adult-bonus");
    setIntOrDel("livre_power_bonus", "#evi-livre-bonus");
    setIntOrDel("livre_bonus_cash", "#evi-livre-cash");
    setIntOrDel("slot_winner_bonus", "#evi-win-bonus");

    const dg = $("#evi-disc-genre").value;
    if (dg) ev.discount_genre = dg;
    else delete ev.discount_genre;

    const dr = $("#evi-discard-rule").value;
    if (dr) ev.discard_rule = dr;
    else delete ev.discard_rule;

    const cm = parseFloat($("#evi-cap-mult").value);
    if (!Number.isNaN(cm) && Math.abs(cm - 1.0) > 0.001) ev.cap_multiplier = cm;
    else delete ev.cap_multiplier;

    const setBoolOrDel = (key, sel) => {
      if ($(sel).checked) ev[key] = true;
      else delete ev[key];
    };
    setBoolOrDel("ignore_age", "#evi-ignore-age");
    setBoolOrDel("no_fatigue", "#evi-no-fatigue");
    setBoolOrDel("double_combos", "#evi-double-combos");
    setBoolOrDel("prime_jornalismo_double", "#evi-prime-jornal");

    const caps = {};
    box.querySelectorAll("[data-ev-cap]").forEach((inp) => {
      const raw = inp.value.trim();
      if (raw !== "") {
        const v = parseInt(raw, 10);
        if (!Number.isNaN(v) && v >= 5) caps[inp.dataset.evCap] = v;
      }
    });
    if (Object.keys(caps).length) ev.slot_caps = caps;
    else delete ev.slot_caps;

    renderEventsTable();
    updateDirtyUi();
  };

  box.querySelectorAll("input, select, textarea").forEach((el) => {
    el.addEventListener("input", syncEv);
    el.addEventListener("change", syncEv);
  });

  $("#btn-reset-event")?.addEventListener("click", () => {
    const orig = admin.originalEvents.find((x) => x.id === ev.id);
    if (!orig) return;
    const idx = admin.events.findIndex((x) => x.id === ev.id);
    admin.events[idx] = deepClone(orig);
    renderEventsTable();
    renderEventInspector();
    updateDirtyUi();
  });
}

function renderHistogram({ containerSel, statsSel, minVal, maxVal, getter, barClass, prefix }) {
  const wrap = $(containerSel);
  const statsEl = $(statsSel);
  if (!wrap) return;

  const buckets = new Map();
  for (let v = minVal; v <= maxVal; v++) buckets.set(v, []);

  const nums = [];
  admin.cards.forEach((c) => {
    const val = Number(getter(c));
    if (Number.isNaN(val)) return;
    nums.push(val);
    if (!buckets.has(val)) buckets.set(val, []);
    buckets.get(val).push(c.name);
  });

  const keys = [...buckets.keys()].sort((a, b) => a - b);
  const maxCount = Math.max(1, ...keys.map((k) => buckets.get(k).length));
  const total = Math.max(1, nums.length);
  const avg = nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2) : "0.00";
  const sorted = [...nums].sort((a, b) => a - b);
  const med = sorted.length
    ? sorted.length % 2
      ? sorted[Math.floor(sorted.length / 2)]
      : ((sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2).toFixed(1)
    : "0";

  if (statsEl) {
    statsEl.textContent = `Média: ${avg} • Mediana: ${med} • Total: ${nums.length}`;
  }

  wrap.innerHTML = keys
    .map((k) => {
      const names = buckets.get(k);
      const count = names.length;
      const pct = Math.round((count / maxCount) * 100);
      const sharePct = ((count / total) * 100).toFixed(0);
      const tip = count
        ? `${prefix}${k}: ${count} carta(s) (${sharePct}%)\n${names.slice(0, 12).join(", ")}${names.length > 12 ? "..." : ""}`
        : `${prefix}${k}: 0 cartas`;
      return `
        <div class="hist-col" title="${tip.replace(/"/g, "&quot;")}">
          <span class="hist-count ${count === 0 ? "zero" : ""}">${count}</span>
          <div class="hist-bar-track">
            <div class="hist-bar ${count === 0 ? "zero" : barClass}" style="height:${count === 0 ? 2 : Math.max(6, pct)}%"></div>
          </div>
          <span class="hist-label">${prefix}${k}</span>
        </div>
      `;
    })
    .join("");
}

function renderLabHistograms() {
  const costs = admin.cards.map((c) => Number(c.cost) || 0);
  const minCost = Math.min(0, ...costs);
  const maxCost = Math.max(9, ...costs);
  renderHistogram({
    containerSel: "#hist-cost",
    statsSel: "#hist-cost-stats",
    minVal: minCost,
    maxVal: maxCost,
    getter: (c) => c.cost,
    barClass: "cash",
    prefix: "",
  });

  renderHistogram({
    containerSel: "#hist-ibope",
    statsSel: "#hist-ibope-stats",
    minVal: 2,
    maxVal: 8,
    getter: (c) => c.ibope,
    barClass: "ibope",
    prefix: "",
  });
}

const ABILITY_ICON_MAP = {
  cash: { icon: "cash", color: "#4ade80" },
  merchan: { icon: "cash", color: "#4ade80" },
  combo: { icon: "combo", color: "#e9d5ff" },
  evergreen: { icon: "evergreen", color: "#d4a853" },
  prev_slot_bonus: { icon: "lead_in", color: "#93c5fd" },
  timeslot_bonus: { icon: "cat_slot_passive", color: "#c7d2fe" },
  steal_share: { icon: "steal", color: "#fca5a5" },
  break_contract: { icon: "unlock", color: "#fde68a" },
  boost_genre: { icon: "trend_up", color: "#6ee7b7" },
  sabotage_rival_genre: { icon: "trend_down", color: "#fca5a5" },
  steal_cash: { icon: "steal", color: "#4ade80" },
  shield: { icon: "shield", color: "#93c5fd" },
  drain_top: { icon: "trend_down", color: "#fca5a5" },
  draw: { icon: "draw", color: "#60a5fa" },
  all_draw: { icon: "users", color: "#60a5fa" },
  bonus_genre_count: { icon: "ibope", color: "#fda4af" },
  piao: { icon: "piao", color: "#f9a8d4" },
  dado: { icon: "dado", color: "#93c5fd" },
};

function abilityIconHtml(abId, cls = "ic-sm") {
  const m = ABILITY_ICON_MAP[abId] || { icon: "ibope", color: "#d4a853" };
  const svg = window.CEIcons?.svgIcon ? window.CEIcons.svgIcon(m.icon, cls) : "";
  return `<span style="color:${m.color};display:inline-flex;align-items:center">${svg}</span>`;
}

function cardToPreviewModel(card) {
  return {
    ...card,
    base_success: Number(card.ibope ?? 4),
    base_cash: card.ability_type === "cash" ? Number(card.ability_param?.cash_gain ?? 1) : 0,
    effective_cost: Number(card.cost ?? 0),
  };
}

function renderLiveCardPreviewHtml(card) {
  const gen = admin.genres[card.genre] || { color: "#d4a853", icon: "tv", name: card.genre };
  const svgFn = window.CEIcons?.svgIcon || (() => "");
  const ribbonHtml = window.CEIcons?.cardAbilityBadgesHtml
    ? window.CEIcons.cardAbilityBadgesHtml(cardToPreviewModel(card))
    : "";
  return `
    <div class="admin-tv-card" style="--card-genre-color:${gen.color}">
      <div class="admin-tv-img-wrap">
        <img class="card-art" src="/media/cards/${encodeURIComponent(card.img)}" alt="${card.name}" onerror="this.style.visibility='hidden'" />
        <span class="admin-cost-tag"><span>${card.cost}</span>${svgFn("cash", "ic-sm")}</span>
        <span class="admin-ibope-tag"><span>${card.ibope}</span>${svgFn("ibope", "ic-sm")}</span>
        <span class="admin-genre-corner" title="${gen.name}">${svgFn(gen.icon, "ic-xs")}</span>
        <img class="admin-ce-corner" src="/media/assets/icons/${card.age}.png" alt="${card.age}" />
      </div>
      <div class="admin-tv-body">
        <div class="admin-tv-name">${card.name}</div>
        ${ribbonHtml}
      </div>
    </div>
  `;
}

function renderAbilityRibbonPreviewHtml(ab, sampleCard) {
  const synthetic = sampleCard
    ? cardToPreviewModel(sampleCard)
    : {
        id: 0,
        name: ab.name,
        genre: "auditorio",
        base_success: 4,
        base_cash: ab.id === "cash" ? Number(ab.values?.cash_gain ?? 1) : 0,
        ability_type: ab.id,
        ability_param: { ...(ab.values || {}), partner: "Parceiro", timeslot: "horario_nobre", genre: "auditorio" },
      };
  const ribbonHtml = window.CEIcons?.cardAbilityBadgesHtml
    ? window.CEIcons.cardAbilityBadgesHtml(synthetic)
    : "";
  const resolvedDescHtml = window.CEIcons?.formatAbilityTemplateHtml
    ? window.CEIcons.formatAbilityTemplateHtml(ab.desc || "", synthetic, ab)
    : ab.desc || "";
  return `
    <div class="ab-preview-strip" data-ab-preview="${ab.id}" data-sample-id="${sampleCard ? sampleCard.id : ""}">
      <div class="ab-preview-row">
        <span class="ab-preview-label">Na carta${sampleCard ? ` (${sampleCard.name})` : ""}:</span>
        <div style="flex:1;max-width:190px">${ribbonHtml}</div>
      </div>
      <div class="ab-preview-desc">${resolvedDescHtml}</div>
    </div>
  `;
}

function getAbilityPlaceholders(ab) {
  const list = (ab.params || []).map((p) => ({
    token: `#{${p.key}}`,
    label: p.label || p.key,
    isBool: p.type === "bool",
  }));
  if (ab.id === "evergreen") {
    list.push({ token: "#{max_total}", label: "Máx. acumulado (por rodada × máx. rodadas)", isBool: false });
  }
  return list;
}

function getAbilityCatMeta(abOrId) {
  const ab = typeof abOrId === "string" ? admin.abilityMap[abOrId] : abOrId;
  const catId = ab?.category || "on_run";
  return (
    admin.abilityCategories[catId] ||
    window.CEIcons?.ABILITY_CATEGORIES?.[catId] || {
      id: catId,
      name: catId,
      short: catId,
      icon: "cat_on_run",
      color: "#d97706",
      bg: "#2b1c0b",
      text: "#fde68a",
    }
  );
}

function catChipHtml(abOrId, compact = false) {
  const c = getAbilityCatMeta(abOrId);
  const svg = window.CEIcons?.svgIcon ? window.CEIcons.svgIcon(c.icon, "ic-xs") : "";
  return `<span class="ab-cat-chip" style="--cat-color:${c.color};--cat-bg:${c.bg};--cat-text:${c.text}" title="${c.name}: ${c.desc || ""}">${svg}<span>${compact ? c.short : c.name}</span></span>`;
}

function renderAbilitiesTab() {
  const strip = $("#ab-category-strip");
  const wrap = $("#abilities-grid");
  if (!wrap) return;

  const catsOrder = ["on_run", "debut", "slot_passive", "partner_passive"];
  const catCounts = {};
  admin.abilities.forEach((a) => {
    const cid = a.category || "on_run";
    catCounts[cid] = (catCounts[cid] || 0) + 1;
  });

  if (strip) {
    const allBtn = `<button type="button" class="ab-cat-filter-btn ${!admin.filterAbCategory ? "active" : ""}" data-cat-filter="" style="--cat-color:#d4a853;--cat-bg:rgba(212,168,83,0.16);--cat-text:#f3ece0"><span>TODAS (${admin.abilities.length})</span></button>`;
    const catBtns = catsOrder
      .map((cid) => {
        const c = admin.abilityCategories[cid] || window.CEIcons?.ABILITY_CATEGORIES?.[cid];
        if (!c) return "";
        const svg = window.CEIcons?.svgIcon ? window.CEIcons.svgIcon(c.icon, "ic-sm") : "";
        return `<button type="button" class="ab-cat-filter-btn ${admin.filterAbCategory === cid ? "active" : ""}" data-cat-filter="${cid}" style="--cat-color:${c.color};--cat-bg:${c.bg};--cat-text:${c.text}">${svg}<span>${c.name} (${catCounts[cid] || 0})</span></button>`;
      })
      .join("");
    strip.innerHTML = allBtn + catBtns;
    strip.querySelectorAll("[data-cat-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        admin.filterAbCategory = btn.dataset.catFilter || "";
        renderAbilitiesTab();
      });
    });
  }

  const q = ($("#filter-ab-search")?.value || "").trim().toLowerCase();
  wrap.innerHTML = "";

  const list = admin.abilities.filter((ab) => {
    if (admin.filterAbCategory && (ab.category || "on_run") !== admin.filterAbCategory) return false;
    if (!q) return true;
    return `${ab.id} ${ab.name} ${ab.desc} ${getAbilityCatMeta(ab).name}`.toLowerCase().includes(q);
  });

  list.forEach((ab) => {
    const usedCards = admin.cards.filter((c) => c.ability_type === ab.id);
    const dirty = isAbilityDirty(ab);
    const catMeta = getAbilityCatMeta(ab);
    const card = document.createElement("div");
    card.className = `ab-card ${dirty ? "dirty" : ""}`;
    card.style.borderLeft = `4px solid ${catMeta.color}`;

    const catOptions = catsOrder
      .map((cid) => {
        const c = admin.abilityCategories[cid] || window.CEIcons?.ABILITY_CATEGORIES?.[cid];
        return `<option value="${cid}" ${(ab.category || "on_run") === cid ? "selected" : ""}>${c ? c.name : cid}</option>`;
      })
      .join("");

    const valFields = (ab.value_defs || [])
      .map((vd) => {
        const curVal = ab.values?.[vd.key] ?? vd.min ?? 0;
        return `<div class="ab-val-item">
          <label>${vd.label} (${vd.min}–${vd.max})</label>
          <input type="number" min="${vd.min}" max="${vd.max}" value="${curVal}" data-ab-val="${vd.key}" />
        </div>`;
      })
      .join("");

    const paramShortLabel = (p) => {
      const m = {
        per_turn: "+/Rd",
        max_streak: "Máx Rd",
        cash_gain: "$/Rd",
        base_cash: "$ Base",
        high_cash: "$ Alta",
        demand_threshold: "Bar. ≥",
        audience_bonus: "Bônus",
        steal_per_rival: "Rouba",
        drain_amount: "Drena",
        threshold: "> d6",
        win_threshold: "≥ d6",
        win_bonus: "Acerto",
        miss_bonus: "Erro",
        discard_rivals: "Desc.",
        discard_rival: "Desc.",
        genre: "Gênero",
        add_cards: "+Cartas",
        count: "+Cartas",
        draw_all: "Todos+",
        entry_cash: "$ Entr.",
        steal_amount: "Rouba $",
        break_bonus: "Quebra",
        timeslot: "Faixa",
        high_bonus: "Forte",
        prev_threshold: "Ant. ≥",
        partner: "Parceiro",
        combo_bonus: "Combo",
        solo_bonus: "Solo",
        bonus_per_other: "+/Par",
      };
      return m[p.key] || p.key;
    };

    const abParams = ab.params || [];
    const miniHeaders = abParams.map((p) => `<th>${paramShortLabel(p)}</th>`).join("");
    const miniRows = usedCards
      .map((c) => {
        const g = admin.genres[c.genre] || { color: "#d4a853", short: c.genre };
        const pCells = abParams
          .map((p) => {
            const cur = c.ability_param?.[p.key] ?? p.default ?? "";
            if (p.type === "timeslot") {
              const opts = Object.values(admin.timeslotGroups)
                .map((tg) => `<option value="${tg.id}" ${cur === tg.id ? "selected" : ""}>${tg.short || tg.label}</option>`)
                .join("");
              return `<td><select class="ab-mini-select" data-mc-id="${c.id}" data-mc-pkey="${p.key}" data-mc-ptype="str">${opts}</select></td>`;
            }
            if (p.type === "genre") {
              const opts = Object.values(admin.genres)
                .map((gn) => `<option value="${gn.id}" ${(cur || c.genre) === gn.id ? "selected" : ""}>${gn.short}</option>`)
                .join("");
              return `<td><select class="ab-mini-select" data-mc-id="${c.id}" data-mc-pkey="${p.key}" data-mc-ptype="str">${opts}</select></td>`;
            }
            if (p.type === "bool") {
              return `<td style="text-align:center"><input type="checkbox" data-mc-id="${c.id}" data-mc-pkey="${p.key}" data-mc-ptype="bool" ${cur ? "checked" : ""} /></td>`;
            }
            if (p.type === "card_name") {
              return `<td style="white-space:nowrap;color:var(--brass)">${cur || "—"}</td>`;
            }
            return `<td><input class="ab-mini-input" type="number" min="${p.min ?? 0}" max="${p.max ?? 40}" value="${cur}" data-mc-id="${c.id}" data-mc-pkey="${p.key}" data-mc-ptype="int" /></td>`;
          })
          .join("");

        return `
          <tr class="${isCardDirty(c) ? "is-dirty" : ""}">
            <td>
              <button type="button" class="ab-card-link" data-jump-card="${c.id}" title="Abrir ${c.name} na aba Cartas">
                <span class="ab-genre-dot" style="background:${g.color}"></span>
                <span>${c.name}</span>
              </button>
            </td>
            <td><input class="ab-mini-input" style="color:var(--cash);width:42px" type="number" min="0" max="20" value="${c.cost}" data-mc-id="${c.id}" data-mc-attr="cost" /></td>
            <td><input class="ab-mini-input" style="color:var(--ibope);width:42px" type="number" min="2" max="8" value="${c.ibope}" data-mc-id="${c.id}" data-mc-attr="ibope" /></td>
            ${pCells}
          </tr>
        `;
      })
      .join("");

    const cardsTableHtml = usedCards.length
      ? `<div class="ab-cards-mini-wrap">
           <table class="ab-cards-mini-table">
             <thead>
               <tr>
                 <th>Atração (${usedCards.length})</th>
                 <th>$</th>
                 <th>Base</th>
                 ${miniHeaders}
               </tr>
             </thead>
             <tbody>${miniRows}</tbody>
           </table>
         </div>`
      : `<span class="muted" style="font-size:0.68rem">Nenhuma carta usando esta habilidade.</span>`;

    const phChipsHtml = getAbilityPlaceholders(ab)
      .map((ph) => {
        const insertTok = ph.isBool ? `#{?${ph.token.slice(2, -1)}:texto}` : ph.token;
        return `<button type="button" class="ph-chip" data-insert-ph="${insertTok.replace(/"/g, "&quot;")}" title="Clique para inserir (${ph.label})">${insertTok}</button>`;
      })
      .join("");

    card.innerHTML = `
      <div class="ab-card-head">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="ab-ic-badge" style="border-color:${catMeta.color}">${abilityIconHtml(ab.id, "ic")}</span>
          <span class="ab-code">${ab.id}</span>
          ${catChipHtml(ab, true)}
          <span class="muted">${usedCards.length} carta(s)</span>
        </div>
        <button type="button" class="btn btn-xs btn-outline" data-reset-ab="${ab.id}" ${dirty ? "" : "disabled"}>RESTAURAR</button>
      </div>
      <div class="insp-grid" style="margin-bottom:0">
        <div class="field" style="margin-bottom:0">
          <label>Nome da Habilidade</label>
          <input type="text" data-ab-field="name" value="${ab.name.replace(/"/g, "&quot;")}" />
        </div>
        <div class="field" style="margin-bottom:0">
          <label>Categoria (Subtipo)</label>
          <select data-ab-field="category">${catOptions}</select>
        </div>
      </div>
      <div class="field" style="margin-bottom:0">
        <label>Descrição (template com #{parâmetro})</label>
        <textarea rows="2" data-ab-field="desc">${ab.desc || ""}</textarea>
        ${phChipsHtml ? `<div class="ph-chips-bar"><span class="ph-chips-lbl">Placeholders:</span>${phChipsHtml}</div>` : ""}
      </div>
      <div class="ab-values-grid">${valFields}</div>
      ${renderAbilityRibbonPreviewHtml(ab, usedCards[0] || null)}
      <div class="ab-used-by">${cardsTableHtml}</div>
    `;

    card.querySelectorAll("[data-mc-id]").forEach((el) => {
      const handler = () => {
        const cid = Number(el.dataset.mcId);
        const targetCard = admin.cards.find((x) => x.id === cid);
        if (!targetCard) return;
        if (el.dataset.mcAttr === "cost") {
          targetCard.cost = Math.max(0, Math.min(20, parseInt(el.value, 10) || 0));
        } else if (el.dataset.mcAttr === "ibope") {
          targetCard.ibope = Math.max(2, Math.min(8, parseInt(el.value, 10) || 2));
        } else if (el.dataset.mcPkey) {
          const pk = el.dataset.mcPkey;
          const pt = el.dataset.mcPtype || "str";
          targetCard.ability_param = targetCard.ability_param || {};
          if (pt === "bool") {
            targetCard.ability_param[pk] = Boolean(el.checked);
          } else if (pt === "int") {
            const v = parseInt(el.value, 10);
            if (!Number.isNaN(v)) targetCard.ability_param[pk] = v;
          } else {
            targetCard.ability_param[pk] = el.value;
          }
        }
        el.closest("tr")?.classList.toggle("is-dirty", isCardDirty(targetCard));
        const prevSlot = card.querySelector(`[data-ab-preview="${ab.id}"]`);
        if (prevSlot) {
          prevSlot.outerHTML = renderAbilityRibbonPreviewHtml(ab, targetCard);
        }
        renderCardsTable();
        if (admin.selectedCardId === cid) renderInspector();
        renderLabHistograms();
        updateDirtyUi();
      };
      el.addEventListener("input", handler);
      el.addEventListener("change", handler);
    });

    card.querySelector('[data-ab-field="category"]').addEventListener("change", (ev) => {
      ab.category = ev.target.value;
      if (window.CEIcons?.setAbilityCategoryMap) {
        window.CEIcons.setAbilityCategoryMap({ [ab.id]: ab.category });
      }
      renderAbilitiesTab();
      renderCardsTable();
      renderInspector();
      updateDirtyUi();
    });

    card.querySelector('[data-ab-field="name"]').addEventListener("input", (ev) => {
      ab.name = ev.target.value;
      card.classList.toggle("dirty", isAbilityDirty(ab));
      card.querySelector("[data-reset-ab]").disabled = !isAbilityDirty(ab);
      renderCardsTable();
      renderInspector();
      updateDirtyUi();
    });
    card.querySelector('[data-ab-field="desc"]').addEventListener("input", (ev) => {
      ab.desc = ev.target.value;
      if (window.CEIcons?.setAbilityCatalog) window.CEIcons.setAbilityCatalog([ab]);
      card.classList.toggle("dirty", isAbilityDirty(ab));
      card.querySelector("[data-reset-ab]").disabled = !isAbilityDirty(ab);
      const prevSlot = card.querySelector(`[data-ab-preview="${ab.id}"]`);
      if (prevSlot) {
        const sid = Number(prevSlot.dataset.sampleId || 0);
        const sample = (sid && admin.cards.find((x) => x.id === sid)) || usedCards[0] || null;
        prevSlot.outerHTML = renderAbilityRibbonPreviewHtml(ab, sample);
      }
      renderInspector();
      updateDirtyUi();
    });
    card.querySelectorAll("[data-insert-ph]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ta = card.querySelector('[data-ab-field="desc"]');
        if (!ta) return;
        const tok = btn.dataset.insertPh || "";
        const s = ta.selectionStart ?? ta.value.length;
        const e = ta.selectionEnd ?? ta.value.length;
        ta.value = ta.value.slice(0, s) + tok + ta.value.slice(e);
        ta.focus();
        ta.setSelectionRange(s + tok.length, s + tok.length);
        ta.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });
    card.querySelectorAll("[data-ab-val]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const vk = inp.dataset.abVal;
        const vdef = (ab.value_defs || []).find((v) => v.key === vk);
        const minV = vdef?.min ?? 0;
        const maxV = vdef?.max ?? 100;
        ab.values[vk] = Math.max(minV, Math.min(maxV, parseInt(inp.value, 10) || 0));
        card.classList.toggle("dirty", isAbilityDirty(ab));
        card.querySelector("[data-reset-ab]").disabled = !isAbilityDirty(ab);
        updateDirtyUi();
      });
    });
    card.querySelector("[data-reset-ab]").addEventListener("click", () => {
      const orig = admin.originalAbilities.find((x) => x.id === ab.id);
      if (!orig) return;
      const idx = admin.abilities.findIndex((x) => x.id === ab.id);
      admin.abilities[idx] = deepClone(orig);
      renderAll();
    });
    card.querySelectorAll("[data-jump-card]").forEach((btn) => {
      btn.addEventListener("click", () => {
        admin.selectedCardId = Number(btn.dataset.jumpCard);
        document.querySelector('.tab[data-tab="cards"]')?.click();
        renderCardsTable();
        renderInspector();
      });
    });

    wrap.appendChild(card);
  });
}

function renderSummaryStrip(shownCount = admin.cards.length) {
  const counts = {};
  Object.keys(admin.genres).forEach((gid) => (counts[gid] = 0));
  let sumCost = 0;
  let sumIbope = 0;
  admin.cards.forEach((c) => {
    counts[c.genre] = (counts[c.genre] || 0) + 1;
    sumCost += Number(c.cost) || 0;
    sumIbope += Number(c.ibope) || 0;
  });
  const avgCost = (sumCost / Math.max(1, admin.cards.length)).toFixed(2);
  const avgIb = (sumIbope / Math.max(1, admin.cards.length)).toFixed(2);

  const chips = Object.values(admin.genres).map((g) => {
    const n = counts[g.id] || 0;
    const warn = n !== 20;
    return `<span class="stat-chip ${warn ? "warn" : ""}" style="border-left-color:${warn ? "#c9332b" : g.color}">
      <strong>${g.short}:</strong> ${n}${warn ? " (esperado 20)" : ""}
    </span>`;
  });
  chips.push(`<span class="stat-chip"><strong>Custo médio:</strong> <span class="val-cash">${avgCost}</span></span>`);
  chips.push(`<span class="stat-chip"><strong>Base média:</strong> <span class="val-ibope">${avgIb}</span></span>`);
  if (hasActiveColumnFilters()) {
    chips.push(`<span class="stat-chip" style="border-left-color:#fbbf24"><strong>Filtro:</strong> ${shownCount}/${admin.cards.length}</span>`);
    chips.push(`<button id="btn-clear-col-filters" class="btn btn-xs btn-outline" type="button">LIMPAR FILTROS</button>`);
  }
  $("#cards-summary-strip").innerHTML = chips.join("");
  $("#btn-clear-col-filters")?.addEventListener("click", () => {
    ["#col-f-id", "#col-f-name", "#col-f-genre", "#col-f-age", "#col-f-cost", "#col-f-ibope", "#col-f-ability"].forEach(
      (sel) => {
        const el = $(sel);
        if (el) el.value = "";
      }
    );
    renderCardsTable();
  });
}

function matchesNumericFilter(val, rawExpr) {
  const expr = String(rawExpr || "").trim();
  if (!expr) return true;
  const n = Number(val);
  let m = expr.match(/^(\d+)\s*[-–]\s*(\d+)$/);
  if (m) return n >= Number(m[1]) && n <= Number(m[2]);
  m = expr.match(/^(>=|<=|>|<|=)\s*(\d+)$/);
  if (m) {
    const op = m[1];
    const t = Number(m[2]);
    if (op === ">=") return n >= t;
    if (op === "<=") return n <= t;
    if (op === ">") return n > t;
    if (op === "<") return n < t;
    return n === t;
  }
  if (/^\d+$/.test(expr)) return n === Number(expr);
  return String(val).includes(expr);
}

function hasActiveColumnFilters() {
  return ["#col-f-id", "#col-f-name", "#col-f-genre", "#col-f-age", "#col-f-cost", "#col-f-ibope", "#col-f-ability"].some(
    (sel) => Boolean(($(sel)?.value || "").trim())
  );
}

function updateColumnSortIndicators() {
  document.querySelectorAll(".cards-table th.sortable").forEach((th) => {
    const isAct = th.dataset.sortCol === admin.sortCol;
    th.classList.toggle("sort-active", isAct);
    const ind = th.querySelector(".sort-ind");
    if (ind) ind.textContent = isAct ? (admin.sortDir === "asc" ? "▲" : "▼") : "";
  });
}

function getFilteredCards() {
  const fid = ($("#col-f-id")?.value || "").trim();
  const fname = ($("#col-f-name")?.value || "").trim().toLowerCase();
  const fg = $("#col-f-genre")?.value || "";
  const fa = $("#col-f-age")?.value || "";
  const fcost = ($("#col-f-cost")?.value || "").trim();
  const fib = ($("#col-f-ibope")?.value || "").trim();
  const fab = $("#col-f-ability")?.value || "";

  ["#col-f-id", "#col-f-name", "#col-f-genre", "#col-f-age", "#col-f-cost", "#col-f-ibope", "#col-f-ability"].forEach(
    (sel) => $(sel)?.classList.toggle("active-filter", Boolean(($(sel)?.value || "").trim()))
  );

  const list = admin.cards.filter((c) => {
    if (fid && !matchesNumericFilter(c.id, fid)) return false;
    if (fg && c.genre !== fg) return false;
    if (fa && c.age !== fa) return false;
    if (fcost && !matchesNumericFilter(c.cost, fcost)) return false;
    if (fib && !matchesNumericFilter(c.ibope, fib)) return false;
    if (fab && c.ability_type !== fab) return false;
    if (fname) {
      const hay = `${c.name} ${c.year} ${c.lore}`.toLowerCase();
      if (!hay.includes(fname)) return false;
    }
    return true;
  });

  const dir = admin.sortDir === "asc" ? 1 : -1;
  list.sort((a, b) => {
    let cmp = 0;
    switch (admin.sortCol) {
      case "id":
        cmp = a.id - b.id;
        break;
      case "name":
        cmp = a.name.localeCompare(b.name, "pt-BR");
        break;
      case "genre":
        cmp = (admin.genres[a.genre]?.name || a.genre).localeCompare(admin.genres[b.genre]?.name || b.genre, "pt-BR");
        break;
      case "age":
        cmp = (AGE_RANK[a.age] ?? 0) - (AGE_RANK[b.age] ?? 0);
        break;
      case "cost":
        cmp = a.cost - b.cost;
        break;
      case "ibope":
        cmp = a.ibope - b.ibope;
        break;
      case "ability":
        cmp = (admin.abilityMap[a.ability_type]?.name || a.ability_type).localeCompare(
          admin.abilityMap[b.ability_type]?.name || b.ability_type,
          "pt-BR"
        );
        break;
      default:
        cmp = a.id - b.id;
    }
    return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name, "pt-BR");
  });
  return list;
}

function renderCardsTable() {
  updateColumnSortIndicators();
  const tbody = $("#cards-tbody");
  const rows = getFilteredCards();
  renderSummaryStrip(rows.length);
  tbody.innerHTML = "";

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="muted" style="text-align:center;padding:24px">Nenhuma carta corresponde aos filtros ativos.</td></tr>`;
    return;
  }

  rows.forEach((c) => {
    const gen = admin.genres[c.genre] || { short: c.genre, color: "#d4a853" };
    const ab = admin.abilityMap[c.ability_type] || { name: c.ability_type };
    const pNote = formatParamSummary(c);
    const tr = document.createElement("tr");
    tr.className = `${c.id === admin.selectedCardId ? "selected" : ""} ${isCardDirty(c) ? "dirty" : ""}`;
    tr.innerHTML = `
      <td style="font-family:var(--font-mono);color:var(--muted)">#${c.id}</td>
      <td>
        <div class="card-cell">
          <img class="card-thumb" src="/media/cards/${encodeURIComponent(c.img)}" alt="" onerror="this.style.visibility='hidden'" />
          <div>
            <div class="card-title">${c.name}</div>
            <div class="card-sub">${c.year || ""}</div>
          </div>
        </div>
      </td>
      <td><span class="genre-tag" style="border-left-color:${gen.color}">${gen.short}</span></td>
      <td><img class="ce-badge" src="/media/assets/icons/${c.age}.png" alt="${c.age}" /></td>
      <td>
        <div class="inline-step">
          <button class="step-btn" data-act="cost-dec" data-id="${c.id}" type="button">−</button>
          <span class="val-cash">${c.cost}</span>
          <button class="step-btn" data-act="cost-inc" data-id="${c.id}" type="button">+</button>
        </div>
      </td>
      <td>
        <div class="inline-step">
          <button class="step-btn" data-act="ib-dec" data-id="${c.id}" type="button">−</button>
          <span class="val-ibope">${c.ibope}</span>
          <button class="step-btn" data-act="ib-inc" data-id="${c.id}" type="button">+</button>
        </div>
      </td>
      <td>
        <span class="ab-pill" style="border-left:3px solid ${getAbilityCatMeta(c.ability_type).color}" title="${getAbilityCatMeta(c.ability_type).name}">${abilityIconHtml(c.ability_type, "ic-xs")}<span>${ab.name}</span></span>
        ${pNote ? `<span class="ab-param-note">${pNote}</span>` : ""}
      </td>
    `;
    tr.addEventListener("click", (ev) => {
      const btn = ev.target.closest(".step-btn");
      if (btn) {
        ev.stopPropagation();
        const card = admin.cards.find((x) => x.id === Number(btn.dataset.id));
        if (!card) return;
        const act = btn.dataset.act;
        if (act === "cost-dec") card.cost = Math.max(0, card.cost - 1);
        if (act === "cost-inc") card.cost = Math.min(20, card.cost + 1);
        if (act === "ib-dec") card.ibope = Math.max(2, card.ibope - 1);
        if (act === "ib-inc") card.ibope = Math.min(8, card.ibope + 1);
        renderAll();
        return;
      }
      admin.selectedCardId = c.id;
      renderCardsTable();
      renderInspector();
    });
    tbody.appendChild(tr);
  });
}

function renderInspector() {
  const box = $("#card-inspector");
  const card = admin.cards.find((c) => c.id === admin.selectedCardId);
  if (!card) {
    box.innerHTML = `<div class="inspector-empty">Selecione uma carta na tabela para editar seus atributos, habilidade e parâmetros.</div>`;
    return;
  }

  const abMeta = admin.abilityMap[card.ability_type] || { name: card.ability_type, desc: "", params: [] };
  const genreOpts = Object.values(admin.genres)
    .map((g) => `<option value="${g.id}" ${card.genre === g.id ? "selected" : ""}>${g.name}</option>`)
    .join("");
  const ageOpts = ["L", "12", "14", "16", "18"]
    .map((a) => `<option value="${a}" ${card.age === a ? "selected" : ""}>C.E. ${a}</option>`)
    .join("");
  const abOpts = admin.abilities
    .map((a) => `<option value="${a.id}" ${card.ability_type === a.id ? "selected" : ""}>${a.name} (${a.id})</option>`)
    .join("");

  let paramsHtml = "";
  if (abMeta.params && abMeta.params.length) {
    const allCardNames = [...admin.cards].map((x) => x.name).sort((a, b) => a.localeCompare(b, "pt-BR"));
    const fields = abMeta.params
      .map((p) => {
        const curVal = card.ability_param?.[p.key] ?? p.default ?? "";
        if (p.type === "card_name") {
          const opts = allCardNames
            .map((nm) => `<option value="${nm.replace(/"/g, "&quot;")}" ${curVal === nm ? "selected" : ""}>${nm}</option>`)
            .join("");
          return `<div class="field" style="margin-bottom:6px">
            <label>${p.label}</label>
            <select data-param-key="${p.key}"><option value="">-- Escolha a carta parceira --</option>${opts}</select>
          </div>`;
        }
        if (p.type === "genre") {
          const opts = Object.values(admin.genres)
            .map((g) => `<option value="${g.id}" ${curVal === g.id ? "selected" : ""}>${g.name}</option>`)
            .join("");
          return `<div class="field" style="margin-bottom:6px">
            <label>${p.label}</label>
            <select data-param-key="${p.key}"><option value="">Mesmo gênero da carta</option>${opts}</select>
          </div>`;
        }
        if (p.type === "timeslot") {
          const opts = Object.values(admin.timeslotGroups)
            .map((tg) => `<option value="${tg.id}" ${curVal === tg.id ? "selected" : ""}>${tg.label}</option>`)
            .join("");
          return `<div class="field" style="margin-bottom:6px">
            <label>${p.label}</label>
            <select data-param-key="${p.key}" data-param-type="str">${opts}</select>
          </div>`;
        }
        if (p.type === "bool") {
          const checked = Boolean(curVal);
          return `<label class="ev-flag-label" style="margin-bottom:6px">
            <input type="checkbox" data-param-key="${p.key}" data-param-type="bool" ${checked ? "checked" : ""} />
            <span>${p.label}</span>
          </label>`;
        }
        return `<div class="field" style="margin-bottom:6px">
          <label>${p.label}</label>
          <input type="number" data-param-key="${p.key}" data-param-type="int" min="${p.min ?? 0}" max="${p.max ?? 40}" value="${curVal}" />
        </div>`;
      })
      .join("");
    paramsHtml = `<div class="params-box"><div class="box-kicker" style="font-size:0.84rem;margin-bottom:6px">PARÂMETROS DA HABILIDADE</div>${fields}</div>`;
  }

  box.innerHTML = `
    <div class="insp-card-preview-wrap">
      <div id="insp-live-card-preview">${renderLiveCardPreviewHtml(card)}</div>
      <div style="flex:1;min-width:0">
        <div class="muted" style="font-family:var(--font-mono)">CARTA #${card.id}</div>
        <h2 id="insp-live-title" style="font-family:var(--font-display);margin:2px 0 6px;font-size:1.5rem;line-height:1.05">${card.name}</h2>
        <div id="insp-dirty-slot">${isCardDirty(card) ? `<span class="dirty-pill">MODIFICADA</span>` : `<span class="muted">Sincronizada com a engine</span>`}</div>
        <div class="muted" style="font-size:0.68rem;margin-top:8px;word-break:break-all">${card.img}</div>
      </div>
    </div>

    <div class="field">
      <label>Nome da Atração</label>
      <input id="insp-name" type="text" value="${card.name.replace(/"/g, "&quot;")}" />
    </div>

    <div class="insp-grid">
      <div class="field">
        <label>Gênero</label>
        <select id="insp-genre">${genreOpts}</select>
      </div>
      <div class="field">
        <label>Classificação Etária</label>
        <select id="insp-age">${ageOpts}</select>
      </div>
      <div class="field">
        <label>Custo em Dinheiro (0–20)</label>
        <input id="insp-cost" type="number" min="0" max="20" value="${card.cost}" />
      </div>
      <div class="field">
        <label>Audiência Base (2–8)</label>
        <input id="insp-ibope" type="number" min="2" max="8" value="${card.ibope}" />
      </div>
    </div>

    <div class="field">
      <label>Habilidade Mecânica</label>
      <select id="insp-ability">${abOpts}</select>
    </div>

    <div style="margin-bottom:6px">${catChipHtml(card.ability_type, false)}</div>
    <div class="ability-desc-box" style="display:flex;align-items:flex-start;gap:8px;border-left:3px solid ${getAbilityCatMeta(card.ability_type).color}"><span class="ab-ic-badge" style="border-color:${getAbilityCatMeta(card.ability_type).color}">${abilityIconHtml(card.ability_type, "ic")}</span><span id="insp-resolved-desc">${
      window.CEIcons?.formatAbilityTemplateHtml
        ? window.CEIcons.formatAbilityTemplateHtml(abMeta.desc || "", cardToPreviewModel(card), abMeta)
        : abMeta.desc || ""
    }</span></div>

    ${paramsHtml}

    <div class="insp-grid">
      <div class="field">
        <label>Ano</label>
        <input id="insp-year" type="text" value="${(card.year || "").replace(/"/g, "&quot;")}" />
      </div>
      <div class="field">
        <label>Rótulo</label>
        <input id="insp-label" type="text" value="${(card.label || "").replace(/"/g, "&quot;")}" />
      </div>
    </div>

    <div class="field">
      <label>Lore / Frase de Efeito (Fluff)</label>
      <textarea id="insp-lore" rows="3">${card.lore || ""}</textarea>
    </div>

    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">
      <button id="btn-reset-card" class="btn btn-xs btn-outline" type="button" ${isCardDirty(card) ? "" : "disabled"}>RESTAURAR ESTA CARTA</button>
    </div>
  `;

  const syncCard = () => {
    card.name = $("#insp-name").value;
    card.genre = $("#insp-genre").value;
    card.age = $("#insp-age").value;
    card.cost = Math.max(0, Math.min(20, parseInt($("#insp-cost").value, 10) || 0));
    card.ibope = Math.max(2, Math.min(8, parseInt($("#insp-ibope").value, 10) || 2));
    card.year = $("#insp-year").value;
    card.label = $("#insp-label").value;
    card.lore = $("#insp-lore").value;
    box.querySelectorAll("[data-param-key]").forEach((el) => {
      const k = el.dataset.paramKey;
      const ptype = el.dataset.paramType || "str";
      if (ptype === "bool") {
        card.ability_param[k] = Boolean(el.checked);
        return;
      }
      const v = ptype === "int" ? parseInt(el.value, 10) : el.value;
      if (v === "" || Number.isNaN(v)) {
        delete card.ability_param[k];
      } else {
        card.ability_param[k] = v;
      }
    });
    const livePrev = $("#insp-live-card-preview");
    if (livePrev) livePrev.innerHTML = renderLiveCardPreviewHtml(card);
    const liveDesc = $("#insp-resolved-desc");
    if (liveDesc && window.CEIcons?.formatAbilityTemplateHtml) {
      const curAb = admin.abilityMap[card.ability_type] || abMeta;
      liveDesc.innerHTML = window.CEIcons.formatAbilityTemplateHtml(curAb?.desc || "", cardToPreviewModel(card), curAb);
    }
    const liveTitle = $("#insp-live-title");
    if (liveTitle) liveTitle.textContent = card.name;
    const dirtySlot = $("#insp-dirty-slot");
    if (dirtySlot) {
      dirtySlot.innerHTML = isCardDirty(card)
        ? `<span class="dirty-pill">MODIFICADA</span>`
        : `<span class="muted">Sincronizada com a engine</span>`;
    }
    renderSummaryStrip();
    renderCardsTable();
    renderLabHistograms();
    updateDirtyUi();
  };

  ["#insp-name", "#insp-genre", "#insp-age", "#insp-cost", "#insp-ibope", "#insp-year", "#insp-label", "#insp-lore"].forEach(
    (sel) => $(sel).addEventListener("input", syncCard)
  );
  box.querySelectorAll("[data-param-key]").forEach((el) => {
    el.addEventListener("input", syncCard);
    el.addEventListener("change", syncCard);
  });

  $("#insp-ability").addEventListener("change", (ev) => {
    const nextAb = ev.target.value;
    card.ability_type = nextAb;
    const meta = admin.abilityMap[nextAb];
    const nextParam = {};
    (meta?.params || []).forEach((p) => {
      if (p.default !== undefined) nextParam[p.key] = p.default;
      if (p.key === "genre") nextParam[p.key] = card.genre;
      if (p.key === "partner" && card.ability_param?.partner) nextParam[p.key] = card.ability_param.partner;
    });
    card.ability_param = nextParam;
    renderAll();
  });

  $("#btn-reset-card")?.addEventListener("click", () => {
    const orig = admin.originalCards.find((x) => x.id === card.id);
    if (!orig) return;
    const idx = admin.cards.findIndex((x) => x.id === card.id);
    admin.cards[idx] = deepClone(orig);
    renderAll();
  });
}

function demandCategoryFromCount(n) {
  const v = Number(n) || 0;
  if (v <= 2) return { label: "Muito Baixa", color: "#94a3b8" };
  if (v <= 5) return { label: "Baixa", color: "#fbbf24" };
  if (v <= 8) return { label: "Normal", color: "#f3ece0" };
  if (v <= 11) return { label: "Alta", color: "#4ade80" };
  return { label: "Popular", color: "#fda4af" };
}

function renderSettingsTab() {
  if (!admin.settings) return;
  $("#cfg-max-turns").value = admin.settings.max_turns;
  $("#cfg-first-event-turn").value = admin.settings.first_event_turn ?? 1;
  $("#broadcasters-count-label").textContent = String(admin.broadcasters.length);

  const demWrap = $("#cfg-initial-demand-grid");
  if (demWrap) {
    demWrap.innerHTML = "";
    admin.settings.initial_demand = admin.settings.initial_demand || {};
    Object.values(admin.genres).forEach((g) => {
      const curVal = admin.settings.initial_demand[g.id] ?? 10;
      const cat = demandCategoryFromCount(curVal);
      const cell = document.createElement("div");
      cell.className = "b-edit-block";
      cell.style.borderLeft = `3px solid ${g.color}`;
      cell.innerHTML = `
        <div class="field" style="margin-bottom:0">
          <label style="color:${g.color}">${g.name}</label>
          <input type="number" min="0" max="12" value="${curVal}" data-init-dem="${g.id}" style="text-align:center;font-family:var(--font-mono);font-weight:800" />
        </div>
        <div class="muted" data-init-dem-cat="${g.id}" style="text-align:center;font-family:var(--font-mono);font-size:0.68rem;color:${cat.color}">${cat.label.toUpperCase()}</div>
      `;
      cell.querySelector("input").addEventListener("input", (ev) => {
        const v = Math.max(0, Math.min(12, parseInt(ev.target.value, 10) || 0));
        admin.settings.initial_demand[g.id] = v;
        const c = demandCategoryFromCount(v);
        const catEl = cell.querySelector(`[data-init-dem-cat="${g.id}"]`);
        if (catEl) {
          catEl.textContent = c.label.toUpperCase();
          catEl.style.color = c.color;
        }
        updateDirtyUi();
      });
      demWrap.appendChild(cell);
    });
  }

  const scWrap = $("#cfg-ibope-scale-grid");
  const scPreview = $("#cfg-scale-preview");
  if (scWrap) {
    admin.settings.ibope_scale = Object.assign(
      {
        turn_ramp_base: 0.25,
        turn_ramp_step: 0.025,
        player_norm_base: 3.0,
        player_norm_factor: 0.8,
        commercial_cash: 1,
        commercial_power: 2,
        fatigue_penalty: 4,
      },
      admin.settings.ibope_scale || {}
    );
    const scDefs = [
      { key: "turn_ramp_base", label: "Ramp Base (R0)", step: "0.01", min: 0.05, max: 2.0, isFloat: true },
      { key: "turn_ramp_step", label: "Ramp Passo / Rodada", step: "0.005", min: 0.0, max: 0.5, isFloat: true },
      { key: "player_norm_base", label: "Norm. Base Jogadores", step: "0.5", min: 1.0, max: 10.0, isFloat: true },
      { key: "player_norm_factor", label: "Norm. Fator / Jogador", step: "0.05", min: 0.2, max: 2.0, isFloat: true },
      { key: "commercial_cash", label: "Caixa / Comercial ($)", step: "1", min: 0, max: 5, isFloat: false },
      { key: "commercial_power", label: "Bruto / Comercial", step: "1", min: 0, max: 10, isFloat: false },
      { key: "fatigue_penalty", label: "Fadiga Manter Grade (-)", step: "1", min: 0, max: 15, isFloat: false },
    ];
    const renderScalePreview = () => {
      if (!scPreview) return;
      const sc = admin.settings.ibope_scale;
      const calc = (players, turn) => {
        const ramp = sc.turn_ramp_base + sc.turn_ramp_step * turn;
        const norm = sc.player_norm_base / Math.max(sc.player_norm_base, players * sc.player_norm_factor);
        return (norm * ramp).toFixed(3);
      };
      scPreview.innerHTML =
        `<strong style="color:var(--brass)">PRÉVIA DO SCALE:</strong> ` +
        `2–3 jog: <strong>R1=${calc(3, 1)}</strong> · R5=${calc(3, 5)} · <strong>R10=${calc(3, 10)}</strong> &nbsp;|&nbsp; ` +
        `4 jog: R1=${calc(4, 1)} · R10=${calc(4, 10)} &nbsp;|&nbsp; ` +
        `6 jog: R1=${calc(6, 1)} · R10=${calc(6, 10)}`;
    };

    scWrap.innerHTML = "";
    scDefs.forEach((def) => {
      const item = document.createElement("div");
      item.className = "ab-val-item";
      item.innerHTML = `
        <label>${def.label}</label>
        <input type="number" step="${def.step}" min="${def.min}" max="${def.max}" value="${admin.settings.ibope_scale[def.key]}" data-scale-key="${def.key}" />
      `;
      item.querySelector("input").addEventListener("input", (ev) => {
        const parsed = def.isFloat ? parseFloat(ev.target.value) : parseInt(ev.target.value, 10);
        if (Number.isNaN(parsed)) return;
        admin.settings.ibope_scale[def.key] = Math.max(def.min, Math.min(def.max, parsed));
        renderScalePreview();
        updateDirtyUi();
      });
      scWrap.appendChild(item);
    });
    renderScalePreview();

    const resetBtn = $("#btn-scale-defaults");
    if (resetBtn) {
      resetBtn.onclick = () => {
        admin.settings.ibope_scale = {
          turn_ramp_base: 0.25,
          turn_ramp_step: 0.025,
          player_norm_base: 3.0,
          player_norm_factor: 0.8,
          commercial_cash: 1,
          commercial_power: 2,
          fatigue_penalty: 4,
        };
        renderSettingsTab();
        updateDirtyUi();
      };
    }
  }

  const bWrap = $("#broadcasters-list");
  bWrap.innerHTML = "";
  admin.broadcasters.forEach((b) => {
    const dirty = isBroadcasterDirty(b);
    const logoRel = String(b.logo || "").replace(/^\/?(static\/)?assets\//i, "");
    const div = document.createElement("div");
    div.className = `b-card ${dirty ? "dirty" : ""}`;
    div.style.borderLeftColor = b.color || "#d4a853";

    const valInputs = (b.value_defs || [])
      .map((vd) => {
        const curV = b.values?.[vd.key] ?? vd.min ?? 0;
        return `<div class="ab-val-item">
          <label>${vd.label} (${vd.min}–${vd.max})</label>
          <input type="number" min="${vd.min}" max="${vd.max}" value="${curV}" data-b-val="${vd.key}" />
        </div>`;
      })
      .join("");

    div.innerHTML = `
      <div class="b-card-top">
        <div style="display:flex;align-items:center;gap:8px">
          <img class="b-logo" src="/media/assets/${logoRel}" alt="${b.name}" />
          <div>
            <strong>${b.name}</strong>
            <div class="muted">${b.champion} • <code>${b.id}</code></div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <div class="b-cash-edit">
            <span>CAIXA</span>
            <input type="number" min="0" max="20" value="${b.starting_cash}" data-b-field="starting_cash" />
          </div>
          <button type="button" class="btn btn-xs btn-outline" data-reset-b="${b.id}" ${dirty ? "" : "disabled"}>RESTAURAR</button>
        </div>
      </div>

      <div class="b-edit-block">
        <div class="field" style="margin-bottom:0">
          <label>Passiva — Título</label>
          <input type="text" data-b-field="passive_title" value="${(b.passive_title || "").replace(/"/g, "&quot;")}" />
        </div>
        <div class="field" style="margin-bottom:0">
          <label>Passiva — Descrição</label>
          <textarea rows="2" data-b-field="passive_desc">${b.passive_desc || ""}</textarea>
        </div>
      </div>

      <div class="b-edit-block">
        <div class="field" style="margin-bottom:0">
          <label>Trunfo (1x/jogo) — Nome</label>
          <input type="text" data-b-field="trump_name" value="${(b.trump_name || "").replace(/"/g, "&quot;")}" />
        </div>
        <div class="field" style="margin-bottom:0">
          <label>Trunfo — Descrição</label>
          <textarea rows="2" data-b-field="trump_desc">${b.trump_desc || ""}</textarea>
        </div>
      </div>

      <div class="ab-values-grid">${valInputs}</div>
    `;

    const refreshDirtyStyle = () => {
      const d = isBroadcasterDirty(b);
      div.classList.toggle("dirty", d);
      div.querySelector("[data-reset-b]").disabled = !d;
      updateDirtyUi();
    };

    div.querySelectorAll("[data-b-field]").forEach((el) => {
      el.addEventListener("input", () => {
        const f = el.dataset.bField;
        if (f === "starting_cash") {
          b.starting_cash = Math.max(0, Math.min(20, parseInt(el.value, 10) || 0));
        } else {
          b[f] = el.value;
        }
        refreshDirtyStyle();
      });
    });

    div.querySelectorAll("[data-b-val]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const vk = inp.dataset.bVal;
        const vdef = (b.value_defs || []).find((v) => v.key === vk);
        const minV = vdef?.min ?? 0;
        const maxV = vdef?.max ?? 100;
        b.values = b.values || {};
        b.values[vk] = Math.max(minV, Math.min(maxV, parseInt(inp.value, 10) || 0));
        refreshDirtyStyle();
      });
    });

    div.querySelector("[data-reset-b]").addEventListener("click", () => {
      const orig = admin.originalBroadcasters.find((x) => x.id === b.id);
      if (!orig) return;
      const idx = admin.broadcasters.findIndex((x) => x.id === b.id);
      admin.broadcasters[idx] = deepClone(orig);
      renderSettingsTab();
      updateDirtyUi();
    });

    bWrap.appendChild(div);
  });

  const iBody = $("#indies-tbody");
  iBody.innerHTML = "";
  admin.independentShows.forEach((ind) => {
    const cfg = admin.settings.independent_shows?.[ind.id] || ind;
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${ind.name}</strong><div class="card-sub">${ind.tagline}</div></td>
      <td><input type="number" min="1" max="6" value="${cfg.contract_turns}" data-iid="${ind.id}" data-field="contract_turns" style="width:74px" /></td>
      <td><input type="number" min="0" max="15" value="${cfg.upfront_cash}" data-iid="${ind.id}" data-field="upfront_cash" style="width:74px;color:var(--cash)" /></td>
      <td><input type="number" min="0" max="10" value="${cfg.per_turn_cash}" data-iid="${ind.id}" data-field="per_turn_cash" style="width:74px;color:var(--cash)" /></td>
      <td class="muted">${ind.desc}</td>
    `;
    tr.querySelectorAll("input").forEach((inp) => {
      inp.addEventListener("input", () => {
        const iid = inp.dataset.iid;
        const field = inp.dataset.field;
        admin.settings.independent_shows[iid][field] = Math.max(0, parseInt(inp.value, 10) || 0);
        updateDirtyUi();
      });
    });
    iBody.appendChild(tr);
  });
}

// Tabs & Filters
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    $(`#panel-${btn.dataset.tab}`).classList.add("active");
  });
});

["#col-f-id", "#col-f-name", "#col-f-genre", "#col-f-age", "#col-f-cost", "#col-f-ibope", "#col-f-ability"].forEach(
  (sel) => {
    $(sel)?.addEventListener("input", renderCardsTable);
  }
);
document.querySelectorAll(".cards-table th.sortable").forEach((th) => {
  th.addEventListener("click", () => {
    const col = th.dataset.sortCol;
    if (admin.sortCol === col) {
      admin.sortDir = admin.sortDir === "asc" ? "desc" : "asc";
    } else {
      admin.sortCol = col;
      admin.sortDir = col === "cost" || col === "ibope" ? "desc" : "asc";
    }
    renderCardsTable();
  });
});
$("#filter-ab-search")?.addEventListener("input", renderAbilitiesTab);
$("#filter-ev-search")?.addEventListener("input", renderEventsTable);
$("#filter-ev-enabled")?.addEventListener("change", renderEventsTable);
$("#filter-bot-search")?.addEventListener("input", renderBotsTable);

$("#btn-add-bot-profile")?.addEventListener("click", () => {
  const idx = admin.botProfiles.length + 1;
  const baseParams = deepClone(admin.botProfiles[0]?.params || {});
  const newBot = {
    id: `bot_custom_${idx}`,
    name: `Bot Custom #${idx}`,
    desc: "Nova estratégia personalizada para partidas e simulações.",
    use_in_game: true,
    use_in_sim: true,
    params: baseParams,
  };
  admin.botProfiles.push(newBot);
  admin.selectedBotId = newBot.id;
  renderAll();
});

$("#btn-add-event")?.addEventListener("click", () => {
  const idx = admin.events.length + 1;
  const newId = `evento_custom_${idx}`;
  const newEv = {
    id: newId,
    title: `NOVO EVENTO #${idx}`,
    desc: "Descreva o efeito deste evento na programação.",
    icon: "event_plantao",
    accent: "#d4a853",
    badges: [],
    sfx: "plantao",
    min_turn: 1,
    enabled: true,
    stack_deltas: {},
  };
  admin.events.unshift(newEv);
  admin.selectedEventId = newId;
  $("#tab-events-count").textContent = String(admin.events.length);
  renderEventsTable();
  renderEventInspector();
  updateDirtyUi();
});

$("#cfg-max-turns").addEventListener("input", (ev) => {
  admin.settings.max_turns = Math.max(1, Math.min(20, parseInt(ev.target.value, 10) || 10));
  updateDirtyUi();
});
$("#btn-turns-2").addEventListener("click", () => {
  admin.settings.max_turns = 2;
  $("#cfg-max-turns").value = 2;
  updateDirtyUi();
});
$("#btn-turns-10").addEventListener("click", () => {
  admin.settings.max_turns = 10;
  $("#cfg-max-turns").value = 10;
  updateDirtyUi();
});

$("#cfg-first-event-turn").addEventListener("input", (ev) => {
  admin.settings.first_event_turn = Math.max(1, Math.min(20, parseInt(ev.target.value, 10) || 1));
  updateDirtyUi();
});
[1, 2, 3].forEach((r) => {
  $(`#btn-ev-turn-${r}`)?.addEventListener("click", () => {
    admin.settings.first_event_turn = r;
    $("#cfg-first-event-turn").value = r;
    updateDirtyUi();
  });
});

[6, 10].forEach((val) => {
  $(`#btn-dem-all-${val}`)?.addEventListener("click", () => {
    admin.settings.initial_demand = admin.settings.initial_demand || {};
    Object.keys(admin.genres).forEach((gid) => {
      admin.settings.initial_demand[gid] = val;
    });
    renderSettingsTab();
    updateDirtyUi();
  });
});

$("#btn-revert").addEventListener("click", () => {
  admin.cards = deepClone(admin.originalCards);
  admin.abilities = deepClone(admin.originalAbilities);
  admin.broadcasters = deepClone(admin.originalBroadcasters);
  admin.events = deepClone(admin.originalEvents);
  admin.botProfiles = deepClone(admin.originalBotProfiles);
  admin.settings = deepClone(admin.originalSettings);
  renderAll();
  toast("Alterações descartadas.");
});

$("#btn-save").addEventListener("click", async () => {
  const btn = $("#btn-save");
  btn.disabled = true;
  btn.textContent = "SALVANDO...";
  try {
    const res = await fetch("/api/admin/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cards: admin.cards,
        abilities: admin.abilities,
        broadcasters: admin.broadcasters,
        events: admin.events,
        bot_profiles: admin.botProfiles,
        settings: admin.settings,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Erro ao salvar");
    admin.originalCards = deepClone(admin.cards);
    admin.originalAbilities = deepClone(admin.abilities);
    admin.originalBroadcasters = deepClone(admin.broadcasters);
    admin.originalEvents = deepClone(admin.events);
    admin.originalBotProfiles = deepClone(admin.botProfiles);
    admin.originalSettings = deepClone(admin.settings);
    renderAll();
    toast(
      `Salvo na engine! (${data.cards_saved} cartas · ${data.abilities_saved} hab. · ${data.broadcasters_saved} emissoras · ${data.events_saved} eventos · ${data.bots_saved} bots)`
    );
  } catch (err) {
    toast(err.message || "Falha ao salvar na engine", true);
  } finally {
    btn.textContent = "SALVAR NA ENGINE";
    updateDirtyUi();
  }
});

$("#btn-run-tests").addEventListener("click", async () => {
  const out = $("#tests-output");
  out.className = "console-out";
  out.textContent = "Executando engine/tests/test_engine.py...";
  try {
    const res = await fetch("/api/admin/run-tests", { method: "POST" });
    const data = await res.json();
    out.classList.add(data.ok ? "pass" : "fail");
    out.textContent = [data.stdout, data.stderr].filter(Boolean).join("\n") || (data.ok ? "PASS" : "FAIL");
  } catch (err) {
    out.classList.add("fail");
    out.textContent = String(err);
  }
});

$("#btn-run-sim").addEventListener("click", async () => {
  const btn = $("#btn-run-sim");
  const out = $("#sim-output");
  const n = parseInt($("#sim-matches").value, 10) || 400;
  btn.disabled = true;
  out.innerHTML = `<div class="console-out">Simulando ${n} partidas com bots contra o catálogo salvo...</div>`;
  try {
    const res = await fetch(`/api/admin/simulate?matches=${n}`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Erro na simulação");
    const r = data.result;
    const rows = (r.broadcasters || [])
      .map(
        (st) => `
        <tr>
          <td><strong>${st.name}</strong> <span class="muted">($${st.starting_cash})</span></td>
          <td style="font-family:var(--font-mono)">${st.win_rate.toFixed(1)}%</td>
          <td style="font-family:var(--font-mono);color:${st.wr_delta >= 0 ? "var(--cash)" : "var(--ibope)"}">${st.wr_delta >= 0 ? "+" : ""}${st.wr_delta.toFixed(2)} pp</td>
          <td style="font-family:var(--font-mono)">${st.parity_idx.toFixed(1)}</td>
          <td style="font-family:var(--font-mono)">${st.avg_ibope.toFixed(1)}</td>
        </tr>`
      )
      .join("");
    const botRows = (r.bot_profiles || [])
      .map(
        (st) => `
        <tr>
          <td><strong>${st.name}</strong> <span class="muted">(${st.games})</span></td>
          <td style="font-family:var(--font-mono)">${st.win_rate.toFixed(1)}%</td>
          <td style="font-family:var(--font-mono);color:${st.wr_delta >= 0 ? "var(--cash)" : "var(--ibope)"}">${st.wr_delta >= 0 ? "+" : ""}${st.wr_delta.toFixed(2)} pp</td>
          <td style="font-family:var(--font-mono)">${st.parity_idx.toFixed(1)}</td>
          <td style="font-family:var(--font-mono)">${st.avg_ibope.toFixed(1)}</td>
        </tr>`
      )
      .join("");

    out.innerHTML = `
      <div class="stat-chip" style="margin-bottom:10px"><strong>Spread entre Emissoras:</strong> ${r.broadcaster_spread_pp.toFixed(2)} pp • ${n} partidas (10 rd) em ${r.elapsed_s}s</div>
      <div class="table-wrap" style="max-height:none;margin-bottom:12px">
        <table class="cards-table">
          <thead><tr><th>Emissora</th><th>Win Rate</th><th>Delta</th><th>Paridade</th><th>IBOPE Médio</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      ${
        botRows
          ? `<div class="box-kicker" style="font-size:0.86rem;margin-bottom:6px">DESEMPENHO POR ESTRATÉGIA DE BOT</div>
             <div class="table-wrap" style="max-height:none">
               <table class="cards-table">
                 <thead><tr><th>Bot (partidas)</th><th>Win Rate</th><th>Delta</th><th>Paridade</th><th>IBOPE Médio</th></tr></thead>
                 <tbody>${botRows}</tbody>
               </table>
             </div>`
          : ""
      }
    `;
  } catch (err) {
    out.innerHTML = `<div class="console-out fail">${err.message || err}</div>`;
  } finally {
    btn.disabled = false;
  }
});

loadAdminState().catch((err) => toast(`Erro ao carregar Admin Studio: ${err.message}`, true));
