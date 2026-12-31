// Classificação Etária Pocket — Partida Guiada Interativa (3 Rodadas · 100% Cliente)
(function () {
  const GENRES = {
    jornalismo: { id: "jornalismo", name: "Jornalismo", short: "Jornal", color: "#3b82f6", icon: "genre_jornalismo" },
    esportes: { id: "esportes", name: "Esportes", short: "Esporte", color: "#10b981", icon: "genre_esportes" },
    dramaturgia: { id: "dramaturgia", name: "Dramaturgia", short: "Drama", color: "#8b5cf6", icon: "genre_dramaturgia" },
    auditorio: { id: "auditorio", name: "Auditório", short: "Audit.", color: "#ec4899", icon: "genre_auditorio" },
    infantil: { id: "infantil", name: "Humor & Infantil", short: "Humor", color: "#f59e0b", icon: "genre_infantil" },
  };

  const SLOT_ORDER = ["manha", "tarde", "noite", "horario_nobre", "madrugada"];
  const SLOTS_BASE = {
    manha: { id: "manha", name: "Manhã", short: "Manhã", icon: "slot_manha", max_age: 0, max_age_label: "L", ibope_cap: 15, rent_bonus: 0 },
    tarde: { id: "tarde", name: "Tarde", short: "Tarde", icon: "slot_tarde", max_age: 12, max_age_label: "12", ibope_cap: 20, rent_bonus: 1 },
    noite: { id: "noite", name: "Noite", short: "Noite", icon: "slot_noite", max_age: 14, max_age_label: "14", ibope_cap: 20, rent_bonus: 2 },
    horario_nobre: { id: "horario_nobre", name: "Horário Nobre", short: "Nobre", icon: "slot_nobre", max_age: 16, max_age_label: "16", ibope_cap: 30, rent_bonus: 3 },
    madrugada: { id: "madrugada", name: "Madrugada", short: "Madrug.", icon: "slot_madrugada", max_age: 18, max_age_label: "18", ibope_cap: 15, rent_bonus: 1 },
  };
  const AGE_NUM = { L: 0, "12": 12, "14": 14, "16": 16, "18": 18 };

  const BROADCASTERS = {
    globo: {
      id: "globo",
      name: "Globo",
      champion: "Faustão",
      logo: "assets/emissoras/logo02globo.png",
      champion_img: "assets/emissoras/ch_faustao.jpg",
      color: "#0ea5e9",
      starting_cash: 6,
      passive_title: "Padrão Globo",
      passive_desc: "Sua atração no Horário Nobre ganha +7 de audiência toda rodada.",
      passive_badge: "Nobre +7",
      trump_name: "Plantão Urgente",
      trump_desc: "1x/jogo: Repõe +3 cartas em um baralho de gênero e dá +6 de audiência às suas atrações desse gênero nesta rodada.",
      trump_badge: "+3 Dem / Boost",
    },
    sbt: {
      id: "sbt",
      name: "SBT",
      champion: "Silvio Santos",
      logo: "assets/emissoras/logo05sbt.png",
      champion_img: "assets/emissoras/ch_silvio.jpg",
      color: "#eab308",
      starting_cash: 5,
      passive_title: "Quem Quer Dinheiro?",
      passive_desc: "1º comercial rende +1 dinheiro extra; atrações de Auditório ganham +1 de audiência.",
      passive_badge: "Caixa / Audit.+1",
      trump_name: "Aviãozinho",
      trump_desc: "1x/jogo: Ganhe +6 dinheiro imediatamente e +8 de audiência em Auditório/Humor nesta rodada.",
      trump_badge: "+6 Caixa",
    },
    record: {
      id: "record",
      name: "Record",
      champion: "Xuxa",
      logo: "assets/emissoras/logo04record.png",
      champion_img: "assets/emissoras/ch04xuxa.jpg",
      color: "#ef4444",
      starting_cash: 5,
      passive_title: "Fé no Ibope",
      passive_desc: "Dramaturgia e Humor custam -1 dinheiro; atrações L ganham +3 de audiência.",
      passive_badge: "Desc. / L +3",
      trump_name: "Moisés Abre o Mar",
      trump_desc: "1x/jogo: Ignora Classificação Etária nesta rodada e a atração baixada ganha +14.",
      trump_badge: "Livre C.E.",
    },
  };

  // Authentic real cards from engine/data/cards.json
  const CARDS = {
    83: {
      id: 83,
      name: "Fábio Assunção",
      genre: "dramaturgia",
      age: "16",
      cost: 4,
      base_success: 4,
      base_cash: 0,
      ability_type: "timeslot_bonus",
      ability_param: { timeslot: "nobre_madrugada", audience_bonus: 9 },
      img: "47fabio.jpg",
      year: "1990",
      label: "Novelas",
      lore: "Atuação intensa que domina o Horário Nobre e a Madrugada.",
    },
    3: {
      id: 3,
      name: "Chaves",
      genre: "infantil",
      age: "L",
      cost: 4,
      base_success: 4,
      base_cash: 0,
      ability_type: "evergreen",
      ability_param: { per_turn: 2, max_streak: 4 },
      img: "25chaves.jpg",
      year: "1984",
      label: "Clássico",
      lore: "Foi sem querer querendo! Quanto mais tempo no ar, maior o carinho do público.",
    },
    16: {
      id: 16,
      name: "Pedro Bial",
      genre: "jornalismo",
      age: "L",
      cost: 5,
      base_success: 6,
      base_cash: 0,
      ability_type: "all_draw",
      ability_param: { draw_all: 1, entry_cash: 4 },
      img: "122pedrobial.png",
      year: "1981",
      label: "Jornalismo",
      lore: "Use filtro solar — e aproveite o patrocínio garantido na estreia!",
    },
    9: {
      id: 9,
      name: "Mionzinho",
      genre: "infantil",
      age: "12",
      cost: 2,
      base_success: 3,
      base_cash: 0,
      ability_type: "combo",
      ability_param: { partner: "Marcos Mion", combo_bonus: 14, solo_bonus: 2 },
      img: "100mionzinho.jpg",
      year: "2000",
      label: "Humor",
      lore: "A sombra fiel que explode no IBOPE quando Marcos Mion está no ar!",
    },
    13: {
      id: 13,
      name: "William Bonner",
      genre: "jornalismo",
      age: "L",
      cost: 6,
      base_success: 6,
      base_cash: 0,
      ability_type: "prev_slot_bonus",
      ability_param: { audience_bonus: 5, high_bonus: 9, prev_threshold: 20 },
      img: "165bonner.jpg",
      year: "1986",
      label: "Jornalismo",
      lore: "Boa noite! Pega carona na audiência do programa anterior.",
    },
    41: {
      id: 41,
      name: "Marcos Mion",
      genre: "auditorio",
      age: "14",
      cost: 5,
      base_success: 5,
      base_cash: 0,
      ability_type: "combo",
      ability_param: { partner: "Mionzinho", combo_bonus: 16, solo_bonus: 2 },
      img: "96marcosmion.jpg",
      year: "1999",
      label: "Auditório",
      lore: "O apresentador que transforma qualquer palco em festa — ainda mais com Mionzinho!",
    },
    97: {
      id: 97,
      name: "Tiririca",
      genre: "infantil",
      age: "12",
      cost: 2,
      base_success: 4,
      base_cash: 1,
      ability_type: "cash",
      ability_param: { cash_gain: 1 },
      img: "160tiririca.jpg",
      year: "1996",
      label: "Humor",
      lore: "Pior que tá não fica — e ainda traz patrocínio todo turno.",
    },
    43: {
      id: 43,
      name: "Hebe Camargo",
      genre: "auditorio",
      age: "L",
      cost: 5,
      base_success: 6,
      base_cash: 0,
      ability_type: "boost_genre",
      ability_param: { genre: "auditorio", add_cards: 3 },
      img: "63hebe.jpg",
      year: "1950",
      label: "Auditório",
      lore: "Uma gracinha! Aquece a demanda de Auditório assim que estreia.",
    },
    42: {
      id: 42,
      name: "Gugu Liberato",
      genre: "auditorio",
      age: "14",
      cost: 6,
      base_success: 6,
      base_cash: 0,
      ability_type: "steal_share",
      ability_param: { steal_per_rival: 3, audience_bonus: 2 },
      img: "62gugu.jpg",
      year: "1981",
      label: "Auditório",
      lore: "Domingo Legal! Disputa cada ponto de audiência direto contra os concorrentes.",
    },
    56: {
      id: 56,
      name: "Tony Ramos",
      genre: "dramaturgia",
      age: "12",
      cost: 5,
      base_success: 5,
      base_cash: 2,
      ability_type: "cash",
      ability_param: { cash_gain: 2 },
      img: "161tony.jpg",
      year: "1964",
      label: "Novelas",
      lore: "Prestigio absoluto que garante patrocinadores fixos na grade.",
    },
    // Round 3 Free Draft rewards per genre
    62: {
      id: 62,
      name: "Sérgio Chapelin",
      genre: "jornalismo",
      age: "12",
      cost: 5,
      base_success: 6,
      base_cash: 0,
      ability_type: "boost_genre",
      ability_param: { genre: "jornalismo", add_cards: 3 },
      img: "148chapelin.jpg",
      year: "1972",
      label: "Jornalismo",
      lore: "A voz que acende o Jornalismo em todo o país.",
    },
    32: {
      id: 32,
      name: "Luís Roberto",
      genre: "esportes",
      age: "L",
      cost: 5,
      base_success: 6,
      base_cash: 0,
      ability_type: "boost_genre",
      ability_param: { genre: "esportes", add_cards: 3 },
      img: "87luis.jpg",
      year: "1980",
      label: "Esportes",
      lore: "Sabe de quem?! Aquece o baralho de Esportes na estreia!",
    },
    78: {
      id: 78,
      name: "Lima Duarte",
      genre: "dramaturgia",
      age: "14",
      cost: 6,
      base_success: 7,
      base_cash: 0,
      ability_type: "boost_genre",
      ability_param: { genre: "dramaturgia", add_cards: 3 },
      img: "81lima.jpg",
      year: "1950",
      label: "Novelas",
      lore: "Gigante da dramaturgia que impulsiona novelas ao estrear.",
    },
    44: {
      id: 44,
      name: "Jô Soares",
      genre: "auditorio",
      age: "12",
      cost: 6,
      base_success: 6,
      base_cash: 0,
      ability_type: "timeslot_bonus",
      ability_param: { timeslot: "horario_nobre", audience_bonus: 11 },
      img: "73jo.jpg",
      year: "1960",
      label: "Auditório",
      lore: "Beijo do gordo! Brilha demais no Horário Nobre.",
    },
    1: {
      id: 1,
      name: "A Grande Família",
      genre: "infantil",
      age: "14",
      cost: 6,
      base_success: 6,
      base_cash: 0,
      ability_type: "evergreen",
      ability_param: { per_turn: 3, max_streak: 4 },
      img: "1agrandefamila.jpg",
      year: "2001",
      label: "Humor",
      lore: "Clássico imortal que cresce a cada rodada consecutiva no ar.",
    },
  };

  const R3_DRAFT_BY_GENRE = {
    jornalismo: 62,
    esportes: 32,
    dramaturgia: 78,
    auditorio: 44,
    infantil: 1,
  };

  const INDIES = {
    tapete_persa: {
      id: "tapete_persa",
      name: "Feirão de Tapetes Persas",
      tagline: "Última semana! Queima total de estoque!",
      contract_turns: 2,
      effective_contract: 2,
      upfront_cash: 4,
      per_turn_cash: 1,
      desc: "Contrato de 2 rodadas. Paga +4 dinheiro na assinatura (+ bônus do horário) e +1 dinheiro por turno.",
      icon: "cash",
      accent: "#d97706",
    },
    polishop: {
      id: "polishop",
      name: "Polishop — Grill Elétrico",
      tagline: "Mas espera que tem mais!",
      contract_turns: 2,
      effective_contract: 2,
      upfront_cash: 3,
      per_turn_cash: 1,
      desc: "Contrato de 2 rodadas. Paga +3 na assinatura (+ bônus do horário) e +1 dinheiro por turno.",
      icon: "draw",
      accent: "#ef4444",
    },
  };

  const EVENTS_BY_TURN = {
    2: {
      id: "plantao_globo",
      title: "PLANTÃO DA GLOBO",
      icon: "event_plantao",
      accent: "#dc2626",
      desc: "Tã-nã-nã-nã! Notícia urgente: +3 cartas no baralho de Jornalismo e -1 em Humor & Infantil.",
      badges: [
        { icon: "trend_up", text: "+3 Jornal" },
        { icon: "trend_down", text: "-1 Humor" },
      ],
      stack_deltas: { jornalismo: 3, infantil: -1 },
    },
    3: {
      id: "especial_fim_ano",
      title: "ESPECIAL DE FIM DE ANO",
      icon: "combo",
      accent: "#c026d3",
      desc: "Clima de festa na TV! Todos os Combos dobram o bônus nesta rodada e todas as emissoras ganham +1 dinheiro.",
      badges: [
        { icon: "combo", text: "Combos 2x" },
        { icon: "cash", text: "+1 Todos" },
      ],
      double_combos: true,
      cash_all: 1,
    },
  };

  function demandMult(count) {
    if (count >= 12) return 5;
    if (count >= 9) return 4;
    if (count >= 6) return 3;
    if (count >= 3) return 2;
    return 1;
  }
  function demandLabel(count) {
    if (count >= 12) return "Popular";
    if (count >= 9) return "Alta";
    if (count >= 6) return "Normal";
    if (count >= 3) return "Baixa";
    return "Muito Baixa";
  }
  function slotPop(cap) {
    if (cap >= 35) return { popularity_label: "Audiência Recorde", popularity_phrase: "Audiência recorde neste horário", popularity_level: 4 };
    if (cap >= 26) return { popularity_label: "Muito Popular", popularity_phrase: "Esta faixa está muito popular", popularity_level: 3 };
    if (cap >= 18) return { popularity_label: "Normal", popularity_phrase: "Popularidade normal neste horário", popularity_level: 2 };
    return { popularity_label: "Baixa", popularity_phrase: "Esta faixa está com baixa popularidade", popularity_level: 1 };
  }
  function allocProportional(weights, total) {
    const out = {};
    const keys = Object.keys(weights);
    keys.forEach((k) => (out[k] = 0));
    const wsum = keys.reduce((a, k) => a + Math.max(0, weights[k]), 0);
    if (total <= 0 || wsum <= 0) return out;
    const rems = [];
    let used = 0;
    keys.forEach((k) => {
      const exact = (Math.max(0, weights[k]) * total) / wsum;
      const fl = Math.floor(exact);
      out[k] = fl;
      used += fl;
      rems.push({ k, frac: exact - fl });
    });
    let left = total - used;
    rems.sort((a, b) => b.frac - a.frac);
    let idx = 0;
    while (left > 0 && idx < rems.length) {
      let end = idx + 1;
      while (end < rems.length && Math.abs(rems[end].frac - rems[idx].frac) < 1e-9) end += 1;
      const grp = rems.slice(idx, end);
      if (grp[0].frac <= 0 || grp.length > left) break;
      grp.forEach((g) => {
        out[g.k] += 1;
        left -= 1;
      });
      idx = end;
    }
    return out;
  }

  let match = null;
  let coachAckStep = new Set();
  let coachMuted = false;
  let coachCollapsed = false;
  let coachListenersBound = false;
  let lastCoachGame = null;

  function makeEmptySchedule() {
    const s = {};
    SLOT_ORDER.forEach((id) => {
      s[id] = { kind: "commercial", card_id: null, indie_id: null, turns_on_air: 0, contract_left: 0 };
    });
    return s;
  }

  function validSlotsFor(player, card) {
    const ageVal = AGE_NUM[card.age] ?? 0;
    return SLOT_ORDER.filter((sid) => {
      const se = player.schedule[sid];
      if (se.contract_left > 0) return false;
      return ageVal <= SLOTS_BASE[sid].max_age;
    });
  }

  function serializeSchedule(player) {
    const res = {};
    SLOT_ORDER.forEach((sid) => {
      const se = player.schedule[sid];
      res[sid] = {
        kind: se.kind,
        turns_on_air: se.turns_on_air,
        contract_left: se.contract_left,
        card: se.kind === "attraction" && se.card_id ? { ...CARDS[se.card_id] } : null,
        indie: se.kind === "indie" && se.indie_id ? { ...INDIES[se.indie_id] } : null,
      };
    });
    return res;
  }

  function buildPublicState() {
    const m = match;
    const me = m.players[0];
    const slotsPub = SLOT_ORDER.map((sid) => {
      const base = SLOTS_BASE[sid];
      return {
        ...base,
        effective_cap: base.ibope_cap,
        cap_changed: false,
        ...slotPop(base.ibope_cap),
      };
    });
    const stacksPub = {};
    Object.keys(GENRES).forEach((gid) => {
      const n = m.stacks[gid];
      stacksPub[gid] = {
        genre: gid,
        meta: GENRES[gid],
        cards_left: n,
        reserve_left: Math.max(0, 12 - n),
        max_cards: 12,
        demand_size: n,
        demand_tier: demandMult(n),
        demand_label: demandLabel(n),
        multiplier: demandMult(n),
      };
    });

    const playersPub = m.players.map((p, idx) => ({
      player_id: p.id,
      name: p.name,
      broadcaster: BROADCASTERS[p.broadcaster_id],
      is_bot: p.is_bot,
      is_host: idx === 0,
      has_priority: idx === (m.turn - 1) % m.players.length,
      cash: p.cash,
      hand_count: p.hand.length,
      trump_used: p.trump_used,
      draft_locked: m.phase !== "draft",
      locked_in: m.phase !== "action",
      acked_reveal: false,
      live_ibope: p.total_ibope,
      round_history: [...p.round_history],
      schedule: serializeSchedule(p),
    }));

    const myHand = me.hand.map((cid) => {
      const c = CARDS[cid];
      const vs = validSlotsFor(me, c);
      return {
        ...c,
        effective_cost: c.cost,
        valid_slots: vs,
        valid_slots_with_trump: vs,
      };
    });

    return {
      room_code: "TUTO",
      is_tutorial: true,
      phase: m.phase,
      turn: m.turn,
      max_turns: 3,
      priority_player_id: m.players[(m.turn - 1) % m.players.length].id,
      slots: slotsPub,
      stacks: stacksPub,
      genres: GENRES,
      broadcasters: BROADCASTERS,
      current_event: m.current_event,
      players: playersPub,
      me: {
        player_id: me.id,
        name: me.name,
        broadcaster_id: me.broadcaster_id,
        is_host: true,
        cash: me.cash,
        next_play_discount: 0,
        hand: myHand,
        indie_offers: [INDIES.tapete_persa, INDIES.polishop],
        free_rent_slots: SLOT_ORDER.filter((sid) => me.schedule[sid].contract_left === 0),
        trump_used: me.trump_used,
        draft_locked: m.phase !== "draft",
        locked_in: m.phase !== "action",
        discarded_genres_until_draft: [...me.discarded_genres],
        last_draft: m.last_draft,
      },
      last_draft_results: m.last_draft ? [m.last_draft] : [],
      last_resolution: m.last_resolution,
      last_ibope_summary: m.last_ibope_summary,
      last_stack_changes: m.last_stack_changes,
      match_log: m.match_log,
      final_standings: m.final_standings,
      loading_tip: "Modo Tutorial Guiado (3 rodadas)",
    };
  }

  function start(playerName) {
    coachAckStep = new Set();
    coachMuted = false;
    const cleanName = (playerName || "").trim() || "Você";
    match = {
      turn: 1,
      phase: "draft",
      current_event: null,
      stacks: {
        jornalismo: 6,
        esportes: 5,
        dramaturgia: 7,
        auditorio: 9,
        infantil: 10,
      },
      players: [
        {
          id: "human",
          name: cleanName,
          broadcaster_id: "globo",
          is_bot: false,
          cash: 6,
          hand: [83, 3, 16], // Fábio Assunção, Chaves, Pedro Bial
          trump_used: false,
          total_ibope: 0,
          round_history: [],
          schedule: makeEmptySchedule(),
          discarded_genres: [],
        },
        {
          id: "bot_sbt",
          name: "Bot Faustão",
          broadcaster_id: "sbt",
          is_bot: true,
          cash: 5,
          hand: [41, 43, 42],
          trump_used: false,
          total_ibope: 0,
          round_history: [],
          schedule: makeEmptySchedule(),
          discarded_genres: [],
        },
        {
          id: "bot_rec",
          name: "Bot Silvio",
          broadcaster_id: "record",
          is_bot: true,
          cash: 5,
          hand: [97, 56],
          trump_used: false,
          total_ibope: 0,
          round_history: [],
          schedule: makeEmptySchedule(),
          discarded_genres: [],
        },
      ],
      last_draft: null,
      last_resolution: [],
      last_ibope_summary: null,
      last_stack_changes: {},
      match_log: [{ turn: 1, phase: "setup", text: "Partida Guiada iniciada (3 rodadas)!" }],
      final_standings: [],
    };
    return buildPublicState();
  }

  function resolveRound(humanAction) {
    const m = match;
    const me = m.players[0];
    const sbt = m.players[1];
    const rec = m.players[2];
    const ev = m.current_event || {};

    const prevIbope = {};
    m.players.forEach((p) => (prevIbope[p.id] = p.total_ibope));

    const actions = [];
    const stackChanges = {};
    let trumpGenre = null;

    // 1. Apply Human Trump if requested
    if (humanAction.use_trump && !me.trump_used) {
      me.trump_used = true;
      trumpGenre = humanAction.trump_genre || "dramaturgia";
      const before = m.stacks[trumpGenre];
      m.stacks[trumpGenre] = Math.min(12, before + 3);
      const diff = m.stacks[trumpGenre] - before;
      if (diff !== 0) stackChanges[trumpGenre] = (stackChanges[trumpGenre] || 0) + diff;
      actions.push({
        player_id: me.id,
        player_name: me.name,
        broadcaster_id: me.broadcaster_id,
        action: "trump",
        summary: `ativou Trunfo Plantão Urgente (+3 em ${GENRES[trumpGenre].short} e +6 audiência)`,
      });
    }

    // 2. Apply Human Main Action
    const keptSet = new Set();
    let playedDebutSlot = {};
    if (humanAction.action === "play") {
      const cid = Number(humanAction.card_id);
      const sid = humanAction.slot_id;
      const card = CARDS[cid];
      me.cash = Math.max(0, me.cash - card.cost);
      me.hand = me.hand.filter((x) => x !== cid);
      const oldSe = me.schedule[sid];
      if (oldSe.kind === "attraction" && oldSe.card_id) {
        const og = CARDS[oldSe.card_id].genre;
        m.stacks[og] = Math.min(12, m.stacks[og] + 1);
      }
      me.schedule[sid] = { kind: "attraction", card_id: cid, indie_id: null, turns_on_air: 1, contract_left: 0 };
      playedDebutSlot[me.id] = { sid, card };
      actions.push({
        player_id: me.id,
        player_name: me.name,
        broadcaster_id: me.broadcaster_id,
        action: "play",
        summary: `escalou ${card.name} em ${SLOTS_BASE[sid].name}`,
      });
      // Debut triggers!
      if (card.ability_type === "all_draw") {
        const ec = Number(card.ability_param?.entry_cash ?? 4);
        me.cash += ec;
      } else if (card.ability_type === "boost_genre") {
        const gTarget = card.ability_param?.genre || card.genre;
        const addN = Number(card.ability_param?.add_cards ?? 3);
        const before = m.stacks[gTarget];
        m.stacks[gTarget] = Math.min(12, before + addN);
        const diff = m.stacks[gTarget] - before;
        if (diff !== 0) stackChanges[gTarget] = (stackChanges[gTarget] || 0) + diff;
      }
    } else if (humanAction.action === "rent") {
      const ind = INDIES[humanAction.indie_id] || INDIES.tapete_persa;
      const sid = humanAction.slot_id;
      const gain = ind.upfront_cash + (SLOTS_BASE[sid]?.rent_bonus || 0);
      me.cash += gain;
      me.schedule[sid] = { kind: "indie", card_id: null, indie_id: ind.id, turns_on_air: 1, contract_left: ind.contract_turns };
      actions.push({
        player_id: me.id,
        player_name: me.name,
        broadcaster_id: me.broadcaster_id,
        action: "rent",
        summary: `alugou ${SLOTS_BASE[sid].name} para ${ind.name} (+${gain}$)`,
      });
    } else {
      keptSet.add(me.id);
      actions.push({
        player_id: me.id,
        player_name: me.name,
        broadcaster_id: me.broadcaster_id,
        action: "keep",
        summary: "manteve a grade atual",
      });
    }

    // 3. Scripted Rival Bot Actions per Round
    if (m.turn === 1) {
      // Bot Faustão (SBT) plays Marcos Mion on Noite (19:00) -> sets up Mionzinho combo!
      sbt.cash = Math.max(0, sbt.cash - 5);
      sbt.schedule.noite = { kind: "attraction", card_id: 41, indie_id: null, turns_on_air: 1, contract_left: 0 };
      actions.push({ player_id: sbt.id, player_name: sbt.name, broadcaster_id: "sbt", action: "play", summary: "escalou Marcos Mion em Noite" });
      // Bot Silvio (Record) plays Tiririca on Tarde (13:00)
      rec.cash = Math.max(0, rec.cash - 1);
      rec.schedule.tarde = { kind: "attraction", card_id: 97, indie_id: null, turns_on_air: 1, contract_left: 0 };
      actions.push({ player_id: rec.id, player_name: rec.name, broadcaster_id: "record", action: "play", summary: "escalou Tiririca em Tarde" });
    } else if (m.turn === 2) {
      // Bot Faustão plays Hebe Camargo on Manhã (06:00)
      sbt.cash = Math.max(0, sbt.cash - 5);
      sbt.schedule.manha = { kind: "attraction", card_id: 43, indie_id: null, turns_on_air: 1, contract_left: 0 };
      m.stacks.auditorio = Math.min(12, m.stacks.auditorio + 2);
      actions.push({ player_id: sbt.id, player_name: sbt.name, broadcaster_id: "sbt", action: "play", summary: "escalou Hebe Camargo em Manhã" });
      // Bot Silvio rents Feirão de Tapetes Persas on Manhã (06:00)
      rec.cash += 4;
      rec.schedule.manha = { kind: "indie", card_id: null, indie_id: "tapete_persa", turns_on_air: 1, contract_left: 2 };
      actions.push({ player_id: rec.id, player_name: rec.name, broadcaster_id: "record", action: "rent", summary: "alugou Manhã para Feirão de Tapetes Persas (+4$)" });
    } else if (m.turn === 3) {
      // Bot Faustão plays Gugu Liberato on Horário Nobre (21:00)
      sbt.cash = Math.max(0, sbt.cash - 6);
      sbt.schedule.horario_nobre = { kind: "attraction", card_id: 42, indie_id: null, turns_on_air: 1, contract_left: 0 };
      actions.push({ player_id: sbt.id, player_name: sbt.name, broadcaster_id: "sbt", action: "play", summary: "escalou Gugu Liberato em Horário Nobre" });
      // Bot Silvio plays Tony Ramos on Noite (19:00)
      rec.cash = Math.max(0, rec.cash - 4);
      rec.schedule.noite = { kind: "attraction", card_id: 56, indie_id: null, turns_on_air: 1, contract_left: 0 };
      actions.push({ player_id: rec.id, player_name: rec.name, broadcaster_id: "record", action: "play", summary: "escalou Tony Ramos em Noite" });
    }

    // Increment turns_on_air for attractions already on air before this turn
    m.players.forEach((p) => {
      SLOT_ORDER.forEach((sid) => {
        const se = p.schedule[sid];
        if (se.kind === "attraction" && se.card_id) {
          const isNew = playedDebutSlot[p.id]?.sid === sid;
          if (!isNew && m.turn > 1) se.turns_on_air += 1;
        }
      });
    });

    // Collect all active card names on air across the entire table (for Combos!)
    const activeNames = new Set();
    m.players.forEach((p) => {
      SLOT_ORDER.forEach((sid) => {
        const se = p.schedule[sid];
        if (se.kind === "attraction" && se.card_id) activeNames.add(CARDS[se.card_id].name);
      });
    });

    // 4. Evaluate slot power, cash, and FX per player & slot
    const slotPower = {};
    const slotComps = {};
    const slotFx = {};
    const slotCash = {};
    const cashEarned = {};

    m.players.forEach((p) => {
      slotPower[p.id] = {};
      slotComps[p.id] = {};
      slotFx[p.id] = {};
      slotCash[p.id] = {};
      cashEarned[p.id] = 0;
      let prevPwr = 0;
      let firstComm = true;

      SLOT_ORDER.forEach((sid) => {
        const se = p.schedule[sid];
        const comps = [];
        const fx = [];
        let cGain = 0;
        let pwr = 2;

        if (se.kind === "commercial") {
          cGain = 1 + (p.broadcaster_id === "sbt" && firstComm ? 1 : 0);
          firstComm = false;
          pwr = 2;
          comps.push({ label: "Comercial", value: 2 });
        } else if (se.kind === "indie" && se.indie_id) {
          const ind = INDIES[se.indie_id];
          cGain = ind.per_turn_cash;
          pwr = 2;
          comps.push({ label: ind.name, value: 2 });
          fx.push({ kind: "cash", icon: "cash", text: `+${cGain}$ contrato` });
        } else if (se.kind === "attraction" && se.card_id) {
          const card = CARDS[se.card_id];
          const mult = demandMult(m.stacks[card.genre]);
          pwr = card.base_success * mult;
          comps.push({ label: `Base ${card.base_success} × ${mult}`, value: pwr });

          const ab = card.ability_type;
          const prm = card.ability_param || {};

          if (ab === "timeslot_bonus") {
            const ts = prm.timeslot;
            const matchTs =
              (ts === "horario_nobre" && sid === "horario_nobre") ||
              (ts === "nobre_madrugada" && (sid === "horario_nobre" || sid === "madrugada"));
            if (matchTs) {
              const b = Number(prm.audience_bonus ?? 9);
              pwr += b;
              comps.push({ label: "Especialista Horário", value: b });
              fx.push({ kind: "buff", icon: SLOTS_BASE[sid].icon, text: `Horário +${b}` });
            }
          } else if (ab === "evergreen") {
            const pt = Number(prm.per_turn ?? 2);
            const bonus = pt * Math.min(se.turns_on_air, Number(prm.max_streak ?? 4));
            pwr += bonus;
            comps.push({ label: `Clássico (${se.turns_on_air}ª rd)`, value: bonus });
            fx.push({ kind: "buff", icon: "evergreen", text: `Clássico +${bonus}` });
          } else if (ab === "combo") {
            const partner = prm.partner;
            if (partner && activeNames.has(partner)) {
              const multEv = ev.double_combos ? 2 : 1;
              const cb = Number(prm.combo_bonus ?? 14) * multEv;
              pwr += cb;
              comps.push({ label: `Combo ${partner}`, value: cb });
              fx.push({ kind: "combo", icon: "combo", text: `COMBO ${partner.split(" ")[0]} +${cb}!` });
            } else {
              const sb = Number(prm.solo_bonus ?? 2);
              pwr += sb;
              comps.push({ label: "Solo", value: sb });
            }
          } else if (ab === "prev_slot_bonus") {
            const idx = SLOT_ORDER.indexOf(sid);
            if (idx > 0 && p.schedule[SLOT_ORDER[idx - 1]].kind === "attraction") {
              const hb = Number(prm.high_bonus ?? 9);
              const abn = prevPwr >= Number(prm.prev_threshold ?? 20) ? hb : Number(prm.audience_bonus ?? 5);
              pwr += abn;
              comps.push({ label: "Carona na Grade", value: abn });
              fx.push({ kind: "buff", icon: "lead_in", text: `Carona +${abn}` });
            }
          } else if (ab === "cash") {
            cGain = Number(prm.cash_gain ?? 1);
            fx.push({ kind: "cash", icon: "cash", text: `Patrocínio +${cGain}$` });
          } else if (ab === "steal_share") {
            const bb = Number(prm.audience_bonus ?? 2);
            pwr += bb;
            comps.push({ label: "Guerra de Audiência", value: bb });
            fx.push({ kind: "steal", icon: "steal", text: `Guerra +${bb}` });
          } else if (ab === "all_draw" && playedDebutSlot[p.id]?.sid === sid) {
            fx.push({ kind: "debut", icon: "cash", text: "Estreia +4$" });
          } else if (ab === "boost_genre" && playedDebutSlot[p.id]?.sid === sid) {
            fx.push({ kind: "demand_up", icon: "trend_up", text: "Estreia: +3 baralho" });
          }

          // Broadcaster passives
          if (p.broadcaster_id === "globo" && sid === "horario_nobre") {
            pwr += 7;
            comps.push({ label: "Passiva Globo", value: 7 });
            fx.push({ kind: "passive", icon: "success", text: "Padrão Globo +7" });
          } else if (p.broadcaster_id === "sbt" && card.genre === "auditorio") {
            pwr += 1;
            comps.push({ label: "Passiva SBT", value: 1 });
          } else if (p.broadcaster_id === "record" && card.age === "L") {
            pwr += 3;
            comps.push({ label: "Passiva Record", value: 3 });
          }

          // Globo Trump active
          if (p.id === me.id && trumpGenre && card.genre === trumpGenre) {
            pwr += 6;
            comps.push({ label: "Trunfo Plantão Urgente", value: 6 });
            fx.push({ kind: "trump", icon: "trump", text: "Trunfo +6" });
          }

          if (keptSet.has(p.id) && ab !== "evergreen") {
            pwr = Math.max(1, pwr - 4);
            comps.push({ label: "Fadiga (Manter)", value: -4 });
            fx.push({ kind: "fatigue", icon: "clock", text: "Fadiga -4" });
          }
        }

        p.cash += cGain;
        cashEarned[p.id] += cGain;
        slotCash[p.id][sid] = cGain;
        slotPower[p.id][sid] = pwr;
        slotComps[p.id][sid] = comps;
        slotFx[p.id][sid] = fx;
        prevPwr = pwr;
      });

      // Decrement active contracts
      SLOT_ORDER.forEach((sid) => {
        if (p.schedule[sid].contract_left > 0) p.schedule[sid].contract_left -= 1;
      });
    });

    // 5. Distribute IBOPE across the 5 slots
    const nScale = 0.25 + 0.025 * m.turn;
    const roundTotal = {};
    m.players.forEach((p) => (roundTotal[p.id] = 0));

    const slotsReport = SLOT_ORDER.map((sid) => {
      const cap = SLOTS_BASE[sid].ibope_cap;
      const weights = {};
      let rawSum = 0;
      m.players.forEach((p) => {
        weights[p.id] = slotPower[p.id][sid];
        rawSum += slotPower[p.id][sid];
      });
      const dist = Math.min(cap, Math.round(rawSum * nScale));
      const alloc = allocProportional(weights, dist);

      const playersRow = m.players.map((p) => {
        const pts = alloc[p.id] || 0;
        roundTotal[p.id] += pts;
        const se = p.schedule[sid];
        const card = se.kind === "attraction" && se.card_id ? CARDS[se.card_id] : null;
        const ind = se.kind === "indie" && se.indie_id ? INDIES[se.indie_id] : null;
        return {
          player_id: p.id,
          player_name: p.name,
          broadcaster_id: p.broadcaster_id,
          kind: se.kind,
          show_name: card ? card.name : ind ? ind.name : "Intervalo Comercial",
          card_img: card ? card.img : null,
          card_genre: card ? card.genre : null,
          indie_icon: ind ? ind.icon : null,
          raw_power: slotPower[p.id][sid],
          share_pct: rawSum > 0 ? Math.round((slotPower[p.id][sid] * 100) / rawSum) : 0,
          slot_ibope: pts,
          leader_bonus: 0,
          ibope: pts,
          slot_cash: slotCash[p.id][sid],
          slot_fx: slotFx[p.id][sid],
          components: slotComps[p.id][sid],
        };
      });

      return {
        slot_id: sid,
        slot_name: SLOTS_BASE[sid].name,
        slot_icon: SLOTS_BASE[sid].icon,
        cap,
        distributed: dist,
        tvs_off: Math.max(0, cap - dist),
        raw_sum: rawSum,
        n_scale: Number(nScale.toFixed(3)),
        players: playersRow,
      };
    });

    const playersSummary = m.players.map((p) => {
      p.total_ibope += roundTotal[p.id];
      p.round_history.push(roundTotal[p.id]);
      return {
        player_id: p.id,
        player_name: p.name,
        broadcaster_id: p.broadcaster_id,
        prev_total_ibope: prevIbope[p.id],
        round_ibope: roundTotal[p.id],
        total_ibope: p.total_ibope,
        cash_earned: cashEarned[p.id],
        cash_after: p.cash,
      };
    });

    m.last_resolution = actions;
    m.last_stack_changes = stackChanges;
    m.last_ibope_summary = {
      turn: m.turn,
      total_distributed: slotsReport.reduce((a, s) => a + s.distributed, 0),
      total_cap: 100,
      slots: slotsReport,
      players: playersSummary,
    };
    m.match_log.push({
      turn: m.turn,
      phase: "reveal",
      text: `Rodada ${m.turn} apurada: ${playersSummary.map((x) => `${x.player_name} +${x.round_ibope}`).join(" • ")}`,
    });
    m.phase = "reveal";
  }

  function finishMatch() {
    const m = match;
    const sorted = [...m.players].sort((a, b) => b.total_ibope - a.total_ibope || b.cash - a.cash);
    m.final_standings = sorted.map((p, idx) => {
      const avg = Math.round(p.total_ibope / 3);
      return {
        rank: idx + 1,
        player_id: p.id,
        name: p.name,
        broadcaster: BROADCASTERS[p.broadcaster_id],
        total: p.total_ibope,
        total_ibope: p.total_ibope,
        score: p.total_ibope,
        avg_ibope: avg,
        last_round_ibope: p.round_history[p.round_history.length - 1] ?? 0,
        cash: p.cash,
        cash_left: p.cash,
        round_history: [...p.round_history],
        schedule: serializeSchedule(p),
        headline: idx === 0 ? "LÍDER ABSOLUTO DE AUDIÊNCIA!" : "EMISSORA EM ASCENSÃO NO IBOPE!",
      };
    });
    m.phase = "finished";
  }

  function dispatch(payload) {
    if (!match) return { ok: false, error: "Tutorial não iniciado." };
    const m = match;
    const me = m.players[0];
    const type = payload.type;
    const data = payload.payload || {};

    if (type === "play_again") {
      return { ok: true, state: start(me.name) };
    }

    if (type === "discard_card") {
      const cid = Number(data.card_id);
      if (me.hand.includes(cid)) {
        const card = CARDS[cid];
        me.hand = me.hand.filter((x) => x !== cid);
        m.stacks[card.genre] = Math.min(12, m.stacks[card.genre] + 1);
        if (!me.discarded_genres.includes(card.genre)) me.discarded_genres.push(card.genre);
        return { ok: true, state: buildPublicState() };
      }
      return { ok: false, error: "Carta não encontrada." };
    }

    if ((type === "submit_draft" || type === "draft") && m.phase === "draft") {
      const g = data.genre;
      // Gentle guidance on R1 and R2 so the tutorial story stays consistent!
      if (m.turn === 1 && !coachMuted && g !== "infantil") {
        return {
          ok: false,
          error: "Dica do Tutorial: toque em Humor & Infantil (que está em Alta!) para continuar o exemplo.",
        };
      }
      if (m.turn === 2 && !coachMuted && g !== "jornalismo") {
        return {
          ok: false,
          error: "Dica do Tutorial: toque em Jornalismo (que acabou de subir com o Plantão!) para continuar.",
        };
      }

      let drawnId = null;
      if (m.turn === 1) drawnId = 9; // Mionzinho
      else if (m.turn === 2) drawnId = 13; // William Bonner
      else drawnId = R3_DRAFT_BY_GENRE[g] || 44;

      if (!me.hand.includes(drawnId)) me.hand.push(drawnId);
      m.stacks[g] = Math.max(0, m.stacks[g] - 1);
      me.discarded_genres = [];
      m.last_draft = {
        turn: m.turn,
        player_id: me.id,
        genre: g,
        card_id: drawnId,
        card_name: CARDS[drawnId].name,
        is_intern: false,
      };
      m.phase = "action";
      return { ok: true, state: buildPublicState() };
    }

    if ((type === "submit_action" || type === "submit_turn") && m.phase === "action") {
      if (m.turn === 1 && !coachMuted) {
        if (data.action !== "play" || Number(data.card_id) !== 83 || data.slot_id !== "horario_nobre") {
          return {
            ok: false,
            error: "Dica do Tutorial: escale Fábio Assunção em 21:00 (Horário Nobre) para ver a sinergia com a Globo!",
          };
        }
      }
      if (m.turn === 2 && !coachMuted) {
        if (data.action !== "play" || Number(data.card_id) !== 9) {
          return {
            ok: false,
            error: "Dica do Tutorial: escale o Mionzinho (custa só 2!) para ativar o Combo de +14 IBOPE com o Marcos Mion do rival!",
          };
        }
      }
      resolveRound(data);
      return { ok: true, state: buildPublicState() };
    }

    if (type === "ack_reveal" && m.phase === "reveal") {
      if (m.turn >= 3) {
        finishMatch();
      } else {
        m.turn += 1;
        m.phase = "draft";
        m.last_draft = null;
        const ev = EVENTS_BY_TURN[m.turn] || null;
        m.current_event = ev;
        if (ev?.stack_deltas) {
          Object.entries(ev.stack_deltas).forEach(([gid, delta]) => {
            m.stacks[gid] = Math.max(0, Math.min(12, (m.stacks[gid] || 0) + delta));
          });
        }
        if (ev?.cash_all) {
          m.players.forEach((p) => (p.cash += ev.cash_all));
        }
      }
      return { ok: true, state: buildPublicState() };
    }

    return { ok: true, state: buildPublicState() };
  }

  // ---------------- Interactive Spotlight Coach UI ----------------
  function clearTargetPulse() {
    document.querySelectorAll(".coach-target-pulse").forEach((el) => el.classList.remove("coach-target-pulse"));
  }

  function applyMobileTopOffset(dock) {
    const isMobile = window.innerWidth < 900;
    if (!isMobile || !dock || dock.classList.contains("hidden")) {
      document.body.classList.remove("has-coach-top");
      document.documentElement.style.setProperty("--coach-top-offset", "0px");
      return;
    }
    document.body.classList.add("has-coach-top");
    requestAnimationFrame(() => {
      const h = Math.ceil(dock.getBoundingClientRect().height || 0);
      document.documentElement.style.setProperty("--coach-top-offset", `${h}px`);
    });
  }

  function clearInlineSlots() {
    ["reveal-coach-slot", "card-modal-coach-slot", "finished-coach-slot"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.add("hidden");
        el.innerHTML = "";
      }
    });
  }

  function hideCoach() {
    clearTargetPulse();
    clearInlineSlots();
    const dock = document.getElementById("tutorial-coach-dock");
    if (dock) dock.classList.add("hidden");
    document.body.classList.remove("has-coach-top");
    document.documentElement.style.setProperty("--coach-top-offset", "0px");
  }

  function getActiveStep(g) {
    if (!match || !g || !g.is_tutorial || coachMuted) return null;

    // Pause coach while Event Splash is open so player reads & taps it cleanly
    const splash = document.getElementById("phase-splash");
    if (splash && !splash.classList.contains("hidden")) return null;

    const modalOpen = !document.getElementById("card-modal")?.classList.contains("hidden");
    const rentOpen = !document.getElementById("rent-modal")?.classList.contains("hidden");
    const infoOpen = !document.getElementById("info-modal")?.classList.contains("hidden");
    if (rentOpen || infoOpen) return null;

    if (g.phase === "finished") {
      return {
        id: "done",
        stepLabel: "TUTORIAL CONCLUÍDO",
        title: "Você já sabe programar sua emissora!",
        body: "Em 3 rodadas você aprendeu Demanda, Grade, Combos de mesa, Eventos e Trunfo. Pronto para uma partida completa de 10 rodadas?",
        target: null,
        inlineSlot: window.innerWidth < 900 ? "finished-coach-slot" : null,
        pos: "bottom-left",
        isFinish: true,
      };
    }

    if (g.phase === "reveal") {
      if (g.turn === 1) {
        return {
          id: "r1_reveal",
          stepLabel: "RODADA 1 • NO AR!",
          title: "Veja sua primeira audiência!",
          body: "O IBOPE é disputado horário por horário. Fábio Assunção somou +9 do Horário Nobre +7 da Globo — e seus 4 comerciais renderam +4 de caixa! Quando terminar de ver, toque em <strong>PRÓXIMA RODADA</strong> lá embaixo.",
          target: null,
          inlineSlot: "reveal-coach-slot",
          compact: true,
        };
      }
      if (g.turn === 2) {
        return {
          id: "r2_reveal",
          stepLabel: "RODADA 2 • COMBO NO AR!",
          title: "Combo entre emissoras ativado!",
          body: "Mionzinho disparou +14 IBOPE porque o rival tem Marcos Mion no ar! E veja o Bot Silvio: ele alugou 06:00 (cadeado) para fazer caixa.",
          target: null,
          inlineSlot: "reveal-coach-slot",
          compact: true,
        };
      }
      return {
        id: "r3_reveal",
        stepLabel: "RODADA 3 • APURAÇÃO FINAL",
        title: "Hora da verdade no IBOPE!",
        body: "No Especial de Fim de Ano os combos valem o dobro! Acompanhe a última apuração e toque em <strong>VER RESULTADO FINAL</strong>.",
        target: null,
        inlineSlot: "reveal-coach-slot",
        compact: true,
      };
    }

    // ROUND 1
    if (g.turn === 1 && g.phase === "draft") {
      if (!coachAckStep.has("r1_intro")) {
        return {
          id: "r1_intro",
          stepLabel: "PASSO 1 / 8 • SUA GRADE",
          title: "Bem-vindo à sua Emissora!",
          body: "Você começa só com <strong>5 Intervalos Comerciais</strong>: eles dão dinheiro verde toda rodada, mas quase zero IBOPE. Seu objetivo é substituir comerciais por atrações para liderar o <strong>IBOPE</strong>!",
          target: ".zone-my-board",
          pos: "bottom",
          ackBtn: "ENTENDI →",
        };
      }
      return {
        id: "r1_draft",
        stepLabel: "PASSO 2 / 8 • DEMANDA DO PÚBLICO",
        title: "Contrate 1 carta grátis num baralho em Alta!",
        body: "As barrinhas mostram o que o público quer assistir. Quanto mais cheio o baralho, maior o IBOPE daquele gênero! Toque em <strong>Humor &amp; Infantil</strong> (Alta) para contratar grátis.",
        target: '#demand-stacks [data-genre="infantil"]',
        pos: "bottom",
        actionHint: "Toque no baralho de Humor destacado acima",
      };
    }

    if (g.turn === 1 && g.phase === "action") {
      if (modalOpen) {
        return {
          id: "r1_play_modal",
          stepLabel: "PASSO 4 / 8 • BÔNUS DE HORÁRIO",
          title: "Por que Fábio Assunção brilha às 21:00?",
          body: "A faixa <strong>azul-escura</strong> (bônus de horário) dá <strong>+9 IBOPE</strong> no Horário Nobre (21:00) ou Madrugada — e a sua <strong>Globo</strong> ainda soma <strong>+7</strong> às 21:00! Toque em <strong>21:00</strong> e confirme.",
          target: '#slot-picker [data-slot-id="horario_nobre"]',
          inlineSlot: "card-modal-coach-slot",
          compact: true,
        };
      }
      return {
        id: "r1_play_card",
        stepLabel: "PASSO 3 / 8 • SUA MÃO",
        title: "Escolha sua primeira atração",
        body: "Canto <strong>verde</strong> = custo; canto <strong>vermelho</strong> = audiência base; faixa colorida = poder especial. Toque em <strong>Fábio Assunção</strong> (a faixa azul-escura indica bônus de horário)!",
        target: '#hand-carousel .tv-card[data-card-id="83"]',
        pos: "top",
        actionHint: "Toque na carta Fábio Assunção destacada abaixo",
      };
    }

    // ROUND 2
    if (g.turn === 2 && g.phase === "draft") {
      if (!coachAckStep.has("r2_rivals")) {
        return {
          id: "r2_rivals",
          stepLabel: "PASSO 5 / 8 • OLHO NOS RIVAIS",
          title: "Combo funciona até com rivais!",
          body: "Olhe lá em cima: o <strong>Bot Faustão</strong> colocou <strong>Marcos Mion</strong> no ar — justamente o parceiro do <strong>Mionzinho</strong> que você acabou de contratar! E o Plantão da Globo aqueceu <strong>Jornalismo</strong>.",
          target: "#rivals-table-row",
          pos: "bottom",
          ackBtn: "ENTENDI →",
        };
      }
      return {
        id: "r2_draft",
        stepLabel: "PASSO 6 / 8 • APROVEITE O EVENTO",
        title: "Contrate de Jornalismo (em Alta!)",
        body: "O evento <strong>Plantão da Globo</strong> encheu o baralho de <strong>Jornalismo</strong>. Toque nele para contratar um reforço grátis antes de jogar!",
        target: '#demand-stacks [data-genre="jornalismo"]',
        pos: "bottom",
        actionHint: "Toque no baralho de Jornalismo destacado acima",
      };
    }

    if (g.turn === 2 && g.phase === "action") {
      if (modalOpen) {
        return {
          id: "r2_play_modal",
          stepLabel: "PASSO 7 / 8 • COMBO DE +14!",
          title: "Escale Mionzinho em 13:00 ou 19:00",
          body: "Mionzinho custa só <strong>2 dinheiro</strong> (sobra caixa!) e tem C.E. <strong>12</strong> — então entra em 13:00 ou 19:00 e dispara <strong>+14 IBOPE</strong> com o Marcos Mion do rival!",
          target: '#slot-picker [data-slot-id="tarde"]',
          inlineSlot: "card-modal-coach-slot",
          compact: true,
        };
      }
      return {
        id: "r2_play_card",
        stepLabel: "PASSO 7 / 8 • HORA DO COMBO",
        title: "Toque em Mionzinho (faixa roxa)",
        body: "A faixa <strong>roxa</strong> indica habilidade de <strong>Parceiro</strong>. Como Marcos Mion já está no ar, Mionzinho vai render muito gastando quase nada!",
        target: '#hand-carousel .tv-card[data-card-id="9"]',
        pos: "top",
        actionHint: "Toque em Mionzinho destacado abaixo",
      };
    }

    // ROUND 3
    if (g.turn === 3 && g.phase === "draft") {
      if (!coachAckStep.has("r3_grid")) {
        return {
          id: "r3_grid",
          stepLabel: "PASSO 8 / 8 • NA GRADE VS. ESTREIA",
          title: "Sua grade mostra o que continua valendo",
          body: "Veja em <strong>Sua Grade</strong>: Mionzinho e Fábio Assunção mostram a faixa colorida porque disparam <strong>toda rodada</strong>. Já cartas de <strong>Estreia</strong> (faixa azul-clara, como Pedro Bial) só disparam quando entram.",
          target: "#my-schedule",
          pos: "bottom",
          ackBtn: "CONTRATAR LIVRE →",
        };
      }
      return {
        id: "r3_draft",
        stepLabel: "RODADA FINAL • CONTRATAÇÃO LIVRE",
        title: "Escolha qualquer baralho!",
        body: "Agora você manda! Toque em <strong>qualquer um dos 5 baralhos</strong> acima para contratar sua última carta grátis.",
        target: "#demand-stacks",
        pos: "bottom",
        actionHint: "Escolha o baralho que preferir",
      };
    }

    if (g.turn === 3 && g.phase === "action") {
      if (modalOpen) return null; // Free play inside modal!
      return {
        id: "r3_free",
        stepLabel: "RODADA FINAL • JOGADA LIVRE + TRUNFO",
        title: "Ative seu Trunfo e feche com chave de ouro!",
        body: "Toque no botão roxo <strong>Trunfo</strong> (1x/jogo) para dar +3 num baralho e +6 nas suas atrações daquele gênero — depois escale qualquer carta da mão (dica: <strong>William Bonner</strong> ou <strong>Pedro Bial</strong>) ou teste <strong>Alugar</strong>!",
        target: g.me?.trump_used ? "#hand-carousel" : "#btn-trump-toggle",
        pos: "top",
        compact: true,
      };
    }

    return null;
  }

  function handleCoachActionClick(ev) {
    const btn = ev.target.closest("[data-coach-act]");
    if (!btn) return;
    const act = btn.dataset.coachAct;
    if (act === "toggle-collapse") {
      coachCollapsed = !coachCollapsed;
      if (lastCoachGame) syncCoach(lastCoachGame);
    } else if (act === "ack") {
      coachAckStep.add(btn.dataset.stepId);
      if (window._ceTutorialResync) window._ceTutorialResync();
    } else if (act === "exit" || act === "go-home") {
      coachMuted = true;
      hideCoach();
      if (window._ceExitTutorialToHome) window._ceExitTutorialToHome();
    } else if (act === "replay") {
      if (window._ceStartTutorialMatch) window._ceStartTutorialMatch();
    }
  }

  function syncCoach(g) {
    lastCoachGame = g;
    const dock = document.getElementById("tutorial-coach-dock");
    if (!dock) return;

    const step = getActiveStep(g);
    clearTargetPulse();
    clearInlineSlots();
    if (!step) {
      hideCoach();
      return;
    }

    const isMobile = window.innerWidth < 900;
    if (dock.dataset.stepId !== step.id) {
      coachCollapsed = false;
      dock.dataset.stepId = step.id;
    }

    const targetEl = step.target ? document.querySelector(step.target) : null;
    if (targetEl) {
      targetEl.classList.add("coach-target-pulse");
      if (!isMobile) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      }
    }

    const actionsHtml = step.isFinish
      ? `
        <div class="coach-actions">
          <button type="button" class="btn btn-brass btn-sm" data-coach-act="go-home">JOGAR PARTIDA REAL</button>
          <button type="button" class="btn btn-outline btn-xs" data-coach-act="replay">REPETIR TUTORIAL</button>
        </div>
      `
      : step.ackBtn
      ? `
        <div class="coach-actions">
          <button type="button" class="btn btn-brass btn-sm" data-coach-act="ack" data-step-id="${step.id}">${step.ackBtn}</button>
          <button type="button" class="btn btn-outline btn-xs" data-coach-act="exit">SAIR</button>
        </div>
      `
      : `
        <div class="coach-actions">
          ${step.actionHint ? `<span class="coach-hint">${step.actionHint}</span>` : `<span></span>`}
          <button type="button" class="btn btn-outline btn-xs" data-coach-act="exit">SAIR</button>
        </div>
      `;

    const inlineEl = step.inlineSlot ? document.getElementById(step.inlineSlot) : null;

    if (inlineEl) {
      dock.classList.add("hidden");
      document.body.classList.remove("has-coach-top");
      document.documentElement.style.setProperty("--coach-top-offset", "0px");

      inlineEl.classList.remove("hidden");
      inlineEl.innerHTML = `
        <div class="coach-card coach-card-inline">
          <div class="coach-head-row">
            <div class="coach-kicker">${step.stepLabel}</div>
            ${step.isFinish ? "" : `<button type="button" class="btn btn-outline btn-xs" data-coach-act="exit">SAIR</button>`}
          </div>
          <div class="coach-title">${step.title}</div>
          <div class="coach-body">${step.body}</div>
          ${step.isFinish ? actionsHtml : ""}
        </div>
      `;
      if (!inlineEl.dataset.coachBound) {
        inlineEl.dataset.coachBound = "1";
        inlineEl.addEventListener("click", handleCoachActionClick);
      }
      return;
    }

    dock.classList.remove("hidden");
    dock.classList.toggle("pos-top", isMobile || step.pos === "top");
    dock.classList.toggle("pos-bottom", !isMobile && step.pos === "bottom");
    dock.classList.toggle("pos-bottom-left", !isMobile && step.pos === "bottom-left");
    dock.classList.toggle("is-compact", Boolean(step.compact));
    dock.classList.toggle("is-collapsed", isMobile && coachCollapsed);

    const toggleBtn = isMobile
      ? `<button type="button" class="coach-min-btn" data-coach-act="toggle-collapse" aria-label="Recolher dica">${coachCollapsed ? "+" : "−"}</button>`
      : "";

    dock.innerHTML = `
      <div class="coach-card">
        <div class="coach-head-row">
          <div class="coach-kicker">${step.stepLabel}</div>
          <div class="coach-head-tools">${toggleBtn}</div>
        </div>
        <div class="coach-title">${step.title}</div>
        ${
          isMobile && coachCollapsed
            ? ""
            : `<div class="coach-body">${step.body}</div>${actionsHtml}`
        }
      </div>
    `;

    applyMobileTopOffset(dock);

    if (!coachListenersBound) {
      coachListenersBound = true;
      dock.addEventListener("click", handleCoachActionClick);
      window.addEventListener("resize", () => {
        if (match && lastCoachGame && !coachMuted) syncCoach(lastCoachGame);
      });
    }
  }

  function isActive() {
    return Boolean(match);
  }

  function stop() {
    match = null;
    coachAckStep = new Set();
    coachMuted = false;
    hideCoach();
  }

  window.CETutorialMatch = {
    start,
    dispatch,
    syncCoach,
    hideCoach,
    isActive,
    stop,
  };
})();
