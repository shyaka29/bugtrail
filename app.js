(() => {
  "use strict";
  const STORAGE_KEY = "bugtrail.data.v1";
  const dialog = document.querySelector("#new-dialog");
  const list = document.querySelector("#incident-list");
  const detail = document.querySelector("#incident-detail");
  let data = loadData();
  let selectedId = data.incidents[0]?.id || null;

  function loadData() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      const incidents = Array.isArray(parsed.incidents) ? parsed.incidents.filter(validIncident) : [];
      const events = Array.isArray(parsed.events) ? parsed.events.filter(validEvent) : [];
      return { version: 1, incidents, events };
    } catch {
      return { version: 1, incidents: [], events: [] };
    }
  }
  function validIncident(item) {
    return item && typeof item.id === "string" && typeof item.title === "string" &&
      ["investigating", "mitigating", "resolved"].includes(item.status) && typeof item.startedAt === "string";
  }
  function validEvent(item) {
    return item && typeof item.id === "string" && typeof item.incidentId === "string" &&
      typeof item.note === "string" && typeof item.createdAt === "string" &&
      ["observation", "action", "decision", "status"].includes(item.type);
  }
  function persist(next = data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      data = next;
      return true;
    } catch {
      window.alert("Could not save. Browser storage may be full or disabled.");
      return false;
    }
  }
  function currentIncident() { return data.incidents.find((item) => item.id === selectedId) || null; }
  function dateTime(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Unknown time" : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
  }
  function formatDuration(startedAt, endedAt = new Date().toISOString()) {
    const ms = Math.max(0, new Date(endedAt) - new Date(startedAt));
    const minutes = Math.floor(ms / 60000);
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return remainder ? `${hours} hr ${remainder} min` : `${hours} hr`;
  }
  function download(filename, content) {
    const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
  function renderList() {
    list.replaceChildren();
    const query = document.querySelector("#incident-search").value.trim().toLocaleLowerCase();
    const filter = document.querySelector("#incident-filter").value;
    const incidents = data.incidents.filter((item) => {
      const matchesText = `${item.title} ${item.service} ${item.summary}`.toLocaleLowerCase().includes(query);
      return matchesText && (filter === "all" || item.status === filter);
    }).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    for (const incident of incidents) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.id = incident.id;
      button.setAttribute("aria-current", String(incident.id === selectedId));
      const title = document.createElement("strong");
      title.textContent = incident.title;
      const meta = document.createElement("span");
      meta.textContent = `${incident.status} · ${dateTime(incident.startedAt)}`;
      button.append(title, meta);
      item.append(button);
      list.append(item);
    }
    document.querySelector("#incident-count").textContent = `${data.incidents.length} recorded`;
    document.querySelector("#list-empty").hidden = incidents.length > 0;
  }
  function renderDetail() {
    const incident = currentIncident();
    document.querySelector("#welcome").hidden = Boolean(incident);
    detail.hidden = !incident;
    if (!incident) return;
    document.querySelector("#detail-title").textContent = incident.title;
    document.querySelector("#incident-meta").textContent = `${incident.service || "Unassigned service"} · ${incident.severity} severity · started ${dateTime(incident.startedAt)}`;
    document.querySelector("#detail-summary").textContent = incident.summary || "No initial summary provided.";
    const statusSelect = document.querySelector("#detail-status");
    statusSelect.value = incident.status;
    const events = data.events.filter((item) => item.incidentId === incident.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    document.querySelector("#event-count").textContent = `${events.length} update${events.length === 1 ? "" : "s"}${incident.status === "resolved" ? ` · duration ${formatDuration(incident.startedAt, incident.resolvedAt || incident.updatedAt)}` : ""}`;
    const timeline = document.querySelector("#timeline");
    timeline.replaceChildren();
    if (!events.length) {
      const empty = document.createElement("li");
      empty.className = "empty-event";
      empty.textContent = "No updates yet. Record the first observation or action below.";
      timeline.append(empty);
    }
    for (const event of events) {
      const row = document.createElement("li");
      const time = document.createElement("time");
      time.dateTime = event.createdAt;
      time.textContent = dateTime(event.createdAt);
      const type = document.createElement("span");
      type.className = "event-type";
      type.textContent = event.type;
      const note = document.createElement("p");
      note.textContent = event.note;
      row.append(time, type, note);
      timeline.append(row);
    }
  }
  function render() { renderList(); renderDetail(); }
  function openDialog() {
    document.querySelector("#new-form").reset();
    dialog.showModal();
    document.querySelector("#new-title-input").focus();
  }
  document.querySelector("#new-incident").addEventListener("click", openDialog);
  document.querySelector("#welcome-new").addEventListener("click", openDialog);
  document.querySelector("#dialog-close").addEventListener("click", () => dialog.close());
  document.querySelector("#new-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const incident = {
      id: crypto.randomUUID(),
      title: document.querySelector("#new-title-input").value.trim(),
      service: document.querySelector("#new-service").value.trim(),
      severity: document.querySelector("#new-severity").value,
      summary: document.querySelector("#new-summary").value.trim(),
      status: "investigating",
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (!incident.title) return;
    const eventItem = { id: crypto.randomUUID(), incidentId: incident.id, type: "status", note: "Incident response started.", createdAt: incident.startedAt };
    if (persist({ ...data, incidents: [...data.incidents, incident], events: [...data.events, eventItem] })) {
      selectedId = incident.id;
      dialog.close();
      render();
      document.querySelector("#update-note").focus();
    }
  });
  list.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-id]");
    if (!button) return;
    selectedId = button.dataset.id;
    render();
  });
  document.querySelector("#update-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const incident = currentIncident();
    const note = document.querySelector("#update-note").value.trim();
    if (!incident || !note) return;
    const eventItem = { id: crypto.randomUUID(), incidentId: incident.id, type: document.querySelector("#update-type").value, note, createdAt: new Date().toISOString() };
    const updated = { ...incident, updatedAt: eventItem.createdAt };
    if (persist({ ...data, incidents: data.incidents.map((item) => item.id === updated.id ? updated : item), events: [...data.events, eventItem] })) {
      document.querySelector("#update-form").reset();
      render();
      document.querySelector("#update-note").focus();
    }
  });
  document.querySelector("#detail-status").addEventListener("change", (event) => {
    const incident = currentIncident();
    if (!incident || incident.status === event.target.value) return;
    const now = new Date().toISOString();
    const nextStatus = event.target.value;
    const updated = { ...incident, status: nextStatus, updatedAt: now, resolvedAt: nextStatus === "resolved" ? now : "" };
    const statusEvent = { id: crypto.randomUUID(), incidentId: incident.id, type: "status", note: `Status changed to ${nextStatus}.`, createdAt: now };
    if (persist({ ...data, incidents: data.incidents.map((item) => item.id === incident.id ? updated : item), events: [...data.events, statusEvent] })) render();
  });
  document.querySelector("#incident-search").addEventListener("input", renderList);
  document.querySelector("#incident-filter").addEventListener("change", renderList);
  document.querySelector("#delete-incident").addEventListener("click", () => {
    const incident = currentIncident();
    if (!incident || !window.confirm(`Delete “${incident.title}” and its timeline? This cannot be undone.`)) return;
    if (persist({
      ...data,
      incidents: data.incidents.filter((item) => item.id !== incident.id),
      events: data.events.filter((item) => item.incidentId !== incident.id),
    })) {
      selectedId = data.incidents[0]?.id || null;
      render();
    }
  });
  document.querySelector("#export-incident").addEventListener("click", () => {
    const incident = currentIncident();
    if (!incident) return;
    const events = data.events.filter((item) => item.incidentId === incident.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    download(`bugtrail-${incident.id}.json`, JSON.stringify({ version: 1, incident, events }, null, 2));
  });
  document.querySelector("#export-all").addEventListener("click", () => download("bugtrail-backup.json", JSON.stringify(data, null, 2)));
  render();
})();
