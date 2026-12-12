const test = require("node:test");
const assert = require("node:assert/strict");
const { parseBackup, mergeBackup, sanitizeStored } = require("../model.js");
const incident = { id: "i1", title: "API outage", service: "api", summary: "", severity: "high", status: "investigating", startedAt: "2025-01-01T00:00:00Z", updatedAt: "2025-01-01T00:00:00Z", resolvedAt: "" };
const event = { id: "e1", incidentId: "i1", type: "observation", note: "Latency increased", createdAt: "2025-01-01T00:01:00Z" };

test("accepts a valid full backup and a single-incident export", () => {
  assert.equal(parseBackup({ version: 1, incidents: [incident], events: [event] }).events.length, 1);
  assert.equal(parseBackup({ version: 1, incident, events: [event] }).incidents.length, 1);
});
test("rejects unknown versions, invalid rows, duplicate IDs, and orphan events", () => {
  assert.throws(() => parseBackup({ version: 2, incidents: [], events: [] }));
  assert.throws(() => parseBackup({ version: 1, incidents: [incident], events: [{ ...event, incidentId: "missing" }] }));
  assert.throws(() => parseBackup({ version: 1, incidents: [incident, incident], events: [] }));
  assert.throws(() => parseBackup({ version: 1, incidents: [{ ...incident, startedAt: "2025-02-31T00:00:00Z" }], events: [] }));
});
test("merges idempotently and refuses conflicting IDs without mutating current data", () => {
  const incoming = parseBackup({ version: 1, incidents: [incident], events: [event] });
  const current = { version: 1, incidents: [], events: [] };
  assert.equal(mergeBackup(current, incoming).incidents.length, 1);
  assert.equal(mergeBackup(mergeBackup(current, incoming), incoming).events.length, 1);
  assert.throws(() => mergeBackup({ ...current, incidents: [{ ...incident, title: "Different" }] }, incoming), /ID conflict/);
  assert.equal(current.incidents.length, 0);
});
test("sanitizes malformed persisted data and drops orphan events", () => {
  assert.deepEqual(sanitizeStored({ version: 1, incidents: [incident], events: [{ ...event, incidentId: "missing" }] }).events, []);
});
