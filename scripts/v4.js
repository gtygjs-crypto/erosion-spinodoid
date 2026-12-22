import { generate } from "../src/core/field.js";
import { initial } from "../src/core/config.js";
import { validate } from "../src/core/brush.js";
import assert from "node:assert/strict";
const run = (p = {}, res = 96) => generate({ ...initial, ...p }, res);
const mark = [0, 0.3, 0.7, 0, 0, 1, 1, 0.52, 0.9, 0.3, 0.6];
const modify = (m) => [...mark.slice(0, 6), m, ...mark.slice(7)];
const a = run(),
  b = run({ strokes: [mark] }),
  c = run({ strokes: [mark, modify(2)] });
assert(b.stats.solid < a.stats.solid);
assert(c.stats.solid > b.stats.solid);
assert.deepEqual(a.position, run({ strokes: [] }).position);
assert.deepEqual(
  run({ erosion: 0 }).position,
  run({ erosion: 0, strokes: [mark] }).position,
);
assert.throws(() => validate([[42]]));
const { dirs } = run({ inspect: true }).info;
for (let i = 0; i < dirs.length; i += 3)
  assert(Math.abs(Math.hypot(...dirs.slice(i, i + 3)) - 1) < 1e-6);
for (let shape = 0; shape < 4; shape++)
  for (let erosion of [20, 68, 100]) {
    let d = run({ shape, erosion, strokes: [mark] });
    assert(d.position.every(Number.isFinite));
    assert.deepEqual(d.index, run({ shape, erosion, strokes: [mark] }).index);
  }
console.log("V4 PASS");
for (const [key, arr] of Object.entries({
  erosion: [0, 20, 40, 60, 80, 100],
  coverage: [15, 55],
  scale: [22, 44],
  bias: [0, 90],
  az: [0, 90],
  elongation: [0, 90],
  strokes: [[], [mark], [mark, modify(-1)], [mark, modify(2)]],
  res: [64, 144, 224],
})) {
  for (const v of arr) {
    const t = run(
      { [key]: v, ...(key === "coverage" ? { linked: false } : {}) },
      key === "res" ? v : 144,
    ).stats;
    console.log(
      key,
      JSON.stringify(v),
      t.solid.toFixed(3),
      t.faces,
      t.ms,
      t.boundary,
      t.nonmanifold,
      t.components,
    );
  }
}
