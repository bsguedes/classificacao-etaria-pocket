// Classificação Etária Pocket v2 — 3D Perspective Tabletop Client + Share de 100 IBOPE
const {
  apiUrl,
  wsUrl,
  assetUrl,
  inviteUrl,
  getApiBase,
  setApiBase,
} = window.CEConfig;

const {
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
  setAbilityCategoryMap,
  getAbilityCategory,
  abilityCategoryBadgeHtml,
} = window.CEIcons;

const SLOT_TIMECODES = {
  manha: "06:00",
  tarde: "13:00",
  noite: "19:00",
  horario_nobre: "21:00",
  madrugada: "00:00",
};

const DEMAND_TIERS = [
  { tier: 1, range: "0–2", label: "Muito Baixa", color: "#94a3b8" },
  { tier: 2, range: "3–5", label: "Baixa", color: "#fbbf24" },
  { tier: 3, range: "6–8", label: "Normal", color: "#f3ece0" },
  { tier: 4, range: "9–11", label: "Alta", color: "#4ade80" },
  { tier: 5, range: "12", label: "Popular", color: "#fda4af" },
];

const SLOT_POP_META = {
  1: { label: "Muito Baixa", bars: 1, color: "#94a3b8" },
  2: { label: "Baixa", bars: 2, color: "#fbbf24" },
  3: { label: "Normal", bars: 3, color: "#f3ece0" },
  4: { label: "Muito Popular", bars: 4, color: "#4ade80" },
  5: { label: "Audiência Recorde", bars: 4, color: "#fda4af" },
};

const SLOT_ARTICLES = {
  manha: "da Manhã",
  tarde: "da Tarde",
  noite: "da Noite",
  horario_nobre: "do Horário Nobre",
  madrugada: "da Madrugada",
};

function getDemandTierInfo(st) {
  const idx = Math.max(1, Math.min(5, Number(st?.demand_tier ?? st?.multiplier ?? 1))) - 1;
  return DEMAND_TIERS[idx];
}

function getSlotPopularityInfo(sl) {
  const baseCap = Number(sl?.base_cap ?? sl?.ibope_cap ?? 20);
  const effCap = Number(sl?.effective_cap ?? sl?.cap ?? baseCap);
  let tier = Number(sl?.popularity_tier || 0);
  if (!tier) {
    if (effCap <= 12) tier = 1;
    else if (effCap <= 17) tier = 2;
    else if (effCap <= 24) tier = 3;
    else if (effCap <= 32) tier = 4;
    else tier = 5;
  }
  const pm = SLOT_POP_META[tier] || SLOT_POP_META[3];
  const sid = sl?.id || sl?.slot_id;
  const art = SLOT_ARTICLES[sid] || `de ${sl?.name || sl?.slot_name || ""}`;
  let phrase = sl?.popularity_phrase;
  if (!phrase) {
    if (tier === 1) phrase = `A faixa ${art} está com popularidade muito baixa`;
    else if (tier === 2) phrase = `A faixa ${art} está com baixa popularidade`;
    else if (tier === 3) phrase = `A faixa ${art} está com popularidade normal`;
    else if (tier === 4) phrase = `A faixa ${art} está muito popular`;
    else phrase = `A faixa ${art} está com audiência recorde`;
  }
  return {
    tier,
    label: sl?.popularity_label || pm.label,
    phrase,
    bars: pm.bars,
    color: pm.color,
    baseCap,
    effCap,
    changed: effCap !== baseCap,
  };
}

function slotPopularityIndicatorHtml(sl) {
  const pop = getSlotPopularityInfo(sl);
  if (state.devMode) {
    const cls = pop.changed ? (pop.effCap > pop.baseCap ? "cap-boosted" : "cap-nerfed") : "";
    return `<span class="slot-cap-tag ${cls}" title="Teto efetivo: ${pop.effCap} (base ${pop.baseCap})">${pop.effCap}${pop.changed ? "*" : ""}</span>`;
  }
  const bars = [1, 2, 3, 4]
    .map((n) => `<span class="slot-pop-bar ${n <= pop.bars ? "on" : ""}"></span>`)
    .join("");
  return `<span class="slot-pop-meter" style="--pop-color:${pop.color}" title="${pop.phrase}">${bars}</span>`;
}

const state = {
  mode: "online", // "online" (FastAPI WS/HTTP) | "solo" (100% client-side Python via Pyodide)
  devMode: false,
  logTab: "history",
  _devTapTimes: [],
  pbTurnKey: null,
  pbStep: 0, // 0..4 = Manhã..Madrugada, 5 = Placar Final
  pbPaused: false,
  pbSpeed: 1,
  pbTimer: null,
  finishRevealKey: null,
  finishRevealedFromRank: 999,
  finishLastRevealedRank: null,
  finishTimer: null,
  roomCode: null,
  playerId: null,
  ws: null,
  wsReconnectTimer: null,
  wsReconnectAttempts: 0,
  game: null,
  soundEnabled: true,
  lastEventTurnKey: null,
  lastPhaseKey: null,
  lastDraftToastTurn: 0,
  useTrump: false,
  selectedCard: null,
  selectedSlot: null,
  handModalIndex: -1,
  rentSelectedIndie: null,
  rentSelectedSlot: null,
  splashTimer: null,
};

// ---------------- Web Audio Synthesized Brazilian TV SFX ----------------
let audioCtx = null;
function getAudio() {
  if (!state.soundEnabled) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function playTone(freq, startOffset, duration, type = "triangle", gainVal = 0.14) {
  const ctx = getAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(gainVal, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration);
}

const SFX = {
  plantao() {
    [523.25, 659.25, 523.25, 659.25, 783.99].forEach((n, i) => playTone(n, i * 0.11, 0.1, "square", 0.08));
  },
  piao() {
    for (let i = 0; i < 8; i++) playTone(300 + i * 70, i * 0.06, 0.05, "triangle", 0.1);
    playTone(880, 0.52, 0.25, "sine", 0.14);
  },
  combo() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => playTone(n, i * 0.08, 0.2, "triangle", 0.12));
  },
  dadoWin() {
    [440, 554.37, 659.25].forEach((n, i) => playTone(n, i * 0.09, 0.18, "triangle", 0.12));
  },
  dadoFail() {
    playTone(340, 0, 0.18, "sawtooth", 0.08);
    playTone(240, 0.18, 0.28, "sawtooth", 0.08);
  },
  lock() {
    playTone(620, 0, 0.08, "sine", 0.1);
  },
  slotTick() {
    playTone(460, 0, 0.06, "triangle", 0.07);
    playTone(690, 0.05, 0.08, "sine", 0.07);
  },
  cashPop() {
    playTone(880, 0, 0.06, "sine", 0.06);
    playTone(1174, 0.05, 0.08, "sine", 0.06);
  },
  suspenseBeat(stepFromBottom = 0) {
    const base = 260 + Math.min(6, stepFromBottom) * 55;
    playTone(base, 0, 0.14, "triangle", 0.11);
    playTone(base * 1.25, 0.08, 0.18, "sine", 0.1);
  },
  drumroll() {
    for (let i = 0; i < 10; i++) {
      playTone(150 + i * 18, i * 0.14, 0.07, "triangle", 0.07);
    }
  },
  championFanfare() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) =>
      playTone(n, i * 0.09, i === 4 ? 0.45 : 0.18, "triangle", 0.15)
    );
  },
};

const $ = (sel) => document.querySelector(sel);

function hydrateStaticIcons() {
  document.querySelectorAll("[data-ic]").forEach((el) => {
    el.innerHTML = svgIcon(el.dataset.ic, "ic");
  });
  $("#btn-close-card-modal").innerHTML = svgIcon("close", "ic");
  $("#btn-close-info-modal").innerHTML = svgIcon("close", "ic");
  $("#btn-close-rent-modal").innerHTML = svgIcon("close", "ic");
  $("#btn-card-prev").innerHTML = svgIcon("chevron_left", "ic");
  $("#btn-card-next").innerHTML = svgIcon("chevron_right", "ic");
  $("#btn-hud-log").innerHTML = svgIcon("history", "ic");
  $("#btn-info-broadcaster").innerHTML = svgIcon("info", "ic");
  $("#btn-hud-tutorial").innerHTML = svgIcon("help", "ic");
  $("#btn-sound").innerHTML = svgIcon("sound_on", "ic");
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((el) => el.classList.remove("active"));
  $(`#${id}`).classList.add("active");
}

