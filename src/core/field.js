import { paint } from "./brush.js";
import { initial, random } from "./config.js";
import { extract } from "./mesh.js";
const { sin, cos, sqrt, PI, max, min, abs } = Math;
const clamp = (x) => min(1, max(0, x));
const rad = PI / 180;
let cache = {},
  baseCache = {};
function sample(p, n, h) {
  const key = JSON.stringify([
    p.seed,
    p.shape,
    p.elongation,
    p.field,
    p.scale,
    p.bias,
    p.cone,
    p.az,
    p.el,
    p.multi,
    p.ratio,
    p.random,
    p.pore,
    p.secondary,
    n,
    h,
  ]);
  if (cache.key === key) return cache.waves;
  const [nx, ny, nz] = n,
    rand = random(p.seed),
    waves = new Float32Array(nx * ny * nz);
  const a = p.az * rad,
    b = p.el * rad;
  const dirs = [];
  const weights = [
    1,
    p.multi * 0.0077 * (0.42 + p.pore * 0.01) * (1.5 - p.ratio * 0.01),
    p.multi * 0.0031 * (0.44 + p.secondary * 0.01) * (1.5 - p.ratio * 0.01),
  ];
  const norm = Math.hypot(...weights);
  for (let band = 0; band < 3; band++) {
    const count = [32, 12, 8][band],
      gain = (weights[band] * sqrt(2 / count)) / norm;
    for (let w = 0; w < count; w++) {
      const u = rand(),
        t = rand() * 2 * PI,
        phase = rand() * 2 * PI,
        sign = rand() < 0.5 ? -1 : 1;
      const cone = p.cone * rad;
      const aim = p.field === 1 ? 1 - u * (1 - cos(cone)) : u * sin(cone);
      const q = p.field ? p.bias * 0.01 : 0;
      const z = sign * (u + (aim - u) * q),
        r = sqrt(max(0, 1 - z * z)),
        x = r * cos(t),
        y = r * sin(t);
      const k =
        (2 * PI) /
        max(
          h * 6,
          p.scale *
            0.01 *
            [1, 0.48, 0.245][band] *
            (1 + (rand() - 0.5) * p.random * 0.006),
        );
      // Shear each wave coherently along the ridge. Changing slope through
      // depth twists pore throats without adding high-frequency displacement.
      const stream = clamp((p.elongation - 36) / 64);
      const stretch = p.elongation * 0.005 + 0.21 * stream;
      const dx =
          k *
          h *
          (p.shape === 1 ? 1 : 1 - stretch) *
          (x * cos(a) + (z * cos(b) - y * sin(b)) * sin(a)),
        dy =
          k * h * (p.shape === 1 ? 1 - stretch : 1) * (y * cos(b) + z * sin(b)),
        dz = k * h * (-x * sin(a) + (z * cos(b) - y * sin(b)) * cos(a));

      dirs.push(
        x * cos(a) + (z * cos(b) - y * sin(b)) * sin(a),
        y * cos(b) + z * sin(b),
        -x * sin(a) + (z * cos(b) - y * sin(b)) * cos(a),
      );
      let ptr = 0;
      for (let l = 0; l < nz; l++) {
        const depth = (l - (nz - 1) / 2) * h;
        const slope =
          stream * ([0.32, -0.12, 0.07, 0.24][p.shape] + 0.18 * sin(depth * 4));
        const stepX = p.shape === 1 ? dx : dx - slope * dy;
        const stepY = p.shape === 1 ? dy - slope * dx : dy;
        const c = cos(stepX),
          s = sin(stepX);
        for (let j = 0; j < ny; j++) {
          const angle =
            phase -
            ((nx - 1) * stepX) / 2 +
            (j - (ny - 1) / 2) * stepY +
            (l - (nz - 1) / 2) * dz;
          let re = cos(angle) * gain,
            im = sin(angle) * gain;
          for (let i = 0; i < nx; i++) {
            waves[ptr++] += re;
            const next = re * c - im * s;
            im = im * c + re * s;
            re = next;
          }
        }
      }
    }
  }
  cache = { key, waves, dirs };
  return waves;
}
export function generate(p, res = p.quality) {
  const start = performance.now();
  const small = clamp((100 - p.specimen) / 65);
  const coverage = (p.linked ? 26 + 49 * small : p.coverage) * 0.01;
  const scale = p.specimen * 0.01;
  p = {
    ...p,
    scale: p.scale * (p.linked ? 1 - 0.54 * small : 1),
    multi: p.multi * (1 - p.smooth * 0.004),
  };
  const spread = 0.22 + 1.34 * coverage + 0.62 * coverage ** 3;
  const cx = (p.location - 50) * 0.014 + 0.12 * sin(p.seed);
  const skew = 0.06 * cos(p.seed);
  const [sx, sy, sz] = [
    [1.62, 0.99, 1.14],
    [0.74, 1.84, 0.82],
    [1.95, 0.78, 0.98],
    [1.07, 1.18, 0.97],
  ][p.shape].map((v, i) => v * [p.width, p.height, p.depth][i]);
  const h = (2.38 * max(sx, sy, sz)) / (res - 1);
  const n = [sx, sy, sz].map((v) => Math.ceil((2.23 * v) / h) + 6);
  const [nx, ny, nz] = n,
    plane = nx * ny;
  const waves = sample(p, n, h),
    field = new Float32Array(waves.length),
    skin = new Float32Array(waves.length);
  const key = JSON.stringify({
    ...Object.fromEntries(Object.keys(initial).map((k) => [k, p[k]])),
    erosion: 0,
    wall: 0,
    link: 0,
    solid: 0,
    smooth: 0,
    quality: res,
  });
  let histogram = new Uint32Array(4096);
  let total = 0,
    ptr = 0;
  const E = p.erosion * 0.01,
    fall = p.reach * 0.01,
    phase = p.seed % 71,
    angle = p.az * rad;
  const softness = 0.006 + 0.078 * (1 - p.sharp * 0.01);
  if (baseCache.key === key) {
    field.set(baseCache.f);
    skin.set(baseCache.s);
    total = baseCache.total;
    histogram = baseCache.histogram;
  } else {
    for (let l = 0; l < nz; l++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++, ptr++) {
          let x = ((i - (nx - 1) / 2) * h) / sx,
            y = ((j - (ny - 1) / 2) * h) / sy,
            z = ((l - (nz - 1) / 2) * h) / sz;
          const edge = max(abs(x), abs(y), abs(z)) - 1;
          if (edge > 0.095) {
            skin[ptr] = field[ptr] = 0.15;
            continue;
          }
          const split = sin(10 * y + 1.4 * x + 0.73 * z);
          x +=
            (p.offset - 40) * 0.002 * y +
            p.fault * 0.0015 * Math.tanh(6 * split);
          const crag =
            p.noise *
            0.00051 *
            (sin(6 * x + 3 * y + phase) * sin(7 * z - 5 * y) +
              0.5 * sin(11 * x - 8 * z + 5 * y) +
              0.26 * cos(19 * z + 13 * x + 17 * y) +
              0.11 * sin(33 * x - 29 * y) * cos(24 * z));
          const side = max(
            abs(x + 0.12 * z) - 0.96,
            abs(z - 0.13 * x + 0.09 * y) - 0.94,
            0.79 * abs(x) + 0.73 * abs(z) - 1.12,
            edge,
          );
          const bottom = max(
            -y - 0.84,
            0.58 * abs(z) - 0.85 * y - 0.99,
            0.73 * abs(x) - 0.75 * y - 1.05,
          );
          let roof = min(
            0.39 + 0.84 * x - 0.15 * z,
            1.06 - 0.22 * x - 0.21 * z,
            1.09 + 0.57 * z,
            0.99 - 0.08 * x,
          );
          let flank = max(
            side,
            0.59 * y + 0.74 * z - 0.85,
            x + 0.28 * y - 1.02,
          );
          if (p.shape === 1) {
            const fissure =
              0.15 *
              Math.exp(-17 * abs(x + 0.27 - 0.13 * y + 0.04 * sin(9 * y)));
            roof = min(
              0.99 + 0.61 * (x - 0.25) - 0.22 * z,
              1.36 - 1.4 * x + 0.17 * z,
              1.2 + 0.92 * z,
            );
            flank = max(
              side,
              abs(x - 0.18 * y) - 0.77 + 0.18 * y,
              abs(z + 0.13 * y) - 0.82 + 0.19 * y,
              0.7 * x + 0.8 * z + 0.34 * y - 0.87,
              z + 0.24 * y + fissure - 0.79,
            );
          }
          if (p.shape === 2) {
            const seam = y - 0.21 * x + 0.13 * z,
              step =
                Math.tanh(23 * (seam + 0.24)) +
                0.62 * Math.tanh(30 * (seam - 0.31 + 0.13 * x));
            roof = min(
              0.66 -
                0.26 * x +
                0.18 * z +
                0.14 * Math.tanh(21 * (x + 0.22 * z)),
              1.13 + 0.84 * x,
              1.21 - 0.76 * x,
            );
            flank = max(
              edge,
              abs(x + 0.085 * step) - 0.84,
              abs(z - 0.1 * step + 0.14 * x) -
                0.76 +
                0.12 * Math.exp(-17 * abs(seam + 0.24)),
              abs(x - 0.32 * z) - 0.95,
            );
          }
          if (p.shape === 3) {
            roof = min(
              1.19 - 0.96 * x + 0.32 * z,
              0.82 + 0.64 * x - 0.51 * z,
              0.98 + 0.69 * z + 0.2 * x,
            );
            flank = max(
              side,
              abs(x - 0.35 * z + 0.24 * y) - 0.84,
              0.85 * z - 0.49 * y - 0.82,
              0.86 * x + 0.65 * z - 0.43 * y - 0.98,
              -x - 0.52 * z + 0.46 * y - 0.88,
            );
          }
          roof += skew * x;
          const d = y - roof,
            wall = max(flank, bottom);
          const outer =
            max(d, wall) +
            max(0, softness - abs(d - wall)) ** 2 / (4 * softness) +
            crag;
          skin[ptr] = outer;
          if (outer <= 0) {
            histogram[min(4095, max(0, 2048 + Math.floor(waves[ptr] * 400)))]++;
            total++;
          }
          const up = clamp(0.57 + 3 * (d - wall)),
            height = clamp((y + 0.84) / 1.66);
          const local =
            sin(3.9 * x + phase + 2 * z) * cos(3 * z - 1.7 * y) +
            0.48 * sin(5 * z - 2.5 * x + phase);
          const drift =
            (x * sin(angle) + z * cos(angle)) * (p.location - 50) * 0.018;
          const island = sin(6 * x + 3 * z + phase) * cos(5 * z - 4 * y);
          const ring =
            sin(13 * x - 8 * z + phase + local) * cos(11 * y + 7 * z);
          const shift =
            clamp(0.5 + p.warp * 0.0048 * sin(5 * z + 2 * y + phase)) - 0.5;
          const j2 =
            ptr + (shift < 0 ? -1 : 1) * Math.min(3, Math.floor(0.055 / h));
          const bend = waves[ptr] + abs(shift) * (waves[j2] - waves[ptr]);
          const band = Math.exp(-2 * bend * bend);
          const variation =
            local * p.contrast * 0.006 + island * p.uneven * 0.008;
          const mask = up * p.top * 0.01 + (1 - up) * p.side * 0.01;
          // Distances shape the support of the wave field only.
          const X = x - cx + 0.055 * local,
            Y = y + 0.05 * island,
            Z = z + 0.055 * local;
          let zone;
          if (p.shape === 0)
            zone =
              ((X + 0.04) / 1.24) ** 2 +
              ((Y - 0.31 - 0.38 * X) / 0.86) ** 2 +
              ((Z - 0.65) / 1.16) ** 2;
          if (p.shape === 1)
            zone =
              ((X + 0.34 - 0.13 * Y) / 0.75) ** 2 +
              ((Y - 0.08) / 1.58) ** 2 +
              ((Z - 0.61) / 0.92) ** 2;
          if (p.shape === 2)
            zone =
              ((X + 0.14) / 1.53) ** 2 +
              ((Y - 0.21 * X + 0.13 * Z + 0.18) / 0.69) ** 2 +
              ((Z - 0.67) / 1.16) ** 2;
          if (p.shape === 3)
            zone =
              ((X + 0.35) / 0.97) ** 2 +
              ((Y - 0.24 + 0.48 * X) / 1.12) ** 2 +
              ((Z - 0.58) / 1.14) ** 2;
          if (p.regions > 1)
            zone = min(
              zone,
              ((X - 0.71) / 0.69) ** 2 +
                ((Y - 0.34) / 0.8) ** 2 +
                ((Z - 0.32) / 0.81) ** 2,
            );
          if (p.regions > 2)
            zone = min(
              zone,
              ((X + 0.42) / 0.78) ** 2 +
                ((Y - 0.36) / 0.86) ** 2 +
                ((Z + 0.52) / 0.94) ** 2,
            );
          const dist = sqrt(zone) + 0.065 * island - 0.045 * local;
          const penalty =
            max(0, dist / spread - 0.62) *
            (1.6 + p.cluster * 0.024 + p.preserve * 0.012);
          field[ptr] =
            penalty +
            max(0, -outer) * (0.95 / (fall + 0.22)) +
            clamp((0.27 - height) * 4) *
              p.base *
              0.019 *
              (1 - 0.68 * coverage) +
            drift * 0.34 +
            (waves[ptr] - bend) +
            variation * 0.57 +
            band *
              (p.bridge * 0.005 -
                p.thin * 0.007 -
                0.006 * p.pierce * max(0, ring)) +
            (0.72 - mask) * 0.46 -
            0.29 -
            0.25 * coverage +
            (p.linked ? 0.96 * small : 0);
        }
    if (res <= 192)
      baseCache = { key, f: field.slice(), s: skin.slice(), total, histogram };
  }
  let sum = 0,
    tau = 0;
  for (let i = 0; i < 4096; i++) {
    sum += histogram[i];
    if (sum >= total * p.solid * 0.01) {
      tau = (i - 2048) / 400;
      break;
    }
  }
  const brush = paint(p.strokes, n, h);
  const info = p.inspect
    ? {
        dirs: cache.dirs,
        n,
        h: h * scale,
        skin: skin.slice(),
        waves: waves.slice(),
        auto: field.slice(),
        manual: new Float32Array(field.length),
        combined: new Float32Array(field.length),
      }
    : null;
  let raw = 0;
  for (let i = 0; i < field.length; i++) {
    if (skin[i] <= 0 && waves[i] <= tau) raw++;
    let threshold =
      tau +
      field[i] * (1.5 - 0.78 * E) +
      (1 - E) ** 3 * 3.7 +
      0.77 -
      2.25 * E +
      (p.wall - 50) * 0.013 -
      (p.link - 50) * 0.009 * E;
    if (brush) {
      const m = brush.delta[i],
        g = brush.guard[i];
      threshold += E * ((m < 0 ? -9 : -4.8) * m * (1 - g) + 10 * g);
      if (info) info.manual[i] = m * (1 - g) - g;
    }
    if (info) info.combined[i] = threshold;
    const cut =
      p.inspect || E === 0 ? -10 : (waves[i] - threshold) * p.scale * 0.0011;
    const k = 0.006 + p.smooth * 0.00067;
    field[i] =
      max(skin[i], cut) + max(0, k - abs(skin[i] - cut)) ** 2 / (4 * k);
    if (Math.abs(field[i]) < 0.00001) field[i] = 0.00001;
  }
  // Seal sampling boundary and retain largest face-connected solid.
  const queue = new Int32Array(field.length),
    labels = new Uint32Array(field.length);
  let tag = 0,
    best = 0,
    size = 0;
  const offsets = [-1, 1, -nx, nx, -plane, plane];
  for (let id = 0; id < field.length; id++) {
    if (field[id] >= 0 || labels[id]) continue;
    labels[id] = ++tag;
    queue[0] = id;
    let end = 1;
    for (let j = 0; j < end; j++)
      for (const offset of offsets) {
        const next = queue[j] + offset;
        if (!labels[next] && field[next] < 0) {
          labels[next] = tag;
          queue[end++] = next;
        }
      }
    if (end > size) {
      size = end;
      best = tag;
    }
  }
  if (!size) throw Error("实体过少，请增加实体占比");
  for (let i = 0; i < field.length; i++)
    if (labels[i] && labels[i] !== best) field[i] = abs(field[i]);
  const data = extract(field, skin, n, h * scale, p.preview, p.smooth);
  if (info) data.info = info;
  data.stats = {
    ...data.stats,
    components: tag,
    grid: n.join(" × "),
    solid: (100 * size) / total,
    raw: (100 * raw) / total,
    ms: Math.round(performance.now() - start),
  };
  return data;
}
