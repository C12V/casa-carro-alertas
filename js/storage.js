(function (global) {
  "use strict";

  const STORAGE_KEY = "casa_carro_alertas_v1";
  const MAX_IMPORT_BYTES = 512 * 1024;
  const VALID_CATEGORIES = new Set(["carro", "casa", "garantias", "pets"]);
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  function defaultState() {
    return {
      odometro: 48200,
      items: global.AlertasPresets.createDefaultItems(),
      history: []
    };
  }

  function sanitizeItem(raw) {
    if (!raw || typeof raw !== "object") {
      return null;
    }
    const titulo = String(raw.titulo || "").trim().slice(0, 80);
    if (!titulo) {
      return null;
    }
    const categoria = VALID_CATEGORIES.has(raw.categoria) ? raw.categoria : "casa";
    const dueDate = typeof raw.dueDate === "string" && DATE_RE.test(raw.dueDate) ? raw.dueDate : "";
    const dueKmRaw = raw.dueKm !== null && raw.dueKm !== undefined && raw.dueKm !== "" ? Number(raw.dueKm) : null;
    const dueKm = categoria === "carro" && Number.isFinite(dueKmRaw) && dueKmRaw >= 0 ? Math.round(dueKmRaw) : null;
    const obs = String(raw.obs || "").trim().slice(0, 160);
    const id = String(raw.id || "item-" + Date.now() + "-" + Math.floor(Math.random() * 10000));
    return { id, titulo, categoria, dueDate, dueKm, obs };
  }

  function sanitizeHistoryEntry(raw) {
    if (!raw || typeof raw !== "object") {
      return null;
    }
    const titulo = String(raw.titulo || "").trim().slice(0, 80);
    if (!titulo) {
      return null;
    }
    const categoria = VALID_CATEGORIES.has(raw.categoria) ? raw.categoria : "casa";
    const data = typeof raw.data === "string" && DATE_RE.test(raw.data) ? raw.data : global.AlertasPresets.addDaysIso(0);
    const custo = Number.isFinite(Number(raw.custo)) && Number(raw.custo) >= 0 ? Number(raw.custo) : 0;
    const obs = String(raw.obs || "").trim().slice(0, 160);
    const id = String(raw.id || "hist-" + Date.now() + "-" + Math.floor(Math.random() * 10000));
    return { id, titulo, categoria, data, custo, obs };
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return defaultState();
    }
    const odometroNum = Number(raw.odometro);
    const odometro = Number.isFinite(odometroNum) && odometroNum >= 0 ? Math.round(odometroNum) : 0;
    const items = Array.isArray(raw.items) ? raw.items.map(sanitizeItem).filter(Boolean).slice(0, 300) : [];
    const history = Array.isArray(raw.history) ? raw.history.map(sanitizeHistoryEntry).filter(Boolean).slice(0, 500) : [];
    return { odometro, items, history };
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return defaultState();
      }
      return sanitizeState(JSON.parse(raw));
    } catch (_) {
      return defaultState();
    }
  }

  function saveState(state) {
    const clean = sanitizeState(state);
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }

  function parseImportedJson(text) {
    if (typeof text !== "string" || text.length > MAX_IMPORT_BYTES) {
      throw new Error("Arquivo inválido ou maior que 512 KB.");
    }
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.items)) {
      throw new Error("Estrutura do backup JSON inválida.");
    }
    return saveState(parsed);
  }

  function computeUrgency(item, odometro, todayDate) {
    const now = todayDate || new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    let daysLeft = null;
    let kmLeft = null;

    if (item.dueDate) {
      const parts = item.dueDate.split("-").map(Number);
      const target = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
      daysLeft = Math.round((target - todayStart) / 86400000);
    }

    if (item.categoria === "carro" && typeof item.dueKm === "number") {
      kmLeft = item.dueKm - odometro;
    }

    const lateByDate = daysLeft !== null && daysLeft < 0;
    const lateByKm = kmLeft !== null && kmLeft <= 0;
    if (lateByDate || lateByKm) {
      return { level: "late", label: "Vencido", daysLeft, kmLeft };
    }

    const warnByDate = daysLeft !== null && daysLeft <= 30;
    const warnByKm = kmLeft !== null && kmLeft <= 1000;
    if (warnByDate || warnByKm) {
      return { level: "warn", label: "Próximo", daysLeft, kmLeft };
    }

    return { level: "ok", label: "Em dia", daysLeft, kmLeft };
  }

  global.AlertasStorage = {
    STORAGE_KEY,
    MAX_IMPORT_BYTES,
    loadState,
    saveState,
    sanitizeItem,
    parseImportedJson,
    computeUrgency
  };
})(window);
