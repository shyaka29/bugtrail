(() => {
  "use strict";
  const statuses = new Set(["investigating", "mitigating", "resolved"]);
  const severities = new Set(["low", "medium", "high", "critical"]);
  const types = new Set(["observation", "action", "decision", "status"]);
  const validTime = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) return false;
    const parsed = new Date(value);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 19) === value.slice(0, 19);
  };
  function validIncident(value) {
    return Boolean(value && typeof value.id === "string" && value.id.length > 0 && typeof value.title === "string" && value.title.trim().length > 0 && value.title.length <= 100 &&
      typeof value.service === "string" && value.service.length <= 80 && typeof value.summary === "string" && value.summary.length <= 500 &&
      severities.has(value.severity) && statuses.has(value.status) && validTime(value.startedAt) && validTime(value.updatedAt) &&
      (value.resolvedAt === "" || value.resolvedAt == null || validTime(value.resolvedAt)));
  }
  function validEvent(value) {
    return Boolean(value && typeof value.id === "string" && value.id.length > 0 && typeof value.incidentId === "string" &&
      typeof value.note === "string" && value.note.trim().length > 0 && value.note.length <= 1200 && validTime(value.createdAt) && types.has(value.type));
  }
  function uniqueById(rows, validator, label) {
    if (!Array.isArray(rows) || rows.some((row) => !validator(row))) throw new Error(`Backup contains an invalid ${label}.`);
    const map = new Map();
    for (const row of rows) {
      if (map.has(row.id)) throw new Error(`Backup contains duplicate ${label} ID ${row.id}.`);
      map.set(row.id, row);
    }
    return map;
  }
  function parseBackup(payload) {
    if (!payload || typeof payload !== "object" || payload.version !== 1) throw new Error("Expected a BugTrail version 1 JSON backup.");
    const incidents = payload.incidents ?? (payload.incident ? [payload.incident] : null);
    const incidentMap = uniqueById(incidents, validIncident, "incident");
    const eventMap = uniqueById(payload.events, validEvent, "timeline update");
    for (const event of eventMap.values()) if (!incidentMap.has(event.incidentId)) throw new Error(`Update ${event.id} refers to a missing incident.`);
    return { version: 1, incidents: [...incidentMap.values()], events: [...eventMap.values()] };
  }
  function sanitizeStored(payload) {
    if (!payload || payload.version !== 1 || !Array.isArray(payload.incidents) || !Array.isArray(payload.events)) return { version: 1, incidents: [], events: [] };
    const incidents = [];
    const ids = new Set();
    for (const incident of payload.incidents) if (validIncident(incident) && !ids.has(incident.id)) { incidents.push(incident); ids.add(incident.id); }
    const eventIds = new Set();
    const events = payload.events.filter((event) => validEvent(event) && ids.has(event.incidentId) && !eventIds.has(event.id) && eventIds.add(event.id));
    return { version: 1, incidents, events };
  }
  function mergeBackup(current, incoming) {
    const next = { version: 1, incidents: [...current.incidents], events: [...current.events] };
    for (const [key, rows] of [["incidents", incoming.incidents], ["events", incoming.events]]) {
      const existing = new Map(next[key].map((row) => [row.id, row]));
      for (const row of rows) {
        const duplicate = existing.get(row.id);
        if (duplicate && JSON.stringify(duplicate) !== JSON.stringify(row)) throw new Error(`ID conflict while importing ${row.id}; no data was changed.`);
        if (!duplicate) { next[key].push(row); existing.set(row.id, row); }
      }
    }
    return next;
  }
  const model = { validIncident, validEvent, parseBackup, sanitizeStored, mergeBackup };
  if (typeof module !== "undefined" && module.exports) module.exports = model;
  else window.BugTrailModel = model;
})();
