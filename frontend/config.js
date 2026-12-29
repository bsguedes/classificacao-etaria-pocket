// Classificação Etária Pocket — Frontend Runtime Configuration (Static Hosting & Decoupled API)
(function () {
  const STORAGE_KEY = "ce_pocket_api_base";

  // Set this to your permanent production backend URL when ready (e.g. "https://api.cepocket.com").
  // Leave empty to auto-detect localhost/LAN (:8000) or use ?api=... / in-app server settings.
  const DEFAULT_API_BASE = "";

  function normalizeBase(raw) {
    const val = String(raw || "").trim().replace(/\/+$/, "");
    if (!val) return "";
    if (/^https?:\/\//i.test(val)) return val;
    if (/^(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(val)) {
      return `http://${val}`;
    }
    return `https://${val}`;
  }

  function isLocalOrLanHost(host) {
    return /^(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(host);
  }

  function resolveInitialApiBase() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = normalizeBase(params.get("api"));
    if (fromQuery) {
      try {
        localStorage.setItem(STORAGE_KEY, fromQuery);
      } catch (_) {}
      return { base: fromQuery, source: "query" };
    }

    let fromStorage = "";
    try {
      fromStorage = normalizeBase(localStorage.getItem(STORAGE_KEY));
    } catch (_) {}
    if (fromStorage) {
      return { base: fromStorage, source: "storage" };
    }

    const fromDefault = normalizeBase(window.CE_API_BASE || DEFAULT_API_BASE);
    if (fromDefault) {
      return { base: fromDefault, source: "default" };
    }

    const { protocol, hostname, port, origin } = window.location;
    if (isLocalOrLanHost(hostname)) {
      if (port === "8000" || !port) {
        return { base: origin, source: "same-origin" };
      }
      return { base: `${protocol}//${hostname}:8000`, source: "local-dev" };
    }

    return { base: "", source: "unconfigured" };
  }

  let resolved = resolveInitialApiBase();

  function getApiBase() {
    return resolved.base;
  }

  function getApiSource() {
    return resolved.source;
  }

  function setApiBase(raw) {
    const normalized = normalizeBase(raw);
    try {
      if (normalized) {
        localStorage.setItem(STORAGE_KEY, normalized);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_) {}
    resolved = normalized
      ? { base: normalized, source: "storage" }
      : resolveInitialApiBase();
    return resolved.base;
  }

  function apiUrl(path) {
    const cleanPath = String(path || "").startsWith("/") ? path : `/${path}`;
    const base = getApiBase();
    if (!base) return cleanPath;
    return `${base}${cleanPath}`;
  }

  function wsUrl(path) {
    const cleanPath = String(path || "").startsWith("/") ? path : `/${path}`;
    const base = getApiBase();
    if (base) {
      const wsBase = base.replace(/^https:/i, "wss:").replace(/^http:/i, "ws:");
      return `${wsBase}${cleanPath}`;
    }
    const proto = window.location.protocol === "https:" ? "wss" : "ws";
    return `${proto}://${window.location.host}${cleanPath}`;
  }

  function assetUrl(path) {
    if (!path) return "";
    const str = String(path).trim();
    if (/^(https?:|data:|blob:)/i.test(str)) return str;
    const stripped = str.replace(/^\/?static\//i, "").replace(/^\/+/, "");
    return `./${stripped}`;
  }

  function inviteUrl(roomCode) {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("room", roomCode);
    const base = getApiBase();
    if (base && base !== window.location.origin) {
      url.searchParams.set("api", base);
    }
    return url.toString();
  }

  window.CEConfig = {
    getApiBase,
    getApiSource,
    setApiBase,
    apiUrl,
    wsUrl,
    assetUrl,
    inviteUrl,
    isLocalOrLanHost,
  };
})();
