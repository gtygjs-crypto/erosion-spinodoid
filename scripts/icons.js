import { generate } from "../src/core/field.js";
import { initial, shapes } from "../src/core/config.js";
import { writeFileSync } from "node:fs";
for (let shape = 0; shape < 4; shape++) {
  const { position, normal } = generate({ ...initial, shape, erosion: 0 }, 65);
  const dots = [];
  for (let i = 0; i < position.length; i += 9) {
    const x = position[i],
      y = position[i + 1],
      z = position[i + 2];
    if (normal[i + 2] + normal[i + 1] * 0.45 < 0) continue;
    dots.push([
      x - z * 0.24,
      -y + z * 0.39,
      Math.max(0.15, 0.45 + 0.5 * normal[i + 1] - 0.35 * normal[i]),
    ]);
  }
  const s = Math.min(
    68 / Math.max(...dots.map((d) => Math.abs(d[0]))),
    38 / Math.max(...dots.map((d) => Math.abs(d[1]))),
  );
  writeFileSync(
    "public/" + shapes[shape] + ".svg",
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-75 -45 150 90">' +
      [0.2, 0.4, 0.6, 0.8, 1]
        .map(
          (a, k) =>
            '<path stroke="white" stroke-width="1.5" opacity="' +
            a +
            '" d="' +
            dots
              .filter((d) => Math.min(4, Math.floor(d[2] * 5)) === k)
              .map(
                ([x, y]) =>
                  "M" + Math.round(s * x) + " " + Math.round(s * y) + "h1",
              )
              .join("") +
            '"/>',
        )
        .join("") +
      "</svg>",
  );
}
