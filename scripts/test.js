import { generate } from "../src/core/field.js";
import { initial } from "../src/core/config.js";
import assert from "node:assert/strict";
let tests = 0;
function test(p, res = 80) {
  const result = generate({ ...initial, ...p }, res),
    s = result.stats;
  assert.equal(
    s.boundary + s.nonmanifold + s.flips,
    0,
    JSON.stringify({ p, s }),
  );
  assert.ok(
    s.faces > 0 &&
      result.position.every(Number.isFinite) &&
      result.normal.every(Number.isFinite),
  );
  tests++;
  return result;
}
for (const shape of [0, 1, 2, 3])
  for (const seed of [26841, 583, 998147])
    for (const bias of [0, 50, 100])
      for (const erosion of [0, 25, 50, 75, 100])
        test({ shape, seed, bias, erosion, field: seed === 583 ? 1 : 2 });
for (let shape = 0; shape < 4; shape++)
  for (const solid of [25, 85])
    test({
      shape,
      solid,
      width: 0.6,
      height: 1.8,
      depth: 0.6,
      erosion: 100,
      wall: 0,
      link: 100,
      side: 100,
      reach: 100,
      base: 0,
      scale: 38,
      fault: 100,
      noise: 100,
    });
assert.deepEqual(test({}).position, test({}).position);
for (const erosion of [0, 25, 50, 75, 100])
  console.log(erosion, test({ erosion }, 144).stats);
import { recipes } from "../src/core/config.js";
for (let shape = 0; shape < 4; shape++)
  for (const recipe of recipes) test({ shape, ...recipe });
for (const erosion of [15, 40, 65, 90])
  for (const solid of [25, 50, 85]) test({ erosion, solid });
console.log("PASS", tests);
for (let shape = 0; shape < 4; shape++) {
  const uncut = test({ shape, erosion: 0 });
  assert.ok(Math.max(...uncut.mask) < 0.1);
  const local = test({ shape, linked: false, coverage: 18, erosion: 72 });
  const wide = test({ shape, linked: false, coverage: 78, erosion: 72 });
  assert.ok(wide.stats.solid < local.stats.solid);
  test({ shape, specimen: 35, erosion: 90 });
}
console.log("V3 PASS", tests);
