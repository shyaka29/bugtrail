const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");

test("all local assets referenced by the page exist", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => match[1]);
  for (const ref of refs.filter((item) => item && !item.startsWith("#") && !/^[a-z]+:/i.test(item))) {
    assert.equal(fs.existsSync(path.join(root, ref)), true, `Missing page asset: ${ref}`);
  }
});
