// The exam presets data (src/_data/examUploads.js, 12 Dec 2026): every entry complete, sizes sane, sources real.
// The numbers themselves come from each notice; this keeps a typo from slipping through.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { READ, sources, presets, cm } = require("../../src/_data/examUploads.js");

test("exam presets: read date, unique ids, a known source each", () => {
  assert.match(READ, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Set(presets.map((p) => p.id)).size, presets.length);
  for (const p of presets) assert.ok(sources[p.source], p.id);
  for (const s of Object.values(sources)) assert.match(s.url, /^https:\/\//);
});

test("exam presets: sizes and KB ranges make sense", () => {
  for (const p of presets) {
    assert.ok(Number.isInteger(p.width) && Number.isInteger(p.height) && p.width > 0 && p.height > 0, p.id);
    assert.ok(p.minKB > 0 && p.minKB < p.maxKB, p.id);
    assert.ok(["cover", "contain"].includes(p.fit), p.id);
    assert.equal(p.fit === "cover", p.kind === "photo", p.id);
    assert.match(p.file, /^[a-z]+\.jpg$/, p.id);
    assert.ok(p.rule.length > 20, p.id);
  }
});

test("exam presets: the figures as each notice prints them", () => {
  const by = Object.fromEntries(presets.map((p) => [p.id, p]));
  assert.deepEqual([by["ibps-photo"].width, by["ibps-photo"].height, by["ibps-photo"].minKB, by["ibps-photo"].maxKB], [200, 230, 20, 50]);
  assert.deepEqual([by["ibps-signature"].width, by["ibps-signature"].height, by["ibps-signature"].minKB, by["ibps-signature"].maxKB], [140, 60, 10, 20]);
  assert.deepEqual([by["rrb-signature"].minKB, by["rrb-signature"].maxKB], [30, 49]);
  assert.ok(by["rrb-signature"].width >= 140 && by["rrb-signature"].height >= 60);
  assert.deepEqual([by["ssc-signature"].minKB, by["ssc-signature"].maxKB], [10, 20]);
  assert.deepEqual([by["upsc-photo"].minKB, by["upsc-photo"].maxKB, by["upsc-signature"].minKB, by["upsc-signature"].maxKB], [20, 200, 20, 100]);
  assert.ok(by["upsc-signature"].width >= 350 && by["upsc-signature"].width <= 500 && !by["upsc-signature"].grow);
  assert.deepEqual([by["tgpsc-photo"].minKB, by["tgpsc-photo"].maxKB, by["tgpsc-signature"].minKB, by["tgpsc-signature"].maxKB], [100, 200, 20, 30]);
  assert.equal(cm(2.54), 200);
});

test("exam presets: no dash characters or semicolons in the words", () => {
  const bad = presets.filter((p) => /[–—;]/.test(p.rule + (p.note || "") + p.item)).map((p) => p.id);
  assert.deepEqual(bad, []);
});