function toast(msg) {
  const box = $("#toast-container");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function cardImgHtml(card, cls = "tv-card-img") {
  const iconKey = state.game?.genres?.[card.genre]?.icon || "tv";
  if (!card.img) {
    return `<div class="tv-card-fallback">${svgIcon(card.is_intern ? "users" : iconKey, "ic-lg")}</div>`;
  }
  return `<img class="${cls}" src="${assetUrl(`cards/${encodeURIComponent(card.img)}`)}" alt="${card.name}" onerror="this.style.display='none'" />`;
}

// ---------------- Rich Drawn-Symbol Text Formatting ----------------
function formatEventBadgeText(txt) {
  return String(txt || "")
    .replace(/\$/g, "")
    .trim();
}

function escapeHtml(txt) {
  return String(txt || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatRichGameText(txt) {
  return escapeHtml(txt)
    .replace(/([+-]?\d+)\s*\$/g, (_, n) => cashValHtml(n))
    .replace(/\$\s*(\d+)/g, (_, n) => cashValHtml(n))
    .replace(/([+-]?\d+)\s*pts\b/gi, (_, n) => ibopeValHtml(n));
}

// ---------------- Fullscreen Phase Transition Splash ----------------
function showPhaseSplash({ kicker, icon, title, badges = [], sub = "", accent = "#d4a853", duration = 1800, requireTap = false }) {
  const overlay = $("#phase-splash");
  const card = $("#splash-card");
  if (state.splashTimer) clearTimeout(state.splashTimer);

  card.style.borderColor = accent;
  $("#splash-kicker").textContent = kicker;
  $("#splash-kicker").style.background = accent;
  $("#splash-icon").innerHTML = svgIcon(icon, "ic-xl");
  $("#splash-icon").style.color = accent;
  $("#splash-title").textContent = title;
  $("#splash-badges").innerHTML = badges
    .map((b) => `<span class="splash-badge">${svgIcon(b.icon, "ic")}<span>${formatEventBadgeText(b.text)}</span></span>`)
    .join("");
  $("#splash-sub").innerHTML = formatRichGameText(sub);

  $("#btn-splash-continue").classList.toggle("hidden", !requireTap);
  $("#splash-tap-hint").classList.toggle("hidden", requireTap);

  overlay.classList.remove("hidden");
  if (!requireTap && duration > 0) {
    state.splashTimer = setTimeout(() => {
      overlay.classList.add("hidden");
    }, duration);
  }
}

$("#phase-splash").addEventListener("click", () => {
  if (state.splashTimer) clearTimeout(state.splashTimer);
  $("#phase-splash").classList.add("hidden");
  if (state.mode === "tutorial") {
    window.CETutorialMatch?.syncCoach(state.game);
    return;
  }
  if (state.game?.turn === 1 && !localStorage.getItem("ce_pocket_tutorial_seen")) {
    openTutorial(0);
  }
});

// ---------------- Home & Backend Connection ----------------
let homeTickerTimer = null;

function updateServerUi(status, labelText) {
  const dot = $("#server-dot");
  const txt = $("#server-status-text");
  const input = $("#input-api-base");
  if (dot) {
    dot.classList.remove("online", "offline");
    if (status === "online") dot.classList.add("online");
    if (status === "offline") dot.classList.add("offline");
  }
  if (txt) txt.textContent = labelText;
  if (input && document.activeElement !== input) {
    input.value = getApiBase();
  }
}

async function checkServerAndLoadMeta() {
  const base = getApiBase();
  if (!base && !window.CEConfig.isLocalOrLanHost(window.location.hostname)) {
    updateServerUi("checking", "Modo Solo pronto • Configure um servidor para Online");
    return false;
  }
  updateServerUi("checking", `Conectando em ${base || window.location.origin}...`);
  try {
    const res = await fetch(apiUrl("/api/meta"));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const meta = await res.json();
    const displayHost = (base || window.location.origin).replace(/^https?:\/\//i, "");
    updateServerUi("online", `API online • ${displayHost}`);
    $("#server-config-form")?.classList.add("hidden");
    const tips = meta.loading_tips || [];
    if (tips.length) {
      if (homeTickerTimer) clearInterval(homeTickerTimer);
      let i = 0;
      $("#home-ticker").textContent = tips[0];
      homeTickerTimer = setInterval(() => {
        i = (i + 1) % tips.length;
        $("#home-ticker").textContent = tips[i];
      }, 3800);
    }
    return true;
  } catch (e) {
    console.error(e);
    updateServerUi("offline", "Offline para Online • Modo Solo disponível");
    return false;
  }
}

async function initHome() {
  hydrateStaticIcons();
  const params = new URLSearchParams(window.location.search);
  const preRoom = params.get("room");
  if (preRoom) $("#input-room-code").value = preRoom.toUpperCase();

  $("#btn-toggle-server-cfg")?.addEventListener("click", () => {
    $("#server-config-form")?.classList.toggle("hidden");
    $("#input-api-base").value = getApiBase();
    $("#input-api-base")?.focus();
  });

  $("#btn-save-api-base")?.addEventListener("click", async () => {
    setApiBase($("#input-api-base").value);
    const ok = await checkServerAndLoadMeta();
    toast(ok ? "Servidor conectado!" : "Não foi possível alcançar essa API.");
  });

  await checkServerAndLoadMeta();
}

$("#btn-play-solo").addEventListener("click", async () => {
  const btn = $("#btn-play-solo");
  if (btn.disabled) return;
  if (!window.CESoloEngine) {
    return toast("Motor solo não carregado.");
  }
  btn.disabled = true;
  const bootBar = $("#solo-boot-bar");
  const bootText = $("#solo-boot-text");
  if (!window.CESoloEngine.isReady()) {
    bootBar?.classList.remove("hidden");
  }
  try {
    const name = $("#input-name").value.trim() || "Emissora 1";
    const data = await window.CESoloEngine.createSoloRoom(name, null, 2, (msg) => {
      if (bootText) bootText.textContent = msg;
    });
    bootBar?.classList.add("hidden");
    connectSoloRoom(data.room_code, data.player_id, data.state);
  } catch (err) {
    console.error("Solo engine init failed", err);
    bootBar?.classList.add("hidden");
    toast(err?.message || "Erro ao inicializar motor Python no navegador.");
  } finally {
    btn.disabled = false;
  }
});

function startTutorialMatch() {
  if (!window.CETutorialMatch) return toast("Tutorial interativo não carregado.");
  const name = $("#input-name")?.value?.trim() || "Você";
  const initialState = window.CETutorialMatch.start(name);
  connectTutorialRoom(initialState);
}

$("#btn-play-tutorial")?.addEventListener("click", startTutorialMatch);

window._ceStartTutorialMatch = startTutorialMatch;
window._ceTutorialResync = () => {
  if (state.mode === "tutorial" && state.game) {
    window.CETutorialMatch?.syncCoach(state.game);
  }
};
window._ceExitTutorialToHome = () => {
  stopRevealPlayback();
  stopFinishSuspense();
  window.CETutorialMatch?.stop();
  state.mode = "online";
  state.game = null;
  state.roomCode = null;
  state.playerId = null;
  $("#reveal-overlay").classList.add("hidden");
  $("#card-modal").classList.add("hidden");
  $("#rent-modal").classList.add("hidden");
  $("#info-modal").classList.add("hidden");
  showScreen("screen-home");
};

$("#btn-create-room").addEventListener("click", async () => {
  const btn = $("#btn-create-room");
  if (btn.disabled) return;
  if (!getApiBase() && !window.CEConfig.isLocalOrLanHost(window.location.hostname)) {
    $("#server-config-form")?.classList.remove("hidden");
    return toast("Configure a URL do servidor da API abaixo primeiro!");
  }
  btn.disabled = true;
  try {
    const name = $("#input-name").value.trim() || "Emissora 1";
    const res = await fetch(apiUrl("/api/rooms"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ player_name: name }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.detail || "Erro ao criar mesa");
    connectRoom(data.room_code, data.player_id, data.state);
  } catch (err) {
    console.error(err);
    toast("Não foi possível conectar ao servidor.");
    $("#server-config-form")?.classList.remove("hidden");
  } finally {
    btn.disabled = false;
  }
});

$("#btn-join-room").addEventListener("click", async () => {
  const btn = $("#btn-join-room");
  if (btn.disabled) return;
  if (!getApiBase() && !window.CEConfig.isLocalOrLanHost(window.location.hostname)) {
    $("#server-config-form")?.classList.remove("hidden");
    return toast("Configure a URL do servidor da API abaixo primeiro!");
  }
  const name = $("#input-name").value.trim() || "Jogador";
  const code = $("#input-room-code").value.trim().toUpperCase();
  if (code.length < 4) return toast("Digite o código de 4 letras!");
  btn.disabled = true;
  try {
    const res = await fetch(apiUrl(`/api/rooms/${code}/join`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ player_name: name }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.detail || "Erro ao entrar");
    connectRoom(data.room_code, data.player_id, data.state);
  } catch (err) {
    console.error(err);
    toast("Não foi possível conectar ao servidor.");
    $("#server-config-form")?.classList.remove("hidden");
  } finally {
    btn.disabled = false;
  }
});

function applyIncomingState(nextState) {
  if (!nextState) return;
  if (nextState.ability_category_map && setAbilityCategoryMap) {
    setAbilityCategoryMap(nextState.ability_category_map);
  }
  const prevPhase = state.game?.phase;
  state.game = nextState;
  if (state.game.phase === "action" && prevPhase !== "action") {
    state.useTrump = false;
    const ld = state.game.me?.last_draft;
    if (ld && state.lastDraftToastTurn !== state.game.turn) {
      state.lastDraftToastTurn = state.game.turn;
      if (ld.was_intern && ld.intern_reason === "discarded_same_stack") {
        toast(`Descarte no mesmo baralho: chegou ${ld.card_name} (demanda mantida)!`);
      } else if (ld.was_intern) {
        toast(`Baralho vazio! Chegou ${ld.card_name}`);
      } else {
        toast(`Contratado: ${ld.card_name}`);
      }
    }
  }
  render();
}

function openRoomWebSocket() {
  if (!state.roomCode || !state.playerId) return;
  if (state.wsReconnectTimer) {
    clearTimeout(state.wsReconnectTimer);
    state.wsReconnectTimer = null;
  }
  if (state.ws) {
    const oldWs = state.ws;
    oldWs.onopen = null;
    oldWs.onmessage = null;
    oldWs.onerror = null;
    oldWs.onclose = null;
    try {
      if (oldWs.readyState === WebSocket.OPEN || oldWs.readyState === WebSocket.CONNECTING) {
        oldWs.close();
      }
    } catch (_) {}
  }

  const code = state.roomCode;
  const playerId = state.playerId;
  const ws = new WebSocket(wsUrl(`/ws/${code}/${playerId}`));
  state.ws = ws;

  ws.onopen = () => {
    state.wsReconnectAttempts = 0;
  };

  ws.onmessage = (ev) => {
    try {
      const msg = JSON.parse(ev.data);
      if (msg.type === "state") {
        applyIncomingState(msg.data);
      } else if (msg.type === "error") {
        toast(msg.message);
      }
    } catch (err) {
      console.error("WS parse error", err);
    }
  };

  ws.onerror = () => {
    // Fallback HTTP commands remain active even if WS fails/reconnects
  };

  ws.onclose = (ev) => {
    if (state.ws !== ws) return;
    if (ev.code === 4004) {
      toast("Mesa encerrada no servidor.");
      return;
    }
    if (state.roomCode === code && state.playerId === playerId) {
      state.wsReconnectAttempts += 1;
      const delay = Math.min(3000, 600 * state.wsReconnectAttempts);
      state.wsReconnectTimer = setTimeout(() => {
        if (state.roomCode === code && state.playerId === playerId) {
          openRoomWebSocket();
        }
      }, delay);
    }
  };
}

function connectRoom(code, playerId, initialState) {
  window.CETutorialMatch?.stop();
  state.mode = "online";
  state.roomCode = code;
  state.playerId = playerId;
  state.wsReconnectAttempts = 0;
  state.lastEventTurnKey = null;
  state.lastPhaseKey = null;
  state.lastDraftToastTurn = 0;
  state.game = initialState;
  openRoomWebSocket();
  render();
}

function connectSoloRoom(code, playerId, initialState) {
  window.CETutorialMatch?.stop();
  if (state.wsReconnectTimer) {
    clearTimeout(state.wsReconnectTimer);
    state.wsReconnectTimer = null;
  }
  if (state.ws) {
    const oldWs = state.ws;
    oldWs.onopen = null;
    oldWs.onmessage = null;
    oldWs.onerror = null;
    oldWs.onclose = null;
    try {
      oldWs.close();
    } catch (_) {}
    state.ws = null;
  }
  state.mode = "solo";
  state.roomCode = code;
  state.playerId = playerId;
  state.lastEventTurnKey = null;
  state.lastPhaseKey = null;
  state.lastDraftToastTurn = 0;
  state.game = initialState;
  render();
}

function connectTutorialRoom(initialState) {
  if (state.wsReconnectTimer) {
    clearTimeout(state.wsReconnectTimer);
    state.wsReconnectTimer = null;
  }
  if (state.ws) {
    try {
      state.ws.close();
    } catch (_) {}
    state.ws = null;
  }
  state.mode = "tutorial";
  state.roomCode = "TUTO";
  state.playerId = "human";
  state.useTrump = false;
  state.lastEventTurnKey = null;
  state.lastPhaseKey = null;
  state.lastDraftToastTurn = 0;
  state.game = initialState;
  render();
}

async function sendCommandHttp(payload) {
  if (!state.roomCode || !state.playerId) return;
  try {
    const res = await fetch(
      apiUrl(`/api/rooms/${encodeURIComponent(state.roomCode)}/players/${encodeURIComponent(state.playerId)}/command`),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      toast(data.detail || "Não foi possível executar essa ação.");
      return;
    }
    if (data.state) {
      applyIncomingState(data.state);
    }
  } catch (err) {
    console.error("HTTP command fallback failed", err);
    toast("Falha de conexão com o servidor. Tente novamente.");
  }
}

function sendWS(payload) {
  if (state.mode === "tutorial") {
    const res = window.CETutorialMatch?.dispatch(payload);
    if (!res?.ok) {
      toast(res?.error || "Não foi possível executar essa ação.");
      return;
    }
    if (res.state) applyIncomingState(res.state);
    return;
  }
  if (state.mode === "solo") {
    window.CESoloEngine.dispatchCommand(payload)
      .then((res) => {
        if (!res?.ok) {
          toast(res?.error || "Não foi possível executar essa ação.");
          return;
        }
        if (res.state) applyIncomingState(res.state);
      })
      .catch((err) => {
        console.error("Solo dispatch error", err);
        toast("Erro no motor local Python.");
      });
    return;
  }
  if (state.ws && state.ws.readyState === WebSocket.OPEN) {
    try {
      state.ws.send(JSON.stringify(payload));
      return;
    } catch (err) {
      console.warn("WS send failed, falling back to HTTP", err);
    }
  }
  // If WS is still CONNECTING, CLOSED, or unavailable (e.g. instant tap / mobile Safari),
  // immediately deliver via HTTP fallback so clicks are NEVER silently dropped!
  sendCommandHttp(payload);
  if (!state.ws || state.ws.readyState === WebSocket.CLOSED) {
    openRoomWebSocket();
  }
}

document.addEventListener("visibilitychange", () => {
  if (
    state.mode === "online" &&
    document.visibilityState === "visible" &&
    state.roomCode &&
    state.playerId &&
    (!state.ws || state.ws.readyState === WebSocket.CLOSED)
  ) {
    openRoomWebSocket();
  }
});

window.addEventListener("online", () => {
  if (
    state.mode === "online" &&
    state.roomCode &&
    state.playerId &&
    (!state.ws || state.ws.readyState === WebSocket.CLOSED)
  ) {
    openRoomWebSocket();
  }
});

// ---------------- Render Router ----------------
function render() {
  const g = state.game;
  if (!g) return;

  if (g.abilities && window.CEIcons?.setAbilityCatalog) {
    window.CEIcons.setAbilityCatalog(g.abilities);
  } else if (g.ability_category_map && setAbilityCategoryMap) {
    setAbilityCategoryMap(g.ability_category_map);
  }

  if (g.phase === "lobby") {
    stopRevealPlayback();
    stopFinishSuspense();
    showScreen("screen-lobby");
    $("#reveal-overlay").classList.add("hidden");
    $("#rent-modal").classList.add("hidden");
    renderLobby(g);
  } else if (g.phase === "draft" || g.phase === "action" || g.phase === "reveal") {
    stopFinishSuspense();
    showScreen("screen-game");
    renderGame(g);

    const eventKey = `${g.turn}:${g.current_event?.id || ""}`;
    if ((g.phase === "draft" || g.phase === "action") && g.current_event && eventKey !== state.lastEventTurnKey) {
      state.lastEventTurnKey = eventKey;
      SFX.plantao();
      // Turn Event ALWAYS requires explicit tap/click to continue!
      const evSub =
        g.current_event.desc +
        (g.current_event.discard_notes?.length
          ? `\n• ${g.current_event.discard_notes.join(" • ")}`
          : "");
      showPhaseSplash({
        kicker: `RODADA ${g.turn} • EVENTO`,
        icon: g.current_event.icon || "event_plantao",
        title: g.current_event.title,
        badges: g.current_event.badges || [],
        sub: evSub,
        accent: g.current_event.accent || "#c9332b",
        requireTap: true,
      });
    }

    if (g.phase === "reveal") {
      renderReveal(g);
    } else {
      stopRevealPlayback();
      $("#reveal-overlay").classList.add("hidden");
    }
  } else if (g.phase === "finished") {
    stopRevealPlayback();
    $("#reveal-overlay").classList.add("hidden");
    $("#rent-modal").classList.add("hidden");
    showScreen("screen-finished");
    renderFinished(g);
  }
  if (state.mode === "tutorial") {
    window.CETutorialMatch?.syncCoach(g);
  }
}

// ---------------- Lobby (7 Broadcasters, Mobile Swipe Carousel / Desktop Grid) ----------------
function renderLobby(g) {
  const isSolo = state.mode === "solo";
  $("#lobby-mode-label").textContent = isSolo ? "MODO" : "MESA";
  $("#lobby-code").textContent = g.room_code;
  $("#lobby-count").textContent = g.players.length;
  $("#btn-copy-link")?.classList.toggle("hidden", isSolo);
  $("#lobby-solo-badge")?.classList.toggle("hidden", !isSolo);
  const me = g.me;

  const grid = $("#broadcaster-grid");
  const dots = $("#broadcaster-dots");
  grid.innerHTML = "";
  dots.innerHTML = "";
  const broadcastersList = Object.values(g.broadcasters);
  broadcastersList.forEach((b) => {
    const vis = broadcasterVisualSummary(b.id);
    const btn = document.createElement("button");
    btn.className = `emissora-card ${me?.broadcaster_id === b.id ? "selected" : ""}`;
    btn.innerHTML = `
      <div class="emissora-top">
        <div class="emissora-id-col">
          ${broadcasterLogoHtml(b, "em-logo em-logo-lg")}
          <div>
            <div class="emissora-name">${b.name}</div>
            <div class="emissora-champ">${b.champion} • <span class="cash-val">${b.starting_cash ?? 5} ${svgIcon("cash", "ic-xs")}</span></div>
          </div>
        </div>
        <img class="em-champ-thumb" src="${assetUrl(b.champion_img)}" alt="${b.champion}" />
      </div>
      <div class="emissora-detail-box">
        <div class="emissora-detail-kicker">${svgIcon("success", "ic-xs")} PASSIVA • ${b.passive_title}</div>
        <div class="emissora-detail-text">${vis.passiveHtml}</div>
      </div>
      <div class="emissora-detail-box trump">
        <div class="emissora-detail-kicker">${svgIcon("trump", "ic-xs")} TRUNFO 1x • ${b.trump_name}</div>
        <div class="emissora-detail-text">${vis.trumpHtml}</div>
      </div>
    `;
    btn.onclick = () => sendWS({ type: "set_broadcaster", broadcaster_id: b.id });
    grid.appendChild(btn);

    const dot = document.createElement("button");
    dot.className = `em-dot ${me?.broadcaster_id === b.id ? "active" : ""}`;
    dot.setAttribute("aria-label", b.name);
    dot.onclick = () => {
      btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      sendWS({ type: "set_broadcaster", broadcaster_id: b.id });
    };
    dots.appendChild(dot);
  });

  const pList = $("#lobby-players");
  pList.innerHTML = "";
  g.players.forEach((p) => {
    const row = document.createElement("div");
    row.className = "player-row";
    row.innerHTML = `
      <div class="player-info">
        ${broadcasterLogoHtml(p.broadcaster, "em-logo")}
        <div>
          <strong style="display:inline-flex;align-items:center;gap:5px">
            ${p.name}
            ${p.is_host ? svgIcon("crown", "ic-sm") : ""}
            ${p.is_bot ? svgIcon("bot", "ic-sm") : ""}
          </strong>
          <div class="muted" style="font-size:0.74rem">${p.broadcaster.name}</div>
        </div>
      </div>
      ${me?.is_host && p.player_id !== me.player_id ? `<button class="btn btn-xs btn-outline" data-rm="${p.player_id}">${svgIcon("close", "ic-xs")}</button>` : ""}
    `;
    const rmBtn = row.querySelector("[data-rm]");
    if (rmBtn) rmBtn.onclick = () => sendWS({ type: "remove_player", target_id: p.player_id });
    pList.appendChild(row);
  });

  $("#btn-add-bot").classList.toggle("hidden", !me?.is_host || g.players.length >= 6);
  $("#btn-start-game").classList.toggle("hidden", !me?.is_host);
  $("#lobby-wait-msg").classList.toggle("hidden", Boolean(me?.is_host));
}

$("#btn-copy-link").addEventListener("click", () => {
  navigator.clipboard?.writeText(inviteUrl(state.roomCode));
  toast(`Convite copiado (Mesa ${state.roomCode})`);
});
$("#btn-add-bot").addEventListener("click", () => sendWS({ type: "add_bot" }));
$("#btn-start-game").addEventListener("click", () => sendWS({ type: "start_game" }));

// ---------------- 3D Tabletop Game Screen ----------------
function renderGame(g) {
  const me = g.me;
  const mePub = g.players.find((p) => p.player_id === me.player_id);
  const bSpec = g.broadcasters[me.broadcaster_id];

  // Round number ONLY (e.g. "1", "2", "3")
  $("#hud-turn").textContent = String(g.turn);
  $("#hud-cash").innerHTML = `${svgIcon("cash", "ic-sm")}<span>${me.cash}</span>`;
  $("#hud-ibope").innerHTML = `${svgIcon("ibope", "ic-sm")}<span>${mePub?.live_ibope ?? 0}</span>`;
  $("#hand-count").textContent = String(me.hand.length);

  // Compact Event Reminder Pill (hidden when turn < first_event_turn!)
  const ev = g.current_event;
  const evPill = $("#hud-event-pill");
  if (ev) {
    evPill.classList.remove("hidden");
    const evMainIcon = ev.icon || "event_plantao";
    const badgesHtml = (ev.badges || [])
      .map((b, idx) => {
        const ic = idx === 0 && b.icon === evMainIcon ? "" : svgIcon(b.icon, "ic-xs");
        return `<span style="display:inline-flex;align-items:center;gap:2px">${ic}${formatEventBadgeText(b.text)}</span>`;
      })
      .join("");
    evPill.innerHTML = `${svgIcon(evMainIcon, "ic-sm")}${badgesHtml}`;
    evPill.style.borderColor = ev.accent || "#c9332b";
    evPill.onclick = () => openEventModal(ev);
  } else {
    evPill.classList.add("hidden");
    evPill.innerHTML = "";
    evPill.onclick = null;
  }

  // 1. FAR TABLE: Rivals' Physical 3D Player Mats
  const rivalsRow = $("#rivals-table-row");
  rivalsRow.innerHTML = "";
  const rivals = g.players.filter((p) => p.player_id !== me.player_id);
  const tableTargets = rivals.length ? rivals : g.players;
  tableTargets.forEach((p) => {
    const done = g.phase === "draft" ? p.draft_locked : p.locked_in;
    const btn = document.createElement("button");
    btn.className = `rival-table-mat ${done ? "locked" : ""}`;
    const miniTiles = g.slots
      .map((sl) => {
        const se = p.schedule[sl.id];
        if (se?.kind === "attraction" && se.card) {
          const gen = g.genres?.[se.card.genre];
          const gColor = gen?.color || "#d4a853";
          return `<div class="rival-mat-tile is-attraction" style="--tile-genre-color:${gColor}">${
            se.card.img
              ? `<img src="${assetUrl(`cards/${encodeURIComponent(se.card.img)}`)}" alt="${se.card.name}" />`
              : svgIcon("users", "ic-xs")
          }</div>`;
        }
        if (se?.kind === "indie") {
          return `<div class="rival-mat-tile" style="color:#fbbf24">${svgIcon("lock", "ic-xs")}</div>`;
        }
        return `<div class="rival-mat-tile" style="color:#6ee7b7;opacity:0.6">${svgIcon("commercials", "ic-xs")}</div>`;
      })
      .join("");
    btn.innerHTML = `
      <div class="rival-mat-top">
        <div class="rival-mat-id">
          ${p.has_priority ? `<span style="color:var(--brass)">${svgIcon("remote", "ic-xs")}</span>` : ""}
          ${broadcasterLogoHtml(p.broadcaster, "em-logo")}
          <span class="rival-mat-name">${p.name}</span>
        </div>
        <div class="rival-mat-stats">
          <span style="color:#fda4af">${svgIcon("ibope", "ic-xs")}${p.live_ibope}</span>
          <span style="color:${done ? "#6ee7b7" : "#a69c8e"}">${svgIcon(done ? "check" : "clock", "ic-xs")}</span>
        </div>
      </div>
      <div class="rival-mat-slots">${miniTiles}</div>
    `;
    btn.onclick = () => openSingleRivalSpotlight(p, g);
    rivalsRow.appendChild(btn);
  });

  // 2. CENTER TABLE: 5 Demand Decks (Bar Gauges + Demand Category — directly clickable to draft!)
  const isDraftPhase = g.phase === "draft" && !me.draft_locked;
  $("#zone-market").classList.toggle("draft-active", isDraftPhase);
  $("#market-hint").textContent = isDraftPhase
    ? "TOQUE NUM BARALHO PARA CONTRATAR GRÁTIS"
    : "TOQUE NO BARALHO PARA VER DEMANDA";

  const dGrid = $("#demand-stacks");
  dGrid.innerHTML = "";
  const discardedGenres = me.discarded_genres_until_draft || [];
  Object.values(g.stacks).forEach((st) => {
    const gen = st.meta;
    const tierInfo = getDemandTierInfo(st);
    const willBeIntern = st.cards_left === 0 || discardedGenres.includes(st.genre);
    const discardedHere = discardedGenres.includes(st.genre);
    const btn = document.createElement("button");
    btn.className = `deck-stack-3d ${st.cards_left <= 3 ? "stack-low" : ""} ${discardedHere ? "stack-discarded" : ""}`;
    btn.dataset.genre = st.genre;
    btn.style.setProperty("--deck-color", gen.color);
    btn.title = discardedHere
      ? `${gen.name} — Demanda ${tierInfo.label} (Você devolveu carta aqui: contratar gera Estagiário sem reduzir demanda)`
      : state.devMode
      ? `${gen.name} — Demanda ${tierInfo.label} (${st.cards_left}/${st.max_cards || 12} • ×${tierInfo.tier} • Reserva: ${st.reserve_left ?? 0})`
      : `${gen.name} — Demanda ${tierInfo.label}`;
    const devMetaHtml = state.devMode
      ? `<span class="deck-dev-meta">${st.cards_left}/${st.max_cards || 12} · ×${tierInfo.tier} · R:${st.reserve_left ?? 0}</span>`
      : "";
    btn.innerHTML = `
      <span style="color:${gen.color}">${svgIcon(gen.icon, "ic")}</span>
      <span class="deck-genre-label">${gen.short}</span>
      ${demandBarsHtml(st.cards_left, st.max_cards || 12, gen.color, state.devMode)}
      <span class="deck-mult-row" style="color:${tierInfo.color}">${tierInfo.label}${willBeIntern ? " • Est." : ""}</span>
      ${devMetaHtml}
    `;
    btn.onclick = () => {
      if (isDraftPhase) {
        submitDraft(st.genre);
      } else {
        openDeckSpotlight(st, g);
      }
    };
    dGrid.appendChild(btn);
  });

  // 3. NEAR TABLE: YOUR 5-Slot Broadcaster Board (Commercial / Indie Contract / Attraction!)
  $("#my-board-crest").innerHTML = `
    ${broadcasterLogoHtml(bSpec, "em-logo")}
    <strong style="font-family:var(--font-display);font-size:1rem;letter-spacing:0.5px">${me.name}</strong>
    ${mePub?.has_priority ? `<span style="color:var(--brass)" title="Você tem o Controle Remoto">${svgIcon("remote", "ic-sm")}</span>` : ""}
  `;
  const powersEl = $("#my-broadcaster-powers");
  if (powersEl && bSpec) {
    const bVis = broadcasterVisualSummary(me.broadcaster_id, bSpec);
    powersEl.innerHTML = `
      <div class="bp-item bp-item-passive" style="--b-color:${bSpec.color || "#d4a853"}">
        <span class="bp-tag">${svgIcon("success", "ic-xs")}<span>${bSpec.passive_title}</span></span>
        <span class="bp-desc">${bVis.passiveHtml}</span>
      </div>
      <div class="bp-item bp-item-trump ${me.trump_used ? "is-used" : ""}">
        <span class="bp-tag">${svgIcon("trump", "ic-xs")}<span>${bSpec.trump_name}${me.trump_used ? " (USADO)" : ""}</span></span>
        <span class="bp-desc">${bVis.trumpHtml}</span>
      </div>
    `;
    powersEl.onclick = () => $("#btn-info-broadcaster")?.click();
  }
  const sched = $("#my-schedule");
  sched.innerHTML = "";
  g.slots.forEach((sl) => {
    const se = mePub?.schedule?.[sl.id] || { kind: "commercial" };
    const tc = SLOT_TIMECODES[sl.id] || "";
    const pop = getSlotPopularityInfo(sl);
    const div = document.createElement("div");
    const clsExtra =
      se.kind === "attraction"
        ? "filled is-attraction"
        : se.kind === "indie"
        ? "filled is-indie"
        : "is-commercial";
    div.className = `slot-card ${clsExtra}`;
    if (se.kind === "attraction" && se.card) {
      const gen = g.genres?.[se.card.genre];
      if (gen?.color) div.style.setProperty("--slot-genre-color", gen.color);
    }
    div.dataset.slotId = sl.id;
    div.title = state.devMode
      ? `${sl.name} (${tc}) — C.E. máx. ${sl.max_age_label} • ${pop.phrase} (Teto ${pop.effCap})`
      : `${sl.name} (${tc}) — C.E. máx. ${sl.max_age_label} • ${pop.phrase}`;

    let bodyHtml = "";
    if (se.kind === "attraction" && se.card) {
      const card = se.card;
      const streak = card.ability_type === "evergreen" && se.turns_on_air > 1 ? ` • ${se.turns_on_air}x` : "";
      const abHtml = slotAbilityBannerHtml(card);
      bodyHtml = `
        ${cardImgHtml(card, "slot-thumb")}
        <div class="slot-show-name">${card.name}</div>
        <div class="slot-show-stat">${svgIcon("ibope", "ic-xs")}${card.base_success}${streak}</div>
        ${abHtml}
      `;
      div.onclick = () => openCardReadonlyModal(card, sl, se.turns_on_air);
    } else if (se.kind === "indie" && se.indie) {
      const ind = se.indie;
      bodyHtml = `
        <div class="slot-empty-icon" style="color:${ind.accent || "#fbbf24"}">${svgIcon(ind.icon || "commercials", "ic-lg")}</div>
        <div class="slot-show-name">${ind.name}</div>
        ${
          se.contract_left > 0
            ? `<div class="slot-contract-badge">${svgIcon("lock", "ic-xs")}${se.contract_left} rd</div>`
            : `<div class="slot-comm-tag">+${ind.per_turn_cash}${svgIcon("cash", "ic-xs")}</div>`
        }
      `;
      div.onclick = () => openIndieInfoModal(ind, se.contract_left, sl);
    } else {
      bodyHtml = `
        <div class="slot-empty-time">${tc}</div>
        <div class="slot-empty-icon" style="color:#6ee7b7">${svgIcon("commercials", "ic")}</div>
        <div class="slot-comm-tag">+1${svgIcon("cash", "ic-xs")}</div>
      `;
      div.onclick = () => openSlotInfoModal(sl);
    }

    div.innerHTML = `
      <div class="slot-head">
        <span style="display:inline-flex;align-items:center;gap:2px">${svgIcon(sl.icon, "ic-xs")}</span>
        ${slotPopularityIndicatorHtml(sl)}
        ${ceBadgeHtml(sl.max_age_label, "ce-inline")}
      </div>
      ${bodyHtml}
    `;

    // HTML5 Drop Target for Hand Cards
    div.addEventListener("dragover", (ev) => {
      if (!state.draggingCard) return;
      ev.preventDefault();
      div.classList.add("slot-drop-over");
    });
    div.addEventListener("dragleave", () => div.classList.remove("slot-drop-over"));
    div.addEventListener("drop", (ev) => {
      ev.preventDefault();
      div.classList.remove("slot-drop-over");
      const dragged = state.draggingCard;
      clearSlotDropHighlights();
      if (dragged) attemptDropCardOnSlot(dragged, sl.id);
    });

    sched.appendChild(div);
  });

  // 4. FOREGROUND: Hand ALWAYS Visible (with subtle free-draft reminder during Phase 1!)
  const locked =
    (g.phase === "draft" && me.draft_locked) || (g.phase === "action" && me.locked_in);
  const showHandArea = (g.phase === "draft" || g.phase === "action") && !locked;
  $("#choosing-area").classList.toggle("hidden", !showHandArea);
  $("#draft-reminder-bar").classList.toggle("hidden", !isDraftPhase);

  $("#locked-banner").classList.toggle("hidden", !locked);
  if (locked) {
    $("#locked-title").textContent =
      g.phase === "draft" ? "CONTRATAÇÃO CONFIRMADA" : "PROGRAMAÇÃO TRAVADA NA MESA";
    const waiting = g.players
      .filter((p) => (g.phase === "draft" ? !p.draft_locked : !p.locked_in))
      .map((p) => p.name);
    $("#locked-sub").textContent = waiting.length
      ? `Esperando: ${waiting.join(", ")}`
      : "Resolvendo a rodada...";
  }

  if (showHandArea) {
    const isActionPhase = g.phase === "action" && !me.locked_in;
    const bVis = broadcasterVisualSummary(me.broadcaster_id);
    const trumpBtn = $("#btn-trump-toggle");
    trumpBtn.disabled = !isActionPhase || me.trump_used || me.locked_in;
    trumpBtn.classList.toggle("active", isActionPhase && state.useTrump && !me.trump_used);
    trumpBtn.innerHTML = me.trump_used ? `${svgIcon("trump", "ic-sm")}<span>USADO</span>` : bVis.trumpChip;

    const rentBtn = $("#btn-rent-slot");
    const canRent = isActionPhase && (me.free_rent_slots || []).length > 0 && (me.indie_offers || []).length > 0;
    rentBtn.disabled = !canRent;
    rentBtn.innerHTML = `${svgIcon("commercials", "ic-sm")}<span>Alugar</span>`;

    const keepBtn = $("#btn-keep-schedule");
    const noFat = me.broadcaster_id === "cultura" || Boolean(ev?.no_fatigue);
    keepBtn.disabled = !isActionPhase;
    keepBtn.title = noFat
      ? "Manter grade atual sem fadiga"
      : "Manter grade atual (-2 audiência por atração nesta rodada)";
    keepBtn.innerHTML = `${svgIcon("clock", "ic-sm")}<span>Manter</span>`;

    const needsGenre1 = ["globo", "mtv", "cultura"].includes(me.broadcaster_id);
    const needsGenre2 = me.broadcaster_id === "cultura";
    $("#trump-active-bar").classList.toggle("hidden", !isActionPhase || !state.useTrump || me.trump_used);
    $("#trump-bar-text").innerHTML = `${svgIcon("trump", "ic-sm")} <strong>${bSpec.trump_name}</strong>`;

    const tSel = $("#trump-genre-select");
    const tSel2 = $("#trump-genre-select-2");
    tSel.classList.toggle("hidden", !needsGenre1);
    tSel2.classList.toggle("hidden", !needsGenre2);
    if (needsGenre1 && !tSel.options.length) {
      Object.values(g.genres).forEach((gn) => {
        const opt = document.createElement("option");
        opt.value = gn.id;
        opt.textContent = gn.name;
        tSel.appendChild(opt);
      });
    }
    if (needsGenre2 && !tSel2.options.length) {
      Object.values(g.genres).forEach((gn, idx) => {
        const opt = document.createElement("option");
        opt.value = gn.id;
        opt.textContent = gn.name;
        if (idx === 1) opt.selected = true;
        tSel2.appendChild(opt);
      });
    }

    // Hand Cards (Always Visible, Unlimited Hand Size, Swipeable Fullscreen Modal!)
    const handEl = $("#hand-carousel");
    handEl.innerHTML = "";
    me.hand.forEach((card, cardIdx) => {
      const trumpCash = isActionPhase && state.useTrump ? (me.broadcaster_id === "sbt" ? 6 : me.broadcaster_id === "record" ? 2 : 0) : 0;
      const projCash = me.cash + trumpCash;
      const canAfford = projCash >= card.effective_cost;
      const gen = g.genres[card.genre];
      const el = document.createElement("div");
      el.className = `tv-card ${canAfford ? "" : "unaffordable"}`;
      el.dataset.cardId = String(card.id);
      el.draggable = true;
      el.style.setProperty("--card-genre-color", gen.color);
      el.innerHTML = `
        <div class="tv-card-img-wrap">
          ${cardImgHtml(card)}
          <span class="card-cost-tag"><span>${card.effective_cost}</span>${svgIcon("cash", "ic-sm")}</span>
          <span class="card-ibope-tag"><span>${card.base_success}</span>${svgIcon("ibope", "ic-sm")}</span>
          <span class="card-genre-corner" title="${gen.name}">${svgIcon(gen.icon, "ic-xs")}</span>
          ${ceBadgeHtml(card.age, "card-ce-corner")}
        </div>
        <div class="tv-card-body">
          <div class="tv-card-name">${card.name}</div>
          ${cardAbilityBadgesHtml(card)}
        </div>
      `;

      // Desktop HTML5 Drag-and-Drop to Schedule Slot
      el.addEventListener("dragstart", (ev) => {
        state.draggingCard = card;
        el.classList.add("is-dragging");
        ev.dataTransfer?.setData("text/plain", String(card.id));
        if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
        highlightSlotDropTargets(card);
      });
      el.addEventListener("dragend", () => {
        el.classList.remove("is-dragging");
        clearSlotDropHighlights();
        state.draggingCard = null;
      });

      // Mobile / Touch Drag-Upwards to Schedule Slot (preserves horizontal hand swipe & tap!)
      let tStartX = 0;
      let tStartY = 0;
      let tDragging = false;
      let tGhost = null;
      let tHoverSlot = null;
      let tSuppressClick = false;

      el.addEventListener(
        "touchstart",
        (ev) => {
          if (ev.touches.length !== 1) return;
          tStartX = ev.touches[0].clientX;
          tStartY = ev.touches[0].clientY;
          tDragging = false;
          tHoverSlot = null;
        },
        { passive: true }
      );
      el.addEventListener(
        "touchmove",
        (ev) => {
          if (ev.touches.length !== 1) return;
          const touch = ev.touches[0];
          const dx = touch.clientX - tStartX;
          const dy = touch.clientY - tStartY;
          if (!tDragging) {
            if (dy < -24 && Math.abs(dy) > Math.abs(dx) * 1.15) {
              tDragging = true;
              tSuppressClick = true;
              state.draggingCard = card;
              el.classList.add("is-dragging");
              highlightSlotDropTargets(card);
              tGhost = document.createElement("div");
              tGhost.className = "drag-ghost-card";
              tGhost.style.setProperty("--card-genre-color", gen.color);
              tGhost.innerHTML = `${cardImgHtml(card)}<div class="drag-ghost-name">${card.name}</div>`;
              document.body.appendChild(tGhost);
            } else {
              return;
            }
          }
          ev.preventDefault();
          if (tGhost) {
            tGhost.style.left = `${touch.clientX}px`;
            tGhost.style.top = `${touch.clientY}px`;
          }
          const under = document.elementFromPoint(touch.clientX, touch.clientY)?.closest(".slot-card");
          if (tHoverSlot && tHoverSlot !== under) tHoverSlot.classList.remove("slot-drop-over");
          tHoverSlot = under || null;
          if (tHoverSlot) tHoverSlot.classList.add("slot-drop-over");
        },
        { passive: false }
      );
      el.addEventListener("touchend", () => {
        if (!tDragging) return;
        const droppedSlotId = tHoverSlot?.dataset?.slotId || null;
        if (tGhost) tGhost.remove();
        tGhost = null;
        el.classList.remove("is-dragging");
        clearSlotDropHighlights();
        state.draggingCard = null;
        tDragging = false;
        tHoverSlot = null;
        if (droppedSlotId) attemptDropCardOnSlot(card, droppedSlotId);
        setTimeout(() => {
          tSuppressClick = false;
        }, 120);
      });

      el.onclick = () => {
        if (tSuppressClick) return;
        openCardPlayModal(card, isActionPhase && canAfford, cardIdx);
      };
      handEl.appendChild(el);
    });
  }
}

function highlightSlotDropTargets(card) {
  const g = state.game;
  if (!g || !g.me) return;
  const isActionPhase = g.phase === "action" && !g.me.locked_in;
  const trumpCash =
    isActionPhase && state.useTrump
      ? g.me.broadcaster_id === "sbt"
        ? 6
        : g.me.broadcaster_id === "record"
        ? 2
        : 0
      : 0;
  const canAfford = g.me.cash + trumpCash >= card.effective_cost;
  const validSlots = (state.useTrump ? card.valid_slots_with_trump : card.valid_slots) || [];
  document.querySelectorAll("#my-schedule .slot-card").forEach((slotEl) => {
    const sid = slotEl.dataset.slotId;
    const ok = isActionPhase && canAfford && validSlots.includes(sid);
    slotEl.classList.toggle("slot-drop-valid", ok);
    slotEl.classList.toggle("slot-drop-invalid", !ok);
  });
}

function clearSlotDropHighlights() {
  document.querySelectorAll("#my-schedule .slot-card").forEach((slotEl) => {
    slotEl.classList.remove("slot-drop-valid", "slot-drop-invalid", "slot-drop-over");
  });
}

function attemptDropCardOnSlot(card, slotId) {
  const g = state.game;
  if (!g || !g.me) return;
  if (g.phase !== "action" || g.me.locked_in) {
    toast("Contrate 1 carta num baralho primeiro!");
    return;
  }
  const trumpCash =
    state.useTrump
      ? g.me.broadcaster_id === "sbt"
        ? 6
        : g.me.broadcaster_id === "record"
        ? 2
        : 0
      : 0;
  if (g.me.cash + trumpCash < card.effective_cost) {
    toast(`Caixa insuficiente para ${card.name}!`);
    return;
  }
  const validSlots = (state.useTrump ? card.valid_slots_with_trump : card.valid_slots) || [];
  if (!validSlots.includes(slotId)) {
    toast("Horário incompatível com a C.E. ou bloqueado por contrato!");
    return;
  }
  submitMainAction({ action: "play", card_id: card.id, slot_id: slotId });
  const slName = g.slots.find((s) => s.id === slotId)?.name || slotId;
  toast(`${card.name} escalado em ${slName}!`);
}

function submitDraft(genre) {
  SFX.lock();
  sendWS({ type: "submit_draft", payload: { genre } });
}

function submitMainAction(payload) {
  SFX.lock();
  if (state.useTrump && !state.game.me.trump_used) {
    payload.use_trump = true;
    const tSel = $("#trump-genre-select");
    const tSel2 = $("#trump-genre-select-2");
    if (!tSel.classList.contains("hidden")) payload.trump_genre = tSel.value;
    if (!tSel2.classList.contains("hidden")) payload.trump_genre_2 = tSel2.value;
  }
  sendWS({ type: "submit_action", payload });
}

$("#btn-trump-toggle").addEventListener("click", () => {
  state.useTrump = !state.useTrump;
  render();
});

$("#btn-rent-slot").addEventListener("click", () => openRentModal(state.game));
$("#btn-keep-schedule").addEventListener("click", () => submitMainAction({ action: "keep" }));

// ---------------- Rent Time Slot Modal (Produção Independente) ----------------
function openRentModal(g) {
  const me = g.me;
  const mePub = g.players.find((p) => p.player_id === me.player_id);
  const offers = me.indie_offers || [];
  state.rentSelectedIndie = offers[0]?.id || null;
  state.rentSelectedSlot = null;

  function renderRentBody() {
    const offersGrid = $("#rent-offers-grid");
    offersGrid.innerHTML = "";
    offers.forEach((ind) => {
      const selected = state.rentSelectedIndie === ind.id;
      const btn = document.createElement("button");
      btn.className = `rent-offer-card ${selected ? "selected" : ""}`;
      const redetvExtra = me.broadcaster_id === "redetv" ? 2 : 0;
      const upBase = ind.upfront_cash + redetvExtra;
      btn.innerHTML = `
        <div class="rent-offer-top">
          <span style="color:${ind.accent || "var(--brass)"};display:inline-flex;align-items:center;gap:6px">
            ${svgIcon(ind.icon || "commercials", "ic")}
            <span class="rent-offer-name">${ind.name}</span>
          </span>
          <span class="slot-contract-badge">${svgIcon("lock", "ic-xs")}${ind.effective_contract} rd</span>
        </div>
        <div class="rent-offer-tagline">"${ind.tagline}"</div>
        <div class="rent-offer-desc">${formatRichGameText(ind.desc)}</div>
        <div style="display:flex;gap:8px;margin-top:4px;font-family:var(--font-mono);font-size:0.72rem;color:#6ee7b7">
          <span>Assinatura: +${upBase} ${sym("cash", "sym-cash")} (+horário)</span>
          <span>Turno: +${ind.per_turn_cash} ${sym("cash", "sym-cash")}</span>
        </div>
      `;
      btn.onclick = () => {
        state.rentSelectedIndie = ind.id;
        renderRentBody();
      };
      offersGrid.appendChild(btn);
    });

    const picker = $("#rent-slot-picker");
    picker.innerHTML = "";
    const activeIndie = offers.find((o) => o.id === state.rentSelectedIndie);
    const redetvExtra = me.broadcaster_id === "redetv" ? 2 : 0;
    const evExtra = g.current_event?.extra_indie_cash || 0;

    g.slots.forEach((sl) => {
      const se = mePub?.schedule?.[sl.id];
      const locked = se && se.contract_left > 0;
      const totalUpfront = activeIndie
        ? activeIndie.upfront_cash + (sl.rent_bonus || 0) + redetvExtra + evExtra
        : 0;
      const btn = document.createElement("button");
      btn.className = `slot-pick-btn ${state.rentSelectedSlot === sl.id ? "selected" : ""}`;
      btn.disabled = locked;
      btn.title = `${sl.name} (${SLOT_TIMECODES[sl.id]})`;
      btn.innerHTML = `
        <span class="mono-label" style="font-size:0.58rem">${SLOT_TIMECODES[sl.id]}</span>
        <span>${svgIcon(sl.icon, "ic-lg")}</span>
        <span style="display:inline-flex;align-items:center;gap:2px;font-size:0.64rem;color:${locked ? "#fbbf24" : "#6ee7b7"}">
          ${locked ? `${svgIcon("lock", "ic-xs")}${se.contract_left}rd` : `+${totalUpfront}${svgIcon("cash", "ic-xs")}`}
        </span>
      `;
      btn.onclick = () => {
        state.rentSelectedSlot = sl.id;
        renderRentBody();
      };
      picker.appendChild(btn);
    });

    const confirmBtn = $("#btn-confirm-rent");
    if (activeIndie && state.rentSelectedSlot) {
      const sl = g.slots.find((s) => s.id === state.rentSelectedSlot);
      const totalUpfront = activeIndie.upfront_cash + (sl?.rent_bonus || 0) + redetvExtra + evExtra;
      confirmBtn.disabled = false;
      confirmBtn.innerHTML = `${svgIcon("contract", "ic")} <span>ASSINAR EM ${sl.name.toUpperCase()}</span> <span style="margin-left:4px">(${cashValHtml(`+${totalUpfront}`)})</span>`;
    } else {
      confirmBtn.disabled = true;
      confirmBtn.textContent = "SELECIONE PROPOSTA E HORÁRIO";
    }
  }

  renderRentBody();
  $("#rent-modal").classList.remove("hidden");
}

$("#btn-close-rent-modal").addEventListener("click", () => $("#rent-modal").classList.add("hidden"));
$("#btn-confirm-rent").addEventListener("click", () => {
  if (!state.rentSelectedIndie || !state.rentSelectedSlot) return;
  submitMainAction({
    action: "rent",
    indie_id: state.rentSelectedIndie,
    slot_id: state.rentSelectedSlot,
  });
  $("#rent-modal").classList.add("hidden");
});

function openIndieInfoModal(ind, contractLeft, sl) {
  $("#info-modal-body").innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
      <div class="tut-hero-icon" style="color:${ind.accent || "var(--brass)"};border-color:${ind.accent || "var(--brass)"}">${svgIcon(ind.icon || "commercials", "ic-xl")}</div>
      <div>
        <div class="section-kicker" style="margin:0 0 2px">PRODUÇÃO INDEPENDENTE • ${sl.name.toUpperCase()}</div>
        <h2 style="font-family:var(--font-display);margin:0;font-size:1.5rem">${ind.name}</h2>
        <div class="muted" style="font-style:italic;font-size:0.8rem">"${ind.tagline}"</div>
      </div>
    </div>
    <div class="mech-box">
      <div class="mech-box-label">${svgIcon("lock", "ic-xs")} Contrato na Grade</div>
      <div class="mech-line"><span>${formatRichGameText(ind.desc)}</span></div>
      <div class="mech-line">${svgIcon(contractLeft > 0 ? "lock" : "unlock", "ic-sm")}<span>${
        contractLeft > 0
          ? `Contrato ativo: restam <strong>${contractLeft}</strong> rodada(s) antes de poder substituir.`
          : "Contrato encerrado! Você já pode substituir este horário por outra atração."
      }</span></div>
    </div>
  `;
  $("#info-modal").classList.remove("hidden");
}

function openSlotInfoModal(sl) {
  const tc = SLOT_TIMECODES[sl.id] || "";
  const pop = getSlotPopularityInfo(sl);
  const devBlock = state.devMode
    ? `<div class="dev-xray-box">
         <div class="dev-xray-title"><span>RAIO-X DA FAIXA</span><span>TETO ${pop.effCap} (BASE ${pop.baseCap})</span></div>
         <div class="dev-formula-row">Bônus ao alugar horário: +${sl.rent_bonus ?? 0} caixa • C.E. máxima: ${sl.max_age_label}</div>
       </div>`
    : "";
  $("#info-modal-body").innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
      <div class="tut-hero-icon" style="color:${pop.color};border-color:${pop.color}">${svgIcon(sl.icon, "ic-xl")}</div>
      <div style="flex:1">
        <div class="section-kicker" style="margin:0 0 2px">FAIXA HORÁRIA • ${tc}</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <h2 style="font-family:var(--font-display);margin:0;font-size:1.55rem">${sl.name.toUpperCase()}</h2>
          ${ceBadgeHtml(sl.max_age_label, "ce-lg")}
        </div>
      </div>
    </div>
    <div class="mech-box">
      <div class="mech-box-label">${svgIcon("ibope", "ic-xs")} Popularidade da Faixa</div>
      <div class="mech-line">${svgIcon("ibope", "ic-sm")}<span><strong style="color:${pop.color}">${pop.phrase}.</strong></span></div>
      <div class="mech-line">${svgIcon("commercials", "ic-sm")}<span>Atualmente exibindo <strong>Intervalo Comercial</strong>: gera ${cashValHtml("+1")} por rodada e audiência mínima.</span></div>
      <div class="mech-line">${svgIcon("tv", "ic-sm")}<span>Aceita atrações até a classificação ${ceBadgeHtml(sl.max_age_label, "ce-inline")}.</span></div>
    </div>
    ${devBlock}
  `;
  $("#info-modal").classList.remove("hidden");
}

// ---------------- Component Spotlights ----------------
function openDeckSpotlight(st, g) {
  const gen = st.meta;
  const tierInfo = getDemandTierInfo(st);
  const tiersHtml = DEMAND_TIERS.map((t) => {
    const sub = state.devMode ? `<span>${t.range} · ×${t.tier}</span>` : "";
    return `<div class="mult-tier-pill ${t.tier === tierInfo.tier ? "active" : ""}">${sub}<strong style="color:${t.color}">${t.label}</strong></div>`;
  }).join("");

  const devLines = state.devMode
    ? `<div class="dev-xray-box">
         <div class="dev-xray-title"><span>RAIO-X DO BARALHO</span><span>×${tierInfo.tier} MULTIPLICADOR</span></div>
         <div class="dev-formula-row"><strong>${st.cards_left}</strong> / ${st.max_cards || 12} cartas no baralho • Reserva fora da mesa: <strong>${st.reserve_left ?? 0}</strong></div>
       </div>`
    : "";

  $("#info-modal-body").innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
      <div class="tut-hero-icon" style="color:${gen.color};border-color:${gen.color}">${svgIcon(gen.icon, "ic-xl")}</div>
      <div style="flex:1">
        <div class="section-kicker" style="margin:0 0 2px">BARALHO DE DEMANDA & CONTRATAÇÃO</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
          <h2 style="font-family:var(--font-display);margin:0;font-size:1.6rem">${gen.name.toUpperCase()}</h2>
          <span class="token-pill token-ibope" style="font-size:0.82rem;color:${tierInfo.color}">${svgIcon("ibope", "ic-sm")}${tierInfo.label.toUpperCase()}</span>
        </div>
        ${demandBarsHtml(st.cards_left, st.max_cards || 12, gen.color, state.devMode)}
      </div>
    </div>
    <div class="mech-box">
      <div class="mech-box-label">${svgIcon("ibope", "ic-xs")} Nível de Demanda da Audiência</div>
      <div class="mult-tier-strip">${tiersHtml}</div>
      <div class="mech-line" style="margin-top:8px">${svgIcon("ibope", "ic-sm")}<span>A demanda atual por <strong>${gen.name}</strong> está <strong style="color:${tierInfo.color}">${tierInfo.label}</strong>, influenciando diretamente o IBOPE das atrações deste gênero.</span></div>
      <div class="mech-line">${svgIcon("users", "ic-sm")}<span>Se o baralho secar, quem contratar daqui recebe um <strong>Estagiário / Influencer</strong> sem afetar a demanda.</span></div>
    </div>
    ${devLines}
  `;
  $("#info-modal").classList.remove("hidden");
}

function renderMiniSlotTile(sl, se) {
  if (se?.kind === "attraction" && se.card) {
    const gen = state.game?.genres?.[se.card.genre];
    const gColor = gen?.color || "#d4a853";
    return `
      <div class="rival-slot-mini is-attraction" style="--slot-genre-color:${gColor}">
        <span class="mono-label" style="font-size:0.56rem">${SLOT_TIMECODES[sl.id]}</span>
        ${
          se.card.img
            ? `<img src="${assetUrl(`cards/${encodeURIComponent(se.card.img)}`)}" alt="${se.card.name}" />`
            : `<div style="height:54px;display:flex;align-items:center;justify-content:center;color:#fff">${svgIcon("users", "ic")}</div>`
        }
        <span>${se.card.name}</span>
        ${slotAbilityBannerHtml(se.card)}
      </div>
    `;
  }
  if (se?.kind === "indie" && se.indie) {
    return `
      <div class="rival-slot-mini">
        <span class="mono-label" style="font-size:0.56rem">${SLOT_TIMECODES[sl.id]}</span>
        <div style="height:54px;display:flex;align-items:center;justify-content:center;color:#fbbf24">${svgIcon(se.indie.icon || "commercials", "ic")}</div>
        <span>${se.indie.name}</span>
      </div>
    `;
  }
  return `
    <div class="rival-slot-mini">
      <span class="mono-label" style="font-size:0.56rem">${SLOT_TIMECODES[sl.id]}</span>
      <div style="height:54px;display:flex;align-items:center;justify-content:center;color:#6ee7b7;opacity:0.65">${svgIcon("commercials", "ic-sm")}</div>
      <span>Comercial</span>
    </div>
  `;
}

function openSingleRivalSpotlight(p, g) {
  const slotsHtml = g.slots.map((sl) => renderMiniSlotTile(sl, p.schedule[sl.id])).join("");
  $("#info-modal-body").innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
      ${broadcasterLogoHtml(p.broadcaster, "em-logo em-logo-lg")}
      <img class="em-champ-thumb" src="${assetUrl(p.broadcaster.champion_img)}" alt="${p.broadcaster.champion}" />
      <div style="flex:1">
        <div class="section-kicker" style="margin:0 0 2px">${p.broadcaster.name} • ${p.broadcaster.champion}</div>
        <h2 style="font-family:var(--font-display);margin:0;font-size:1.5rem">${p.name}</h2>
      </div>
      <div class="token-pill token-ibope">${svgIcon("ibope", "ic-sm")}${p.live_ibope}</div>
    </div>
    <div style="display:flex;gap:8px;margin-bottom:12px">
      <span class="token-pill token-cash">${svgIcon("cash", "ic-sm")}${p.cash}</span>
      <span class="mono-pill">Mão: ${p.hand_count}</span>
      <span class="mono-pill">Trunfo: ${p.trump_used ? "Usado" : "Disponível"}</span>
    </div>
    <div class="section-kicker">GRADE NO TABULEIRO</div>
    <div class="rival-slots-row">${slotsHtml}</div>
  `;
  $("#info-modal").classList.remove("hidden");
}

function openRivalsModal(g) {
  const html = g.players
    .map((p) => {
      const slotsHtml = g.slots.map((sl) => renderMiniSlotTile(sl, p.schedule[sl.id])).join("");
      return `
        <div class="rival-block">
          <div class="rival-block-head">
            <div style="display:flex;align-items:center;gap:8px">
              ${broadcasterLogoHtml(p.broadcaster, "em-logo")}
              <strong>${p.name}</strong>
              ${p.has_priority ? `<span style="color:var(--brass)">${svgIcon("remote", "ic-xs")}</span>` : ""}
            </div>
            <span class="token-pill token-ibope">${svgIcon("ibope", "ic-xs")}${p.live_ibope}</span>
          </div>
          <div class="rival-slots-row">${slotsHtml}</div>
        </div>
      `;
    })
    .join("");
  $("#info-modal-body").innerHTML = `<div class="section-kicker">VISÃO GERAL DA MESA</div>${html}`;
  $("#info-modal").classList.remove("hidden");
}

// ---------------- Fullscreen Card Inspection + Hand Swipe + Slot Icons ----------------
function openCardPlayModal(card, canAfford, handIdx = -1) {
  state.selectedCard = card;
  state.selectedSlot = null;
  state.handModalIndex = handIdx;
  const g = state.game;
  const me = g.me;
  const mePub = g.players.find((p) => p.player_id === me.player_id);
  const gen = g.genres[card.genre];
  const validSlots = (state.useTrump ? card.valid_slots_with_trump : card.valid_slots) || [];

  const swipeNav = $("#card-swipe-nav");
  if (handIdx >= 0 && me.hand.length > 1) {
    swipeNav.classList.remove("hidden");
    $("#card-swipe-counter").textContent = `${handIdx + 1} / ${me.hand.length}`;
  } else {
    swipeNav.classList.add("hidden");
  }

  $("#card-modal-sheet").style.setProperty("--card-genre-color", gen.color);

  const mechLines = cardMechanicLines(card)
    .map((m) => `<div class="mech-line"><span style="color:#93c5fd">${svgIcon(m.icon, "ic-sm")}</span><span>${m.html}</span></div>`)
    .join("");
  const fluffText = cardFluffText(card);

  const abCat = getAbilityCategory(card.ability_type);
  const mechBoxStyle = abCat ? `style="border-color:${abCat.color};border-left-color:${abCat.color}"` : "";
  const catBadgeHtml = abilityCategoryBadgeHtml(card.ability_type);

  $("#card-modal-body").innerHTML = `
    <div class="fs-card-hero">
      ${cardImgHtml(card)}
      <span class="card-cost-tag"><span>${card.effective_cost ?? card.cost}</span>${svgIcon("cash", "ic-sm")}</span>
      <span class="card-ibope-tag"><span>${card.base_success}</span>${svgIcon("ibope", "ic-sm")}</span>
      <span class="card-genre-corner" title="${gen.name}">${svgIcon(gen.icon, "ic-xs")}</span>
      ${ceBadgeHtml(card.age, "card-ce-corner ce-lg")}
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      <div>
        <h2 style="font-family:var(--font-display);margin:0;font-size:1.55rem;letter-spacing:0.3px">${card.name}</h2>
        <div class="muted">${card.label}${card.year ? ` • ${card.year}` : ""}</div>
      </div>
      <span class="mono-pill" style="color:${gen.color};border-color:${gen.color};display:inline-flex;align-items:center;gap:5px">${svgIcon(gen.icon, "ic-sm")}${gen.name}</span>
    </div>
    <div class="mech-box" ${mechBoxStyle}>
      ${catBadgeHtml ? `<div style="margin-bottom:8px">${catBadgeHtml}</div>` : ""}
      <div style="margin-bottom:${mechLines ? "8px" : "0"}">${cardAbilityBadgesHtml(card)}</div>
      ${mechLines}
    </div>
    <div class="fluff-box">
      <div class="fluff-box-text">"${fluffText}"</div>
    </div>
  `;

  const isActionPhase = g.phase === "action" && !me.locked_in;
  const canDiscardNow =
    !card.is_intern &&
    ((g.phase === "draft" && !me.draft_locked) || (g.phase === "action" && !me.locked_in));

  $("#slot-picker").classList.remove("hidden");
  $("#card-modal .modal-actions").classList.remove("hidden");

  const discardBtn = $("#btn-discard-card");
  if (discardBtn) {
    discardBtn.classList.toggle("hidden", !canDiscardNow);
    discardBtn.innerHTML = `${svgIcon("swap", "ic-sm")} <span>DEVOLVER AO BARALHO (${gen.short.toUpperCase()})</span>`;
    discardBtn.title = `Devolve ${card.name} embaralhada para o baralho de ${gen.name}. Contratar do mesmo baralho gera Estagiário sem afetar a demanda.`;
  }

  const picker = $("#slot-picker");
  picker.innerHTML = "";
  const confirmBtn = $("#btn-confirm-play");
  confirmBtn.disabled = true;
  if (!isActionPhase) {
    confirmBtn.textContent = "CONTRATE 1 CARTA NUM BARALHO PRIMEIRO";
  } else {
    confirmBtn.innerHTML = canAfford
      ? `SELECIONE UM HORÁRIO`
      : `CAIXA INSUFICIENTE (${cashValHtml(card.effective_cost)})`;
  }

  g.slots.forEach((sl) => {
    const allowed = validSlots.includes(sl.id);
    const se = mePub?.schedule?.[sl.id];
    const hasContract = se && se.contract_left > 0;
    const isAttraction = se && se.kind === "attraction";
    const btn = document.createElement("button");
    btn.className = "slot-pick-btn";
    btn.dataset.slotId = sl.id;
    btn.disabled = !allowed || !canAfford;
    const pop = getSlotPopularityInfo(sl);
    btn.title = state.devMode
      ? `${sl.name} (${SLOT_TIMECODES[sl.id]}) • ${pop.phrase} (Teto ${pop.effCap})`
      : `${sl.name} (${SLOT_TIMECODES[sl.id]}) • ${pop.phrase}`;

    let statusHtml = "";
    if (!allowed) {
      statusHtml = hasContract
        ? `<span style="color:#fbbf24">${svgIcon("lock", "ic-xs")}${se.contract_left}rd</span>`
        : `${svgIcon("lock", "ic-xs")}${ceBadgeHtml(sl.max_age_label, "ce-inline")}`;
    } else if (hasContract && card.ability_type === "break_contract") {
      statusHtml = `<span style="color:var(--brass)">${svgIcon("unlock", "ic-xs")}Quebra</span>`;
    } else if (isAttraction) {
      statusHtml = `${svgIcon("swap", "ic-xs")}`;
    } else {
      statusHtml = `${svgIcon("check", "ic-xs")}`;
    }

    btn.innerHTML = `
      <span class="mono-label" style="font-size:0.58rem">${SLOT_TIMECODES[sl.id]}</span>
      <span>${svgIcon(sl.icon, "ic-lg")}</span>
      <span style="display:inline-flex;align-items:center;gap:2px;font-size:0.62rem;color:var(--muted)">${statusHtml}</span>
    `;
    btn.onclick = () => {
      picker.querySelectorAll(".slot-pick-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      state.selectedSlot = sl.id;
      confirmBtn.disabled = false;
      confirmBtn.innerHTML = `${svgIcon(sl.icon, "ic")} <span>COLOCAR EM ${sl.name.toUpperCase()}</span> <span style="margin-left:4px">(${cashValHtml(card.effective_cost)})</span>`;
    };
    picker.appendChild(btn);
  });

  $("#card-modal").classList.remove("hidden");
  if (state.mode === "tutorial") window.CETutorialMatch?.syncCoach(state.game);
}

function stepHandCardModal(delta) {
  const g = state.game;
  if (!g || state.handModalIndex < 0 || !g.me?.hand?.length) return;
  const n = g.me.hand.length;
  const nextIdx = (state.handModalIndex + delta + n) % n;
  const card = g.me.hand[nextIdx];
    const trumpCash = g.phase === "action" && state.useTrump ? (g.me.broadcaster_id === "sbt" ? 6 : g.me.broadcaster_id === "record" ? 2 : 0) : 0;
    const projCash = g.me.cash + trumpCash;
    openCardPlayModal(card, g.phase === "action" && !g.me.locked_in && projCash >= card.effective_cost, nextIdx);
}

$("#btn-card-prev").addEventListener("click", () => stepHandCardModal(-1));
$("#btn-card-next").addEventListener("click", () => stepHandCardModal(1));

let touchStartX = null;
let touchStartY = null;
$("#card-modal-sheet").addEventListener(
  "touchstart",
  (ev) => {
    if (ev.touches.length === 1) {
      touchStartX = ev.touches[0].clientX;
      touchStartY = ev.touches[0].clientY;
    }
  },
  { passive: true }
);
$("#card-modal-sheet").addEventListener(
  "touchend",
  (ev) => {
    if (touchStartX === null) return;
    const dx = ev.changedTouches[0].clientX - touchStartX;
    const dy = ev.changedTouches[0].clientY - touchStartY;
    touchStartX = null;
    touchStartY = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stepHandCardModal(dx < 0 ? 1 : -1);
    }
  },
  { passive: true }
);
document.addEventListener("keydown", (ev) => {
  if (!$("#card-modal").classList.contains("hidden") && state.handModalIndex >= 0) {
    if (ev.key === "ArrowLeft") stepHandCardModal(-1);
    else if (ev.key === "ArrowRight") stepHandCardModal(1);
    else if (ev.key === "Escape") $("#card-modal").classList.add("hidden");
  }
});

function openCardReadonlyModal(card, slotMeta = null, turnsOnAir = 0) {
  state.selectedCard = card;
  state.selectedSlot = null;
  state.handModalIndex = -1;
  const g = state.game;
  const gen = g.genres[card.genre];

  $("#card-swipe-nav").classList.add("hidden");
  $("#card-modal-sheet").style.setProperty("--card-genre-color", gen.color);

  const mechLines = cardMechanicLines(card)
    .map((m) => `<div class="mech-line"><span style="color:#93c5fd">${svgIcon(m.icon, "ic-sm")}</span><span>${m.html}</span></div>`)
    .join("");
  const fluffText = cardFluffText(card);

  const slotBanner = slotMeta
    ? (() => {
        const pop = getSlotPopularityInfo(slotMeta);
        return `<div class="onair-slot-banner">
         <span class="live-badge">NO AR</span>
         <span style="display:inline-flex;align-items:center;gap:5px">${svgIcon(slotMeta.icon, "ic-sm")} <strong>${slotMeta.name.toUpperCase()}</strong> (${SLOT_TIMECODES[slotMeta.id] || ""})</span>
         <span class="mono-pill" style="margin-left:auto;color:${pop.color}">${state.devMode ? `Teto ${pop.effCap}` : pop.label}${turnsOnAir > 1 ? ` • ${turnsOnAir} rd` : ""}</span>
       </div>`;
      })()
    : "";

  const abCat = getAbilityCategory(card.ability_type);
  const mechBoxStyle = abCat ? `style="border-color:${abCat.color};border-left-color:${abCat.color}"` : "";
  const catBadgeHtml = abilityCategoryBadgeHtml(card.ability_type);

  $("#card-modal-body").innerHTML = `
    ${slotBanner}
    <div class="fs-card-hero">
      ${cardImgHtml(card)}
      <span class="card-cost-tag"><span>${card.effective_cost ?? card.cost}</span>${svgIcon("cash", "ic-sm")}</span>
      <span class="card-ibope-tag"><span>${card.base_success}</span>${svgIcon("ibope", "ic-sm")}</span>
      <span class="card-genre-corner" title="${gen.name}">${svgIcon(gen.icon, "ic-xs")}</span>
      ${ceBadgeHtml(card.age, "card-ce-corner ce-lg")}
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      <div>
        <h2 style="font-family:var(--font-display);margin:0;font-size:1.55rem;letter-spacing:0.3px">${card.name}</h2>
        <div class="muted">${card.label}${card.year ? ` • ${card.year}` : ""}</div>
      </div>
      <span class="mono-pill" style="color:${gen.color};border-color:${gen.color};display:inline-flex;align-items:center;gap:5px">${svgIcon(gen.icon, "ic-sm")}${gen.name}</span>
    </div>
    <div class="mech-box" ${mechBoxStyle}>
      ${catBadgeHtml ? `<div style="margin-bottom:8px">${catBadgeHtml}</div>` : ""}
      <div style="margin-bottom:${mechLines ? "8px" : "0"}">${cardAbilityBadgesHtml(card)}</div>
      ${mechLines}
    </div>
    <div class="fluff-box">
      <div class="fluff-box-text">"${fluffText}"</div>
    </div>
  `;

  $("#slot-picker").classList.add("hidden");
  $("#card-modal .modal-actions").classList.add("hidden");
  $("#btn-discard-card")?.classList.add("hidden");
  $("#card-modal").classList.remove("hidden");
  if (state.mode === "tutorial") window.CETutorialMatch?.syncCoach(state.game);
}

$("#btn-close-card-modal").addEventListener("click", () => {
  $("#card-modal").classList.add("hidden");
  if (state.mode === "tutorial") window.CETutorialMatch?.syncCoach(state.game);
});
$("#btn-confirm-play").addEventListener("click", () => {
  if (!state.selectedCard || !state.selectedSlot) return;
  submitMainAction({ action: "play", card_id: state.selectedCard.id, slot_id: state.selectedSlot });
  $("#card-modal").classList.add("hidden");
});
$("#btn-discard-card").addEventListener("click", () => {
  const card = state.selectedCard;
  if (!card || card.is_intern) return;
  const genName = state.game?.genres?.[card.genre]?.name || card.genre;
  SFX.lock();
  sendWS({ type: "discard_card", payload: { card_id: card.id } });
  $("#card-modal").classList.add("hidden");
  toast(`${card.name} devolvida ao baralho de ${genName}! (Contratar dele gera Estagiário)`);
});

function renderSlotXrayHtml(sl, g) {
  const rows = (sl.players || [])
    .map((sp) => {
      const b = g.broadcasters[sp.broadcaster_id];
      const comps = (sp.components || [])
        .map((c, idx) => {
          const valNum = Number(c.value);
          const isNeg = !Number.isNaN(valNum) && valNum < 0;
          const isPos = idx > 0 && !Number.isNaN(valNum) && valNum > 0;
          const txtVal = idx > 0 && !Number.isNaN(valNum) && valNum > 0 ? `+${valNum}` : String(c.value);
          return `<span class="dev-comp-chip ${isNeg ? "neg" : isPos ? "pos" : ""}">${c.label}: ${txtVal}</span>`;
        })
        .join("");
      const bonusStr = sp.leader_bonus ? ` + ${sp.leader_bonus} líd.` : "";
      const shareStr = sp.share_pct != null ? `${sp.share_pct}%` : "";
      return `
        <div class="dev-formula-row">
          <div class="dev-formula-head">
            <span style="display:inline-flex;align-items:center;gap:5px">${broadcasterLogoHtml(b, "em-logo")} ${sp.player_name} <span class="muted">(${sp.show_name})</span></span>
            <span class="dev-comp-chip res">= ${sp.raw_power ?? "?"} bruto (${shareStr}) → ${sp.slot_ibope ?? sp.ibope}${bonusStr} IBOPE</span>
          </div>
          ${comps ? `<div class="dev-formula-comps">${comps}</div>` : ""}
        </div>
      `;
    })
    .join("");
  return `
    <div class="dev-xray-box">
      <div class="dev-xray-title">
        <span>RAIO-X: ${sl.slot_name}</span>
        <span>${sl.distributed}/${sl.cap} IBOPE · Bruto Σ=${sl.raw_sum ?? "?"} · scale=${sl.n_scale ?? "?"} · Off=${sl.tvs_off ?? 0}</span>
      </div>
      ${rows}
    </div>
  `;
}

// ---------------- Animated "NO AR!" Broadcast Playback & Round Summary ----------------
function stopRevealPlayback() {
  if (state.pbTimer) {
    clearTimeout(state.pbTimer);
    state.pbTimer = null;
  }
}

function playSlotStepSfx(sl) {
  if (!sl) return;
  const allFx = (sl.players || []).flatMap((sp) => sp.slot_fx || []);
  if (allFx.some((f) => f.kind === "combo")) {
    SFX.combo();
  } else if (allFx.some((f) => f.kind === "piao")) {
    SFX.piao();
  } else if (allFx.some((f) => f.kind === "dado")) {
    const won = allFx.some((f) => f.kind === "dado" && f.success);
    won ? SFX.dadoWin() : SFX.dadoFail();
  } else if ((sl.players || []).some((sp) => sp.kind !== "commercial")) {
    SFX.slotTick();
  } else if ((sl.players || []).some((sp) => (sp.slot_cash || 0) > 0)) {
    SFX.cashPop();
  }
}

function scheduleNextPlaybackStep(g) {
  stopRevealPlayback();
  if (state.pbPaused) return;
  const slots = g.last_ibope_summary?.slots || [];
  if (state.pbStep >= slots.length) return;

  const curSlot = slots[state.pbStep];
  const hasRealShow = (curSlot?.players || []).some((sp) => sp.kind !== "commercial");
  const hasBigFx = (curSlot?.players || []).some((sp) =>
    (sp.slot_fx || []).some((f) => ["combo", "piao", "dado", "trump", "steal"].includes(f.kind))
  );
  const baseMs = hasBigFx ? 4000 : hasRealShow ? 3200 : 1450;
  const delayMs = Math.round(baseMs / (state.pbSpeed || 1));

  state.pbTimer = setTimeout(() => {
    if (!state.game || state.game.phase !== "reveal" || state.pbPaused) return;
    state.pbStep = Math.min(slots.length, state.pbStep + 1);
    renderRevealStep(state.game, true);
  }, delayMs);
}

function renderLiveScoresStrip(g, stepIdx) {
  const ib = g.last_ibope_summary || {};
  const slots = ib.slots || [];
  const players = ib.players || [];
  const wrap = $("#reveal-live-scores");
  if (!wrap) return;

  const isFinal = stepIdx >= slots.length;
  const running = players.map((pl) => {
    const prev = pl.prev_total_ibope ?? Math.max(0, (pl.total_ibope || 0) - (pl.round_ibope || 0));
    let acc = prev;
    let deltaNow = 0;
    const endIdx = isFinal ? slots.length - 1 : Math.min(stepIdx, slots.length - 1);
    for (let i = 0; i <= endIdx; i++) {
      const sp = (slots[i]?.players || []).find((x) => x.player_id === pl.player_id);
      const pts = sp?.ibope || 0;
      acc += pts;
      if (!isFinal && i === stepIdx) deltaNow = pts;
    }
    if (isFinal) {
      acc = pl.total_ibope;
      deltaNow = pl.round_ibope || 0;
    }
    return { ...pl, running_total: acc, delta_now: deltaNow };
  });

  running.sort((a, b) => b.running_total - a.running_total || b.delta_now - a.delta_now);
  const myPid = g.me?.player_id;
  wrap.innerHTML = running
    .map((pl) => {
      const b = g.broadcasters[pl.broadcaster_id];
      const isMe = pl.player_id === myPid;
      const deltaHtml =
        pl.delta_now > 0
          ? `<span class="live-score-delta">+${pl.delta_now}</span>`
          : "";
      return `
        <div class="live-score-chip ${isMe ? "is-me" : ""} ${pl.delta_now > 0 ? "bumping" : ""}" style="--b-color:${b?.color || "var(--brass)"}">
          ${broadcasterLogoHtml(b, "em-logo")}
          <span class="live-score-name">${pl.player_name}</span>
          ${deltaHtml}
          <span class="live-score-val">${pl.running_total}</span>
        </div>
      `;
    })
    .join("");
}

function renderRevealTimeline(g, stepIdx) {
  const slots = g.last_ibope_summary?.slots || [];
  const bar = $("#reveal-slot-timeline");
  if (!bar) return;

  const slotBtns = slots
    .map((sl, idx) => {
      const cls = idx === stepIdx ? "live" : idx < stepIdx ? "past" : "future";
      const tc = SLOT_TIMECODES[sl.slot_id] || "";
      return `
        <button type="button" class="tl-tab ${cls}" data-pb-step="${idx}" title="${sl.slot_name} (${tc})">
          ${svgIcon(sl.icon, "ic-xs")}
          <span>${tc}</span>
        </button>
      `;
    })
    .join("");

  const isSummary = stepIdx >= slots.length;
  const sumBtn = `
    <button type="button" class="tl-tab is-summary ${isSummary ? "live" : "future"}" data-pb-step="${slots.length}" title="Placar da Rodada">
      ${svgIcon("ibope", "ic-xs")}
      <span>PLACAR</span>
    </button>
  `;

  bar.innerHTML = slotBtns + sumBtn;
  bar.querySelectorAll("[data-pb-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      stopRevealPlayback();
      state.pbPaused = true;
      state.pbStep = parseInt(btn.dataset.pbStep, 10) || 0;
      renderRevealStep(g, false);
    });
  });
}

function renderRevealStageSlot(g, stepIdx) {
  const stage = $("#reveal-stage");
  const slots = g.last_ibope_summary?.slots || [];
  const sl = slots[stepIdx];
  if (!stage || !sl) return;

  const pop = getSlotPopularityInfo(sl);
  const tc = SLOT_TIMECODES[sl.slot_id] || "";
  const rightMeta = state.devMode
    ? `<span class="mono-pill" style="color:#7dd3fc">${sl.distributed}/${sl.cap} IBOPE · scale ${sl.n_scale ?? "-"}</span>`
    : `<span class="mono-pill" style="color:${pop.color}" title="${pop.phrase}">${pop.label}</span>`;

  const maxIbope = Math.max(1, ...(sl.players || []).map((p) => p.ibope || 0));
  const cardsHtml = (sl.players || [])
    .map((sp, idx) => {
      const b = g.broadcasters[sp.broadcaster_id];
      const gen = sp.card_genre ? g.genres[sp.card_genre] : null;
      const accent =
        sp.kind === "attraction" && gen
          ? gen.color
          : sp.kind === "indie"
          ? sp.indie_accent || "#fbbf24"
          : "#22c55e";

      let thumbInner = "";
      if (sp.kind === "attraction" && sp.card_img) {
        thumbInner = `<img src="${assetUrl(`cards/${encodeURIComponent(sp.card_img)}`)}" alt="${sp.show_name}" />`;
      } else if (sp.kind === "indie") {
        thumbInner = `<span style="color:${accent}">${svgIcon(sp.indie_icon || "commercials", "ic-lg")}</span>`;
      } else if (sp.kind === "commercial") {
        thumbInner = `<span style="color:#6ee7b7">${svgIcon("commercials", "ic-lg")}</span>`;
      } else {
        thumbInner = `<span style="color:var(--brass)">${svgIcon("users", "ic-lg")}</span>`;
      }

      const fxPills = (sp.slot_fx || [])
        .map(
          (fx, fIdx) =>
            `<span class="stage-fx-pill fx-${fx.kind || "buff"}" style="animation-delay:${idx * 130 + fIdx * 110 + 180}ms">${svgIcon(fx.icon || "ibope", "ic-xs")}<span>${fx.text}</span></span>`
        )
        .join("");

      const cashPopHtml =
        (sp.slot_cash || 0) > 0
          ? `<span class="stage-cash-pop">+${sp.slot_cash}${svgIcon("cash", "ic-xs")}</span>`
          : "";

      const barPct =
        sp.ibope > 0
          ? Math.max(12, Math.round((sp.ibope / maxIbope) * 100))
          : sp.kind === "commercial"
          ? 6
          : 10;

      return `
        <div class="stage-card ${sp.is_leader ? "is-leader" : ""} ${sp.kind === "commercial" ? "is-commercial" : ""}" style="--stage-accent:${accent};animation-delay:${idx * 130}ms">
          <div class="stage-card-main">
            <div class="stage-thumb">${thumbInner}</div>
            <div class="stage-info">
              <div class="stage-who-row">
                ${broadcasterLogoHtml(b, "em-logo")}
                <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${sp.player_name}</strong>
                ${gen ? `<span style="color:${gen.color};display:inline-flex;align-items:center;gap:2px;flex-shrink:0">${svgIcon(gen.icon, "ic-xs")} ${gen.short}</span>` : ""}
              </div>
              <div class="stage-show-title">${sp.show_name}</div>
            </div>
            <div class="stage-score-col">
              ${sp.is_leader ? `<span class="stage-leader-pill">${svgIcon("crown", "ic-xs")} LÍDER</span>` : ""}
              <span class="stage-ibope-pop ${sp.ibope > 0 ? "" : "zero"}">${svgIcon("ibope", "ic-sm")}+${sp.ibope}</span>
              ${cashPopHtml}
            </div>
          </div>
          ${fxPills ? `<div class="stage-fx-row">${fxPills}</div>` : ""}
          <div class="stage-bar-track">
            <div class="stage-bar-fill" data-target-width="${barPct}%" style="--b-color:${b?.color || accent}"></div>
          </div>
        </div>
      `;
    })
    .join("");

  const xrayHtml = state.devMode ? renderSlotXrayHtml(sl, g) : "";
  stage.innerHTML = `
    <div class="stage-slot-banner">
      <div class="stage-slot-title">
        <span class="stage-timecode">${tc}</span>
        ${svgIcon(sl.icon, "ic")}
        <span>${sl.slot_name}</span>
      </div>
      ${rightMeta}
    </div>
    <div class="stage-cards-grid">${cardsHtml}</div>
    ${xrayHtml}
  `;

  requestAnimationFrame(() => {
    stage.querySelectorAll(".stage-bar-fill[data-target-width]").forEach((el) => {
      el.style.width = el.dataset.targetWidth;
    });
  });
}

function renderRevealStep(g, triggerSfx = false) {
  const slots = g.last_ibope_summary?.slots || [];
  const isSummary = state.pbStep >= slots.length;

  $("#reveal-live-badge").textContent = isSummary ? "AUDIÊNCIA APURADA" : "NO AR";
  $("#reveal-title").textContent = isSummary ? `PLACAR — RODADA ${g.turn}` : `RODADA ${g.turn} • NO AR`;

  const pauseBtn = $("#btn-pb-pause");
  const speedBtn = $("#btn-pb-speed");
  const skipBtn = $("#btn-pb-skip");
  if (pauseBtn) {
    pauseBtn.textContent = state.pbPaused ? "REPRODUZIR" : "PAUSAR";
    pauseBtn.classList.toggle("hidden", isSummary);
  }
  if (speedBtn) {
    speedBtn.textContent = `${state.pbSpeed}x`;
    speedBtn.classList.toggle("hidden", isSummary);
  }
  if (skipBtn) {
    skipBtn.classList.toggle("hidden", isSummary);
  }

  renderLiveScoresStrip(g, state.pbStep);
  renderRevealTimeline(g, state.pbStep);

  $("#reveal-stage").classList.toggle("hidden", isSummary);
  $("#reveal-ibope-panel").classList.toggle("hidden", !isSummary);
  $("#reveal-demand-shifts").classList.toggle("hidden", !isSummary);
  $("#reveal-feed").classList.toggle("hidden", !isSummary);

  if (!isSummary) {
    renderRevealStageSlot(g, state.pbStep);
    if (triggerSfx) playSlotStepSfx(slots[state.pbStep]);
    scheduleNextPlaybackStep(g);
  } else {
    stopRevealPlayback();
  }
}

function renderReveal(g) {
  const overlay = $("#reveal-overlay");
  overlay.classList.remove("hidden");

  const turnKey = `${g.room_code || "SOLO"}:${g.turn}`;
  const isNewRoundReveal = state.pbTurnKey !== turnKey;
  if (isNewRoundReveal) {
    state.pbTurnKey = turnKey;
    state.pbStep = 0;
    state.pbPaused = false;
  }

  // 1. Pre-build Final Round IBOPE Summary Panel (shown on step === 5 / PLACAR)
  const ib = g.last_ibope_summary || {};
  const ibPanel = $("#reveal-ibope-panel");
  if (ib.players && ib.players.length) {
    const cap = ib.total_cap || 100;
    const dist = ib.total_distributed || 0;
    const tvsOff = ib.tvs_off ?? Math.max(0, cap - dist);

    const segs = ib.players
      .map((pl) => {
        const b = g.broadcasters[pl.broadcaster_id];
        const pct = Math.max(0, (pl.round_ibope / Math.max(1, cap)) * 100);
        return `<div class="share-seg" style="width:${pct.toFixed(1)}%;background:${b?.color || "#d4a853"}" title="${pl.player_name}: +${pl.round_ibope} IBOPE"></div>`;
      })
      .join("");
    const offPct = Math.max(0, (tvsOff / Math.max(1, cap)) * 100);

    const myPid = g.me?.player_id;
    const rowsHtml = ib.players
      .map((pl) => {
        const b = g.broadcasters[pl.broadcaster_id];
        const isMe = pl.player_id === myPid;
        const pubP = (g.players || []).find((x) => x.player_id === pl.player_id);
        const cashAfter = pl.cash_after ?? pubP?.cash ?? 0;
        return `
          <div class="ibope-rank-row ${isMe ? "is-me" : ""}" style="border-left-color:${b?.color || "var(--brass)"}">
            <div class="ibope-rank-who">
              ${broadcasterLogoHtml(b, "em-logo")}
              <span>${pl.player_name}</span>
              ${isMe ? `<span class="me-you-badge">VOCÊ</span>` : ""}
            </div>
            <div class="ibope-rank-nums">
              <span class="ibope-cash-chip" title="Dinheiro atual">${svgIcon("cash", "ic-xs")}${cashAfter}</span>
              <span class="ibope-round-gain">${svgIcon("ibope", "ic-xs")}+${pl.round_ibope}</span>
              <span class="ibope-total-acc">Total: ${pl.total_ibope}</span>
            </div>
          </div>
        `;
      })
      .join("");

    const slotsHtml = (ib.slots || [])
      .map((sl, idx) => {
        const pop = getSlotPopularityInfo(sl);
        const chips = (sl.players || [])
          .map((sp) => {
            const b = g.broadcasters[sp.broadcaster_id];
            return `<span class="slot-battle-chip ${sp.is_leader ? "leader" : ""}">${broadcasterLogoHtml(b, "em-logo")}<strong>${sp.ibope}</strong><span class="muted">${sp.show_name}</span></span>`;
          })
          .join("");
        const rightMeta = state.devMode
          ? `<span class="muted" style="font-family:var(--font-mono);font-size:0.68rem">${sl.distributed}/${sl.cap} IBOPE</span>`
          : `<span style="font-size:0.68rem;color:${pop.color}" title="${pop.phrase}">${pop.label}</span>`;
        const xrayHtml = state.devMode ? renderSlotXrayHtml(sl, g) : "";
        return `
          <div class="slot-battle-row" style="cursor:pointer" data-replay-slot="${idx}">
            <div class="slot-battle-head">
              <span style="display:inline-flex;align-items:center;gap:5px">${svgIcon(sl.icon, "ic-xs")} ${sl.slot_name}</span>
              ${rightMeta}
            </div>
            <div class="slot-battle-chips">${chips}</div>
            ${xrayHtml}
          </div>
        `;
      })
      .join("");

    const meterHeadHtml = state.devMode
      ? `<div class="ibope-meter-head">
           <span style="color:var(--brass);font-weight:800">${svgIcon("ibope", "ic-xs")} ${dist} / ${cap} DISTRIBUÍDOS</span>
           <span class="muted" style="font-family:var(--font-mono);font-size:0.7rem">${tvsOff} TVs off • scale ${ib.n_scale ?? "-"}</span>
         </div>`
      : `<div class="ibope-meter-head">
           <span style="color:var(--brass);font-weight:800">${svgIcon("ibope", "ic-xs")} SHARE DA RODADA</span>
           <span class="muted">Toque nos horários acima para rever</span>
         </div>`;

    ibPanel.innerHTML = `
      ${meterHeadHtml}
      <div class="share-meter-bar">
        ${segs}
        <div class="share-seg off" style="width:${offPct.toFixed(1)}%" title="${state.devMode ? `TVs Desligadas: ${tvsOff}` : "TVs desligadas"}"></div>
      </div>
      <div class="ibope-rank-list">${rowsHtml}</div>
      <details class="slot-battle-details" ${state.devMode ? "open" : ""}>
        <summary>${state.devMode ? "Raio-X completo por horário (fórmulas e share)" : "Resumo rápido por horário"}</summary>
        <div class="slot-battle-list">${slotsHtml}</div>
      </details>
    `;
    ibPanel.querySelectorAll("[data-replay-slot]").forEach((el) => {
      el.addEventListener("click", () => {
        stopRevealPlayback();
        state.pbPaused = true;
        state.pbStep = parseInt(el.dataset.replaySlot, 10) || 0;
        renderRevealStep(g, false);
      });
    });
  } else {
    ibPanel.innerHTML = "";
  }

  // 2. Demand Shifts
  const shifts = $("#reveal-demand-shifts");
  const entries = Object.entries(g.last_stack_changes || {});
  shifts.innerHTML = entries
    .map(([gid, delta]) => {
      const gm = g.genres[gid];
      const cls = delta > 0 ? "up" : "down";
      return `<span class="shift-pill ${cls}">${svgIcon(gm.icon, "ic-xs")} ${gm.short} ${delta > 0 ? `+${delta}` : delta}</span>`;
    })
    .join("");

  // 3. Clean Compact Phase-2 Action Summary (replaces dense text wall!)
  const feed = $("#reveal-feed");
  feed.innerHTML = `
    <div class="section-kicker" style="margin:2px 0 4px">JOGADAS DA RODADA</div>
    <div class="reveal-compact-actions">
      ${(g.last_resolution || [])
        .map((item) => {
          const b = g.broadcasters[item.broadcaster_id];
          const cashStr = item.cash_earned > 0 ? `<span style="color:var(--cash-green);font-family:var(--font-mono);font-size:0.72rem;display:inline-flex;align-items:center;gap:2px">+${item.cash_earned}${svgIcon("cash", "ic-xs")}</span>` : "";
          return `
            <div class="reveal-compact-row">
              ${broadcasterLogoHtml(b, "em-logo")}
              <strong>${item.player_name}</strong>
              <span class="muted" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${formatRichGameText(item.headline)}</span>
              ${cashStr}
            </div>
          `;
        })
        .join("")}
    </div>
  `;

  renderRevealStep(g, isNewRoundReveal);

  const mePub = g.players.find((p) => p.player_id === g.me.player_id);
  const acked = mePub?.acked_reveal;
  $("#btn-ack-reveal").textContent = g.turn >= g.max_turns ? "VER RESULTADO FINAL" : "PRÓXIMA RODADA";
  $("#btn-ack-reveal").classList.toggle("hidden", Boolean(acked));
  $("#reveal-wait-msg").classList.toggle("hidden", !acked);
}

$("#btn-pb-replay")?.addEventListener("click", () => {
  if (!state.game) return;
  stopRevealPlayback();
  state.pbStep = 0;
  state.pbPaused = false;
  renderRevealStep(state.game, true);
});
$("#btn-pb-pause")?.addEventListener("click", () => {
  if (!state.game) return;
  state.pbPaused = !state.pbPaused;
  renderRevealStep(state.game, false);
});
$("#btn-pb-speed")?.addEventListener("click", () => {
  if (!state.game) return;
  state.pbSpeed = state.pbSpeed === 1 ? 2 : 1;
  renderRevealStep(state.game, false);
});
$("#btn-pb-skip")?.addEventListener("click", () => {
  if (!state.game) return;
  stopRevealPlayback();
  state.pbPaused = true;
  state.pbStep = (state.game.last_ibope_summary?.slots || []).length;
  renderRevealStep(state.game, false);
});
$("#btn-ack-reveal").addEventListener("click", () => {
  stopRevealPlayback();
  sendWS({ type: "ack_reveal" });
});

// ---------------- Info / Event / Match Log Modals ----------------
function openEventModal(ev) {
  const badges = (ev.badges || [])
    .map((b) => `<span class="splash-badge">${svgIcon(b.icon, "ic-sm")}${formatEventBadgeText(b.text)}</span>`)
    .join("");
  const notesHtml = ev.discard_notes?.length
    ? `<div class="fluff-box" style="text-align:left;margin-top:12px"><div class="fluff-box-label">Impacto na Rodada</div><div style="font-size:0.8rem">${ev.discard_notes.map((n) => `<div>• ${formatRichGameText(n)}</div>`).join("")}</div></div>`
    : "";
  let devEvHtml = "";
  if (state.devMode) {
    const specs = [];
    if (ev.slot_caps && Object.keys(ev.slot_caps).length) {
      specs.push(`slot_caps: ${JSON.stringify(ev.slot_caps)}`);
    }
    if (ev.cap_multiplier && ev.cap_multiplier !== 1) {
      specs.push(`cap_multiplier: ${ev.cap_multiplier}`);
    }
    if (ev.stack_deltas && Object.keys(ev.stack_deltas).length) {
      specs.push(`stack_deltas: ${JSON.stringify(ev.stack_deltas)}`);
    }
    if (specs.length) {
      devEvHtml = `<div class="dev-xray-box"><div class="dev-xray-title"><span>RAIO-X DO EVENTO</span><span>${ev.id || ""}</span></div><div class="dev-formula-row" style="font-family:var(--font-mono);font-size:0.68rem">${specs.join(" · ")}</div></div>`;
    }
  }
  $("#info-modal-body").innerHTML = `
    <div style="text-align:center;padding:8px 0">
      <div class="splash-icon-wrap" style="color:${ev.accent || "#c9332b"}">${svgIcon(ev.icon || "event_plantao", "ic-xl")}</div>
      <h2 style="font-family:var(--font-display);margin:0 0 10px;font-size:1.6rem">${ev.title}</h2>
      <div class="splash-badges">${badges}</div>
      <p class="muted" style="margin:0">${formatRichGameText(ev.desc)}</p>
      ${notesHtml}
      ${devEvHtml}
    </div>
  `;
  $("#info-modal").classList.remove("hidden");
}

function exportMatchTelemetryJson(g) {
  const payload = {
    exported_at: new Date().toISOString(),
    room_code: g.room_code,
    mode: state.mode,
    turn: g.turn,
    max_turns: g.max_turns,
    players: (g.players || []).map((p) => ({
      name: p.name,
      broadcaster: p.broadcaster?.id,
      is_bot: p.is_bot,
      bot_strategy: p.bot_strategy,
      live_ibope: p.live_ibope,
      cash: p.cash,
      round_history: p.round_history,
    })),
    stacks: g.stacks,
    match_log: g.match_log,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `ce-pocket-${g.room_code || "match"}-r${g.turn}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast("JSON técnico da partida exportado!");
}

function openMatchLogModal(g) {
  const logs = g.match_log || [];
  if (!logs.length) {
    $("#info-modal-body").innerHTML = `
      <div class="section-kicker">LOG DA PARTIDA</div>
      <p class="muted">Nenhuma jogada resolvida ainda. Assim que a primeira rodada for apurada, todo o histórico aparecerá aqui.</p>
    `;
    $("#info-modal").classList.remove("hidden");
    return;
  }

  const activeTab = state.devMode ? state.logTab : "history";
  const toolbarHtml = state.devMode
    ? `<div class="log-toolbar">
         <div class="log-tab-bar">
           <button type="button" class="log-tab-btn ${activeTab === "history" ? "active" : ""}" data-log-tab="history">HISTÓRICO</button>
           <button type="button" class="log-tab-btn ${activeTab === "xray" ? "active" : ""}" data-log-tab="xray">RAIO-X DOS CÁLCULOS</button>
         </div>
         <button type="button" class="btn btn-xs btn-outline" id="btn-export-match-json">${svgIcon("download", "ic-xs")} EXPORTAR JSON</button>
       </div>`
    : "";

  const html = [...logs]
    .reverse()
    .map((turnLog) => {
      const ev = turnLog.event;
      const ib = turnLog.ibope_summary || {};
      const ibChips = (ib.players || [])
        .map((pl) => `<span class="mono-pill" style="color:#fda4af;font-size:0.68rem">${pl.player_name}: +${pl.round_ibope}</span>`)
        .join("");

      if (activeTab === "xray") {
        const prioLine = ib.priority_order?.length
          ? `<div class="muted" style="font-family:var(--font-mono);font-size:0.68rem;margin-bottom:6px">Controle Remoto: ${ib.priority_order.join(" → ")} · scale=${ib.n_scale ?? "-"} · ${ib.total_distributed ?? 0}/${ib.total_cap ?? 100} IBOPE (${ib.tvs_off ?? 0} TVs off)</div>`
          : "";
        const botsLine = (g.players || [])
          .filter((p) => p.is_bot && p.bot_strategy)
          .map((p) => `${p.name}: ${p.bot_strategy}`)
          .join(" | ");
        const slotsXray = (ib.slots || []).map((sl) => renderSlotXrayHtml(sl, g)).join("");
        return `
          <div class="log-turn-group">
            <div class="log-turn-head">
              <span class="live-badge badge-brass">RODADA ${turnLog.turn}</span>
              <span class="muted" style="font-size:0.74rem;display:inline-flex;align-items:center;gap:4px">
                ${ev ? `${svgIcon(ev.icon || "event_plantao", "ic-xs")} ${ev.title}` : "Sem evento"}
              </span>
            </div>
            ${prioLine}
            ${botsLine ? `<div class="muted" style="font-family:var(--font-mono);font-size:0.64rem;margin-bottom:6px">Bots: ${botsLine}</div>` : ""}
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px">${ibChips}</div>
            ${slotsXray}
          </div>
        `;
      }

      const entriesHtml = (turnLog.entries || [])
        .map((item) => {
          const b = g.broadcasters[item.broadcaster_id];
          const effHtml = (item.effects || [])
            .map((ef) =>
              typeof ef === "string"
                ? `<div class="reveal-effect">${formatRichGameText(ef)}</div>`
                : `<div class="reveal-effect">${svgIcon(ef.icon, "ic-xs")}<span>${formatRichGameText(ef.text)}</span></div>`
            )
            .join("");
          const thumb = item.card
            ? cardImgHtml(item.card, "reveal-thumb")
            : `<div class="reveal-thumb" style="width:42px;height:42px">${svgIcon(item.indie ? item.indie.icon || "commercials" : "clock", "ic")}</div>`;
          return `
            <div class="log-entry-row">
              ${thumb}
              <div style="flex:1;min-width:0">
                <div class="reveal-who">
                  ${broadcasterLogoHtml(b, "em-logo")} <strong>${item.player_name}</strong>
                  <span style="margin-left:auto;color:#fda4af;font-family:var(--font-mono);font-size:0.72rem">+${item.ibope_earned ?? 0} ${svgIcon("ibope", "ic-xs")}</span>
                </div>
                <div style="font-weight:800;font-size:0.86rem;margin:2px 0">${formatRichGameText(item.headline)}</div>
                ${effHtml}
              </div>
            </div>
          `;
        })
        .join("");

      const capPill =
        state.devMode && ib.total_distributed != null
          ? `<span class="mono-pill" style="font-size:0.68rem">${ib.total_distributed}/${ib.total_cap} IBOPE</span>`
          : "";

      return `
        <div class="log-turn-group">
          <div class="log-turn-head">
            <span class="live-badge badge-brass">RODADA ${turnLog.turn}</span>
            <span class="muted" style="font-size:0.74rem;display:inline-flex;align-items:center;gap:4px">
              ${ev ? `${svgIcon(ev.icon || "event_plantao", "ic-xs")} ${ev.title}` : ""}
            </span>
          </div>
          ${ibChips ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px">${capPill}${ibChips}</div>` : ""}
          ${entriesHtml}
        </div>
      `;
    })
    .join("");

  $("#info-modal-body").innerHTML = `<div class="section-kicker">LOG DA PARTIDA (${logs.length} RODADA${logs.length > 1 ? "S" : ""})</div>${toolbarHtml}${html}`;
  if (state.devMode) {
    $("#info-modal-body").querySelectorAll("[data-log-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.logTab = btn.dataset.logTab;
        openMatchLogModal(g);
      });
    });
    $("#btn-export-match-json")?.addEventListener("click", () => exportMatchTelemetryJson(g));
  }
  $("#info-modal").classList.remove("hidden");
}

$("#btn-hud-log").addEventListener("click", () => openMatchLogModal(state.game));
$("#btn-view-rivals").addEventListener("click", () => openRivalsModal(state.game));
$("#btn-sound").addEventListener("click", () => {
  state.soundEnabled = !state.soundEnabled;
  $("#btn-sound").innerHTML = svgIcon(state.soundEnabled ? "sound_on" : "sound_off", "ic");
});
$("#btn-info-broadcaster").addEventListener("click", () => {
  const b = state.game?.broadcasters?.[state.game?.me?.broadcaster_id];
  const vis = broadcasterVisualSummary(b?.id);
  $("#info-modal-body").innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
      ${broadcasterLogoHtml(b, "em-logo em-logo-lg")}
      <img class="em-champ-thumb" style="width:46px;height:46px" src="${assetUrl(b?.champion_img)}" alt="${b?.champion}" />
      <div>
        <h2 style="font-family:var(--font-display);margin:0;font-size:1.6rem">${b?.name}</h2>
        <div class="muted">${b?.champion}</div>
      </div>
    </div>
    <div class="mech-box">
      <div class="mech-box-label">${svgIcon("success", "ic-xs")} Passiva — ${b?.passive_title}</div>
      <div class="mech-line"><span>${vis.passiveHtml}</span></div>
    </div>
    <div class="mech-box" style="border-color:#9f5bd1;background:#21172a">
      <div class="mech-box-label" style="color:#e9d5ff">${svgIcon("trump", "ic-xs")} Trunfo (1x) — ${b?.trump_name}</div>
      <div class="mech-line"><span>${vis.trumpHtml}</span></div>
    </div>
  `;
  $("#info-modal").classList.remove("hidden");
});
$("#btn-close-info-modal").addEventListener("click", () => $("#info-modal").classList.add("hidden"));

// ---------------- Finished Screen & Suspense Countdown (Last -> #1) ----------------
function stopFinishSuspense() {
  if (state.finishTimer) {
    clearTimeout(state.finishTimer);
    state.finishTimer = null;
  }
}

function renderFinishedStep(g) {
  const standings = g.final_standings || [];
  const totalCount = standings.length;
  const meRow = standings.find((s) => s.player_id === g.me.player_id) || standings[0];
  const revealedFrom = state.finishRevealedFromRank;
  const allRevealed = revealedFrom <= 1;
  const nextRankToReveal = revealedFrom - 1;

  $("#finish-kicker-badge").textContent = allRevealed
    ? "ENCERRAMENTO DA TEMPORADA"
    : nextRankToReveal === 1
    ? "MOMENTO DECISIVO!"
    : "APURAÇÃO FINAL DA TEMPORADA";

  if (allRevealed) {
    $("#finish-headline").textContent = meRow?.headline || "FIM DA TEMPORADA";
  } else if (nextRankToReveal === 1) {
    $("#finish-headline").textContent = "E A LÍDER DE AUDIÊNCIA É...";
  } else {
    $("#finish-headline").textContent = `REVELANDO DO ${totalCount}º AO 1º LUGAR...`;
  }

  $("#btn-finish-skip")?.classList.toggle("hidden", allRevealed);
  $("#finish-story-panel")?.classList.toggle("story-panel-veiled", !allRevealed);

  const list = $("#standings-list");
  list.innerHTML = "";
  const myPid = g.me?.player_id;

  standings.forEach((s) => {
    const isRevealed = s.rank >= revealedFrom;
    const isNext = !isRevealed && s.rank === nextRankToReveal;
    const isJust = isRevealed && s.rank === state.finishLastRevealedRank;
    const isMe = s.player_id === myPid;
    const div = document.createElement("div");

    if (!isRevealed) {
      div.className = `standing-row veiled ${isNext ? "next-up" : ""} ${isNext && s.rank === 1 ? "champ-tease" : ""}`;
      const teaseText =
        isNext && s.rank === 1
          ? "QUEM LEVOU A LIDERANÇA DO IBOPE?"
          : isNext
          ? `Revelando ${s.rank}º lugar...`
          : "Emissora ainda em sigilo";
      div.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px">
          <span class="mono-pill" style="font-size:0.9rem;color:${s.rank === 1 ? "var(--brass)" : "var(--muted)"}">#${s.rank}</span>
          <div>
            <strong style="font-family:var(--font-display);font-size:1.05rem;letter-spacing:0.6px">${s.rank === 1 ? "GRANDE CAMPEÃ" : `${s.rank}º LUGAR`}</strong>
            <div class="muted" style="font-size:0.74rem">${teaseText}</div>
          </div>
        </div>
        <div class="mono-pill" style="font-size:0.9rem;color:var(--muted)">???</div>
      `;
    } else {
      div.className = `standing-row ${s.rank === 1 ? "winner" : ""} ${isMe ? "is-me" : ""} ${isJust ? "just-revealed" : ""}`;
      div.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;min-width:0">
          ${broadcasterLogoHtml(s.broadcaster, "em-logo em-logo-lg")}
          <div style="min-width:0">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <strong style="font-family:var(--font-display);font-size:1.12rem">${s.rank === 1 ? svgIcon("crown", "ic-sm") : ""} #${s.rank} ${s.name}</strong>
              ${isMe ? `<span class="me-you-badge">VOCÊ</span>` : ""}
            </div>
            <div class="muted" style="font-size:0.74rem">
              Média ${s.avg_ibope}/rodada • Rodada Final: +${s.last_round_ibope}
            </div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:7px;flex-shrink:0">
          <span class="ibope-cash-chip" title="Dinheiro final">${svgIcon("cash", "ic-xs")}${s.cash ?? 0}</span>
          <div class="token-pill token-ibope" style="font-size:1.05rem">${svgIcon("ibope", "ic")}${s.total}</div>
        </div>
      `;
    }
    list.appendChild(div);
  });

  $("#btn-play-again").classList.toggle("hidden", !g.me?.is_host || !allRevealed);
}

function scheduleNextFinishReveal(g) {
  stopFinishSuspense();
  const standings = g.final_standings || [];
  if (!standings.length || state.finishRevealedFromRank <= 1) return;

  const nextRank = state.finishRevealedFromRank - 1;
  const isFirstStep = state.finishRevealedFromRank > standings.length;
  const isChampNext = nextRank === 1;
  const delayMs = isChampNext ? 2100 : isFirstStep ? 900 : 1450;

  if (isChampNext) {
    SFX.drumroll();
  }

  state.finishTimer = setTimeout(() => {
    if (!state.game || state.game.phase !== "finished") return;
    state.finishRevealedFromRank = nextRank;
    state.finishLastRevealedRank = nextRank;
    if (nextRank === 1) {
      SFX.championFanfare();
    } else {
      SFX.suspenseBeat(standings.length - nextRank);
    }
    renderFinishedStep(state.game);
    if (nextRank > 1) {
      scheduleNextFinishReveal(state.game);
    }
  }, delayMs);
}

function renderFinished(g) {
  const standings = g.final_standings || [];
  const meRow = standings.find((s) => s.player_id === g.me.player_id) || standings[0];
  const finKey = `${g.room_code || "SOLO"}:${g.turn}:${standings.map((s) => `${s.player_id}=${s.total}`).join(",")}`;

  if (state.finishRevealKey !== finKey) {
    state.finishRevealKey = finKey;
    state.finishRevealedFromRank = standings.length + 1;
    state.finishLastRevealedRank = null;
    renderFinishedStep(g);
    scheduleNextFinishReveal(g);
  } else {
    renderFinishedStep(g);
  }

  const vis = $("#final-visual-schedule");
  vis.innerHTML = "";
  if (meRow) {
    g.slots.forEach((sl) => {
      const se = meRow.schedule[sl.id];
      const wrap = document.createElement("div");
      wrap.innerHTML = renderMiniSlotTile(sl, se);
      vis.appendChild(wrap.firstElementChild);
    });
    drawStoryCanvas(meRow, g);
  }
}

$("#btn-finish-skip")?.addEventListener("click", () => {
  if (!state.game || state.game.phase !== "finished") return;
  stopFinishSuspense();
  state.finishRevealedFromRank = 1;
  state.finishLastRevealedRank = 1;
  SFX.championFanfare();
  renderFinishedStep(state.game);
});

$("#btn-finish-replay")?.addEventListener("click", () => {
  if (!state.game || state.game.phase !== "finished") return;
  stopFinishSuspense();
  const n = (state.game.final_standings || []).length;
  state.finishRevealedFromRank = n + 1;
  state.finishLastRevealedRank = null;
  renderFinishedStep(state.game);
  scheduleNextFinishReveal(state.game);
});

function loadImageSafe(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function drawStoryCanvas(meRow, g) {
  const canvas = $("#story-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const logoImg = await loadImageSafe(assetUrl(meRow.broadcaster.logo));
  const slotImgs = await Promise.all(
    g.slots.map((sl) => {
      const se = meRow.schedule[sl.id];
      const card = se?.kind === "attraction" ? se.card : null;
      return card && card.img ? loadImageSafe(assetUrl(`cards/${encodeURIComponent(card.img)}`)) : Promise.resolve(null);
    })
  );

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#241f19");
  grad.addColorStop(0.5, "#171411");
  grad.addColorStop(1, "#0f0d0b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#d4a853";
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  ctx.textAlign = "center";
  ctx.fillStyle = "#d4a853";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("CLASSIFICAÇÃO ETÁRIA POCKET", W / 2, 46);

  if (logoImg) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(W / 2 - 26, 60, 52, 52, 10);
    ctx.fill();
    ctx.drawImage(logoImg, W / 2 - 21, 65, 42, 42);
  }

  ctx.fillStyle = "#f4eee2";
  ctx.font = "900 28px sans-serif";
  ctx.fillText(`${meRow.name} (${meRow.broadcaster.name})`, W / 2, 142);

  ctx.fillStyle = "#fda4af";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(`#${meRow.rank}  •  ${meRow.total} IBOPE (MÉDIA ${meRow.avg_ibope}/RD)`, W / 2, 172);

  ctx.fillStyle = "#d4a853";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(meRow.headline, W / 2, 198);

  g.slots.forEach((sl, idx) => {
    const y = 218 + idx * 136;
    ctx.fillStyle = "rgba(244,238,226,0.07)";
    ctx.beginPath();
    ctx.roundRect(28, y, W - 56, 120, 14);
    ctx.fill();

    const se = meRow.schedule[sl.id];
    const thumb = slotImgs[idx];

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(40, y + 12, 96, 96, 10);
    ctx.clip();
    if (thumb) {
      ctx.drawImage(thumb, 40, y + 12, 96, 96);
    } else {
      ctx.fillStyle = "#231e19";
      ctx.fillRect(40, y + 12, 96, 96);
    }
    ctx.restore();

    ctx.textAlign = "left";
    ctx.fillStyle = "#d4a853";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(`${SLOT_TIMECODES[sl.id]}  ${sl.name.toUpperCase()}  (C.E. ${sl.max_age_label})`, 150, y + 34);

    if (se?.kind === "attraction" && se.card) {
      const card = se.card;
      const gen = g.genres[card.genre];
      ctx.fillStyle = "#f4eee2";
      ctx.font = "bold 21px sans-serif";
      ctx.fillText(card.name, 150, y + 68);
      ctx.fillStyle = "#c8bfb0";
      ctx.font = "15px sans-serif";
      ctx.fillText(`${gen.name}  •  C.E. ${card.age}`, 150, y + 98);
    } else if (se?.kind === "indie" && se.indie) {
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(se.indie.name, 150, y + 68);
      ctx.fillStyle = "#c8bfb0";
      ctx.font = "15px sans-serif";
      ctx.fillText("Produção Independente", 150, y + 98);
    } else {
      ctx.fillStyle = "#6ee7b7";
      ctx.font = "italic 18px sans-serif";
      ctx.fillText("Intervalo Comercial", 150, y + 72);
    }
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "#a69c8e";
  ctx.font = "14px sans-serif";
  ctx.fillText("Classificação Etária Pocket • Edição de Mesa", W / 2, H - 26);
}

$("#btn-download-story").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = `minha-programacao-${state.roomCode}.png`;
  link.href = $("#story-canvas").toDataURL("image/png");
  link.click();
  toast("Story salvo em PNG!");
});

$("#btn-play-again").addEventListener("click", () => sendWS({ type: "play_again" }));

// ---------------- Interactive 5-Step Tutorial (v2 Rules!) ----------------
let tutStep = 0;

function getTutorialSlides() {
  return [
    {
      icon: "commercials",
      color: "#6ee7b7",
      title: "COMECE SÓ COM COMERCIAIS",
      desc: "Sua grade inicia com 5 Intervalos Comerciais (+1 dinheiro cada, quase zero audiência). Você começa com 3 cartas na mão e caixa inicial.",
      visual: `
        <div class="tut-flow-row">
          <span class="tut-flow-pill" style="color:#6ee7b7">${svgIcon("cash", "ic-sm")} Comerciais geram caixa</span>
          <span class="tut-flow-pill" style="color:#fda4af">${svgIcon("ibope", "ic-sm")} Atrações geram IBOPE</span>
        </div>
      `,
    },
    {
      icon: "draw",
      color: "#60a5fa",
      title: "FASE 1: CONTRATE GRÁTIS",
      desc: "Toda rodada, todos escolhem 1 baralho de gênero para contratar 1 talento grátis (mão ilimitada!). Se o baralho secar, chega um Estagiário/Influencer.",
      visual: `
        <div class="tut-flow-row">
          <span class="tut-flow-pill" style="color:var(--brass)">${svgIcon("remote", "ic-sm")} Controle Remoto desempata</span>
          <span class="tut-flow-pill" style="color:#93c5fd">${svgIcon("trend_down", "ic-sm")} Comprar reduz demanda</span>
        </div>
      `,
    },
    {
      icon: "slot_nobre",
      color: "#d4a853",
      title: "FASE 2: PROGRAME OU ALUGUE",
      desc: "Baixe 1 atração respeitando a C.E. do horário (cartas substituídas voltam embaralhadas ao baralho!), Alugue um Horário com contrato de 2–3 rodadas, ou Mantenha a Grade (com leve fadiga).",
      visual: `
        <div class="tut-visual-grid cols-5">
          <div class="tut-mini-card">${svgIcon("slot_manha", "ic")}<span class="sub" style="color:#fbbf24">Baixa</span>${ceBadgeHtml("L")}</div>
          <div class="tut-mini-card">${svgIcon("slot_tarde", "ic")}<span class="sub">Normal</span>${ceBadgeHtml("12")}</div>
          <div class="tut-mini-card">${svgIcon("slot_noite", "ic")}<span class="sub">Normal</span>${ceBadgeHtml("14")}</div>
          <div class="tut-mini-card">${svgIcon("slot_nobre", "ic")}<span class="sub" style="color:#4ade80">Popular</span>${ceBadgeHtml("16")}</div>
          <div class="tut-mini-card">${svgIcon("slot_madrugada", "ic")}<span class="sub" style="color:#fbbf24">Baixa</span>${ceBadgeHtml("18")}</div>
        </div>
      `,
    },
    {
      icon: "ibope",
      color: "#fda4af",
      title: "POPULARIDADE DAS FAIXAS HORÁRIAS",
      desc: "Cada faixa horária tem sua popularidade: o Horário Nobre é o mais disputado, enquanto Manhã e Madrugada têm audiência menor — e eventos podem virar o jogo!",
      visual: `
        <div class="tut-flow-row">
          <span class="tut-flow-pill" style="color:#4ade80">${svgIcon("slot_nobre", "ic-sm")} Horário Nobre: Muito Popular</span>
        </div>
        <div class="muted" style="font-size:0.74rem">Sem bônus de fim de jogo: vence quem acumular mais IBOPE ao final das rodadas!</div>
      `,
    },
    {
      icon: "event_plantao",
      color: "#c9332b",
      title: "EVENTOS, TRUNFOS E COMBOS",
      desc: "23 eventos (Plantão, Troféu Imprensa, Teleton, Horário Eleitoral...) e habilidades de cartas agitam os baralhos e a popularidade das faixas toda rodada.",
      visual: `
        <div class="tut-visual-grid">
          <div class="tut-mini-card"><span style="color:#c9332b">${svgIcon("event_plantao", "ic")}</span><span>23 Eventos</span><span class="sub">Agitam baralhos e faixas</span></div>
          <div class="tut-mini-card"><span style="color:#e9d5ff">${svgIcon("combo", "ic")}</span><span>Combos & Trunfos</span><span class="sub">Dispute o share direto!</span></div>
        </div>
      `,
    },
  ];
}

function renderTutorialSlide() {
  const slides = getTutorialSlides();
  const s = slides[tutStep];
  $("#tut-step-badge").textContent = `${tutStep + 1} / ${slides.length}`;
  $("#tut-body").innerHTML = `
    <div class="tut-hero-icon" style="color:${s.color};border-color:${s.color}">${svgIcon(s.icon, "ic-xl")}</div>
    <h2 class="tut-title">${s.title}</h2>
    <p class="tut-desc">${s.desc}</p>
    ${s.visual}
  `;

  const dots = $("#tut-dots");
  dots.innerHTML = "";
  slides.forEach((_, i) => {
    const b = document.createElement("button");
    b.className = `tut-dot ${i === tutStep ? "active" : ""}`;
    b.onclick = () => {
      tutStep = i;
      renderTutorialSlide();
    };
    dots.appendChild(b);
  });

  const prevBtn = $("#btn-tut-prev");
  prevBtn.disabled = tutStep === 0;
  prevBtn.innerHTML = `${svgIcon("chevron_left", "ic-sm")} ANTERIOR`;

  const nextBtn = $("#btn-tut-next");
  nextBtn.innerHTML =
    tutStep === slides.length - 1
      ? `${svgIcon("check", "ic-sm")} ENTENDI, VAMOS JOGAR`
      : `PRÓXIMO ${svgIcon("chevron_right", "ic-sm")}`;
}

function openTutorial(step = 0) {
  tutStep = step;
  renderTutorialSlide();
  $("#tutorial-modal").classList.remove("hidden");
}

function closeTutorial() {
  localStorage.setItem("ce_pocket_tutorial_seen", "1");
  $("#tutorial-modal").classList.add("hidden");
}

$("#btn-open-tutorial").addEventListener("click", () => openTutorial(0));
$("#btn-hud-tutorial").addEventListener("click", () => openTutorial(0));
$("#btn-skip-tutorial").addEventListener("click", closeTutorial);
$("#btn-tut-prev").addEventListener("click", () => {
  if (tutStep > 0) {
    tutStep -= 1;
    renderTutorialSlide();
  }
});
$("#btn-tut-next").addEventListener("click", () => {
  const total = getTutorialSlides().length;
  if (tutStep < total - 1) {
    tutStep += 1;
    renderTutorialSlide();
  } else {
    closeTutorial();
  }
});

// ---------------- Developer Mode (Raio-X) ----------------
function setDevMode(enabled, notify = true) {
  state.devMode = Boolean(enabled);
  try {
    if (state.devMode) localStorage.setItem("ce_dev_mode", "1");
    else localStorage.removeItem("ce_dev_mode");
  } catch (_) {}
  document.body.classList.toggle("dev-mode", state.devMode);
  $("#btn-dev-toggle")?.classList.toggle("hidden", !state.devMode);
  if (notify) {
    toast(
      state.devMode
        ? "Modo Desenvolvedor (Raio-X) ATIVADO"
        : "Modo Desenvolvedor DESATIVADO (visão de jogador)"
    );
  }
  if (state.game) render();
}

function initDevMode() {
  const params = new URLSearchParams(window.location.search);
  const qDev = params.get("dev");
  let initial = false;
  if (qDev === "1" || qDev === "true") {
    initial = true;
  } else if (qDev === "0" || qDev === "false") {
    initial = false;
  } else {
    try {
      initial = localStorage.getItem("ce_dev_mode") === "1";
    } catch (_) {}
  }
  setDevMode(initial, false);

  $("#btn-dev-toggle")?.addEventListener("click", () => setDevMode(false, true));

  // Secret 5-tap trigger on the round tally badge (works on mobile & desktop)
  $("#btn-round-tally")?.addEventListener("click", () => {
    const now = Date.now();
    state._devTapTimes = state._devTapTimes.filter((t) => now - t < 2500);
    state._devTapTimes.push(now);
    if (state._devTapTimes.length >= 5) {
      state._devTapTimes = [];
      setDevMode(!state.devMode, true);
    }
  });

  // Desktop keyboard shortcut: Shift+D
  document.addEventListener("keydown", (ev) => {
    if (ev.shiftKey && (ev.key === "D" || ev.key === "d")) {
      const tag = (ev.target?.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      ev.preventDefault();
      setDevMode(!state.devMode, true);
    }
  });
}

initDevMode();
initHome();
