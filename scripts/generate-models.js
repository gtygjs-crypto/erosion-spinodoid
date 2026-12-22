import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { generate } from "../src/core/field.js";
import { initial, shapes } from "../src/core/config.js";
const recipes = process.argv[2]
  ? JSON.parse(readFileSync(process.argv[2], "utf8"))
  : shapes.map((_, shape) => ({ shape }));
mkdirSync("output", { recursive: true });
for (const [id, recipe] of (Array.isArray(recipes)
  ? recipes
  : [recipes]
).entries()) {
  const p = { ...initial, ...(recipe.p || recipe) };
  const resolution = Number(process.argv[3] || p.quality);
  if (!Number.isInteger(resolution) || resolution < 48 || resolution > 384)
    throw Error("分辨率 48–384");
  const { position, index, stats, mask } = generate(p, resolution);
  const base = "output/" + id + "-" + shapes[p.shape] + "-" + p.seed;
  const header = Buffer.from(`ply
format binary_little_endian 1.0
element vertex ${position.length / 3}
property float x
property float y
property float z
element face ${index.length / 3}
property list uchar uint vertex_indices
end_header
`);
  const faces = Buffer.alloc((index.length / 3) * 13);
  for (let i = 0; i < index.length; i += 3) {
    const offset = (13 * i) / 3;
    faces[offset] = 3;
    for (let j = 0; j < 3; j++)
      faces.writeUInt32LE(index[i + j], offset + 1 + j * 4);
  }
  writeFileSync(
    base + ".ply",
    Buffer.concat([header, Buffer.from(position.buffer), faces]),
  );
  writeFileSync(
    base + ".json",
    JSON.stringify({ version: "3.2.0", p, resolution, stats }, null, 2),
  );
  writeFileSync(base + ".cavity", Buffer.from(mask.buffer));
  console.log(base, stats.faces);
}
