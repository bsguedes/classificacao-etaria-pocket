// Classificação Etária Pocket — Local Admin Studio Client
const $ = (sel) => document.querySelector(sel);

const admin = {
  originalCards: [],
  cards: [],
  originalSettings: null,
  settings: null,
  originalAbilities: [],
  broadcasters: [],
  independentShows: [],
  abilities: [],
  abilityMap: {},
  genres: {},
  selectedCardId: null,
};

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

function countDirty() {
  let n = 0;
  for (const c of admin.cards) {
    if (isCardDirty(c)) n += 1;
  }
  for (const a of admin.abilities) {
    if (isAbilityDirty(a)) n += 1;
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
  if (card.ability_type === "combo" && p.partner) return `Parceiro: ${p.partner}`;
  if (card.ability_type === "draw" && p.count) return `+${p.count} carta(s)`;
  if (card.ability_type === "boost_genre") {
    const g = admin.genres[p.genre]?.short || p.genre || "";
    return `${g} +${(Number(p.delta) || 1) + 1}`;
  }
  if (card.ability_type === "piao" && p.threshold) return `Limiar > ${p.threshold}`;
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
  admin.broadcasters = data.broadcasters;
  admin.independentShows = data.independent_shows;
  admin.abilities = deepClone(data.abilities);
  admin.abilityMap = Object.fromEntries(admin.abilities.map((a) => [a.id, a]));
  admin.genres = data.genres;

  populateFilters();
  renderAll();
}

function populateFilters() {
  const gSel = $("#filter-genre");
  gSel.innerHTML = `<option value="">Todos os Gêneros</option>`;
  Object.values(admin.genres).forEach((g) => {
    const opt = document.createElement("option");
    opt.value = g.id;
    opt.textContent = g.name;
    gSel.appendChild(opt);
  });

  const aSel = $("#filter-ability");
  aSel.innerHTML = `<option value="">Todas Habilidades (${admin.abilities.length})</option>`;
  admin.abilities.forEach((a) => {
    const opt = document.createElement("option");
    opt.value = a.id;
    opt.textContent = `${a.name} (${a.id})`;
    aSel.appendChild(opt);
  });
}

function renderAll() {
  admin.abilityMap = Object.fromEntries(admin.abilities.map((a) => [a.id, a]));
  $("#tab-cards-count").textContent = String(admin.cards.length);
  $("#tab-abilities-count").textContent = String(admin.abilities.length);
  renderSummaryStrip();
  renderCardsTable();
  renderInspector();
  renderAbilitiesTab();
  renderSettingsTab();
  updateDirtyUi();
}

function renderAbilitiesTab() {
  const wrap = $("#abilities-grid");
  if (!wrap) return;
  const q = ($("#filter-ab-search")?.value || "").trim().toLowerCase();
  wrap.innerHTML = "";

  const list = admin.abilities.filter((ab) => {
    if (!q) return true;
    return `${ab.id} ${ab.name} ${ab.desc}`.toLowerCase().includes(q);
  });

  list.forEach((ab) => {
    const usedCards = admin.cards.filter((c) => c.ability_type === ab.id);
    const dirty = isAbilityDirty(ab);
    const card = document.createElement("div");
    card.className = `ab-card ${dirty ? "dirty" : ""}`;

    const valFields = (ab.value_defs || [])
      .map((vd) => {
        const curVal = ab.values?.[vd.key] ?? vd.min ?? 0;
        return `<div class="ab-val-item">
          <label>${vd.label} (${vd.min}–${vd.max})</label>
          <input type="number" min="${vd.min}" max="${vd.max}" value="${curVal}" data-ab-val="${vd.key}" />
        </div>`;
      })
      .join("");

    const cardLinks = usedCards
      .map((c) => `<button type="button" class="ab-card-link" data-jump-card="${c.id}">${c.name}</button>`)
      .join("");

    card.innerHTML = `
      <div class="ab-card-head">
        <div style="display:flex;align-items:center;gap:8px">
          <span class="ab-code">${ab.id}</span>
          <span class="muted">${usedCards.length} carta(s)</span>
        </div>
        <button type="button" class="btn btn-xs btn-outline" data-reset-ab="${ab.id}" ${dirty ? "" : "disabled"}>RESTAURAR</button>
      </div>
      <div class="field" style="margin-bottom:0">
        <label>Nome da Habilidade</label>
        <input type="text" data-ab-field="name" value="${ab.name.replace(/"/g, "&quot;")}" />
      </div>
      <div class="field" style="margin-bottom:0">
        <label>Descrição (Manual &amp; Inspetor)</label>
        <textarea rows="2" data-ab-field="desc">${ab.desc || ""}</textarea>
      </div>
      <div class="ab-values-grid">${valFields}</div>
      <div class="ab-used-by">
        <span class="muted" style="font-size:0.68rem">Cartas:</span>
        ${cardLinks || `<span class="muted" style="font-size:0.68rem">Nenhuma carta usando</span>`}
      </div>
    `;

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
      card.classList.toggle("dirty", isAbilityDirty(ab));
      card.querySelector("[data-reset-ab]").disabled = !isAbilityDirty(ab);
      renderInspector();
      updateDirtyUi();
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

function renderSummaryStrip() {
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
  $("#cards-summary-strip").innerHTML = chips.join("");
}

function getFilteredCards() {
  const q = ($("#filter-search").value || "").trim().toLowerCase();
  const fg = $("#filter-genre").value;
  const fa = $("#filter-age").value;
  const fab = $("#filter-ability").value;
  const sort = $("#filter-sort").value;

  let list = admin.cards.filter((c) => {
    if (fg && c.genre !== fg) return false;
    if (fa && c.age !== fa) return false;
    if (fab && c.ability_type !== fab) return false;
    if (q) {
      const hay = `${c.id} ${c.name} ${c.lore} ${c.ability_type}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorters = {
    id: (a, b) => a.id - b.id,
    name: (a, b) => a.name.localeCompare(b.name, "pt-BR"),
    cost_desc: (a, b) => b.cost - a.cost || a.name.localeCompare(b.name, "pt-BR"),
    cost_asc: (a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "pt-BR"),
    ibope_desc: (a, b) => b.ibope - a.ibope || a.name.localeCompare(b.name, "pt-BR"),
    ibope_asc: (a, b) => a.ibope - b.ibope || a.name.localeCompare(b.name, "pt-BR"),
    ability: (a, b) => a.ability_type.localeCompare(b.ability_type) || a.name.localeCompare(b.name, "pt-BR"),
  };
  list.sort(sorters[sort] || sorters.id);
  return list;
}

function renderCardsTable() {
  const tbody = $("#cards-tbody");
  const rows = getFilteredCards();
  tbody.innerHTML = "";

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
        <span class="ab-pill">${ab.name}</span>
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
        return `<div class="field" style="margin-bottom:6px">
          <label>${p.label}</label>
          <input type="number" data-param-key="${p.key}" data-param-type="int" min="${p.min ?? 0}" max="${p.max ?? 20}" value="${curVal}" />
        </div>`;
      })
      .join("");
    paramsHtml = `<div class="params-box"><div class="box-kicker" style="font-size:0.84rem;margin-bottom:6px">PARÂMETROS DA HABILIDADE</div>${fields}</div>`;
  }

  box.innerHTML = `
    <div class="insp-head">
      <img class="insp-photo" src="/media/cards/${encodeURIComponent(card.img)}" alt="${card.name}" onerror="this.style.visibility='hidden'" />
      <div style="flex:1">
        <div class="muted" style="font-family:var(--font-mono)">CARTA #${card.id} • ${card.img}</div>
        <h2 style="font-family:var(--font-display);margin:2px 0 4px;font-size:1.55rem">${card.name}</h2>
        ${isCardDirty(card) ? `<span class="dirty-pill">MODIFICADA</span>` : `<span class="muted">Sincronizada com a engine</span>`}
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

    <div class="ability-desc-box">${abMeta.desc}</div>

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
      const v = el.dataset.paramType === "int" ? parseInt(el.value, 10) : el.value;
      if (v === "" || Number.isNaN(v)) {
        delete card.ability_param[k];
      } else {
        card.ability_param[k] = v;
      }
    });
    renderSummaryStrip();
    renderCardsTable();
    updateDirtyUi();
  };

  ["#insp-name", "#insp-genre", "#insp-age", "#insp-cost", "#insp-ibope", "#insp-year", "#insp-label", "#insp-lore"].forEach(
    (sel) => $(sel).addEventListener("input", syncCard)
  );
  box.querySelectorAll("[data-param-key]").forEach((el) => el.addEventListener("input", syncCard));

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

function renderSettingsTab() {
  if (!admin.settings) return;
  $("#cfg-max-turns").value = admin.settings.max_turns;

  const bWrap = $("#broadcasters-list");
  bWrap.innerHTML = "";
  admin.broadcasters.forEach((b) => {
    const curCash = admin.settings.broadcasters?.[b.id]?.starting_cash ?? b.starting_cash;
    const logoRel = String(b.logo || "").replace(/^\/?(static\/)?assets\//i, "");
    const div = document.createElement("div");
    div.className = "b-card";
    div.style.borderLeftColor = b.color || "#d4a853";
    div.innerHTML = `
      <div class="b-card-top">
        <div style="display:flex;align-items:center;gap:8px">
          <img class="b-logo" src="/media/assets/${logoRel}" alt="${b.name}" />
          <div>
            <strong>${b.name}</strong>
            <div class="muted">${b.champion}</div>
          </div>
        </div>
        <div class="b-cash-edit">
          <span>CAIXA</span>
          <input type="number" min="0" max="20" value="${curCash}" data-bid="${b.id}" />
        </div>
      </div>
      <div class="muted" style="line-height:1.35"><strong>Passiva:</strong> ${b.passive_desc}</div>
    `;
    div.querySelector("input").addEventListener("input", (ev) => {
      admin.settings.broadcasters[b.id] = {
        starting_cash: Math.max(0, Math.min(20, parseInt(ev.target.value, 10) || 0)),
      };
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

["#filter-search", "#filter-genre", "#filter-age", "#filter-ability", "#filter-sort"].forEach((sel) => {
  $(sel).addEventListener("input", renderCardsTable);
});
$("#filter-ab-search")?.addEventListener("input", renderAbilitiesTab);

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

$("#btn-revert").addEventListener("click", () => {
  admin.cards = deepClone(admin.originalCards);
  admin.abilities = deepClone(admin.originalAbilities);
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
      body: JSON.stringify({ cards: admin.cards, abilities: admin.abilities, settings: admin.settings }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Erro ao salvar");
    admin.originalCards = deepClone(admin.cards);
    admin.originalAbilities = deepClone(admin.abilities);
    admin.originalSettings = deepClone(admin.settings);
    renderAll();
    toast(`Salvo na engine! (${data.cards_saved} cartas + ${data.abilities_saved} habilidades + MANUAL.md + bundle sincronizados)`);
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
    out.innerHTML = `
      <div class="stat-chip" style="margin-bottom:10px"><strong>Spread entre Emissoras:</strong> ${r.broadcaster_spread_pp.toFixed(2)} pp • ${n} partidas (10 rd) em ${r.elapsed_s}s</div>
      <div class="table-wrap" style="max-height:none">
        <table class="cards-table">
          <thead><tr><th>Emissora</th><th>Win Rate</th><th>Delta</th><th>Paridade</th><th>IBOPE Médio</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  } catch (err) {
    out.innerHTML = `<div class="console-out fail">${err.message || err}</div>`;
  } finally {
    btn.disabled = false;
  }
});

loadAdminState().catch((err) => toast(`Erro ao carregar Admin Studio: ${err.message}`, true));
