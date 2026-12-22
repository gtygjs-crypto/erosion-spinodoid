// Marching cubes: connect crossings on each face. In a checkerboard
// keep negative corners separate, matching the 6-neighbour flood fill.
export function extract(field, skin, [nx, ny, nz], step, fast, smooth) {
  const plane = nx * ny,
    offsets = [0, 1, nx + 1, nx, plane, plane + 1, plane + nx + 1, plane + nx];
  const edges = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
  const faces = [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [0, 9, 4, 8],
    [1, 10, 5, 9],
    [2, 11, 6, 10],
    [3, 8, 7, 11],
  ];
  const table = Array.from({ length: 256 }, (_, mask) => {
    const neg = (i) => Boolean(mask & (1 << i));
    const adjacent = edges.map(() => []);
    function connect(a, b) {
      adjacent[a].push(b);
      adjacent[b].push(a);
    }
    for (const face of faces) {
      const active = face.filter((i) => neg(edges[i][0]) !== neg(edges[i][1]));
      if (active.length === 2) connect(...active);
      if (active.length === 4)
        face.forEach((a, i) => {
          const b = face[(i + 1) % 4];
          if (neg(edges[a].find((v) => edges[b].includes(v)))) connect(a, b);
        });
    }
    const loops = [],
      used = new Set();
    adjacent.forEach((pair, i) => {
      if (!pair.length || used.has(i)) return;
      let current = i,
        prev = -1;
      const loop = [];
      while (!used.has(current)) {
        loop.push(current);
        used.add(current);
        const next = adjacent[current].find((e) => e !== prev);
        prev = current;
        current = next;
      }
      loops.push(loop);
    });
    return loops;
  });
  const positions = [],
    normals = [],
    indices = [],
    masks = [],
    shared = new Map();
  const coord = (id) => [
    id % nx,
    Math.floor(id / nx) % ny,
    Math.floor(id / plane),
  ];
  const delta = [1, nx, plane];
  function vertex(pos, g, mask) {
    const l = Math.hypot(...g) || 1;
    positions.push(...pos);
    normals.push(...g.map((v) => v / l));
    masks.push(mask);
    return masks.length - 1;
  }
  function crossing(base, e) {
    const [a, b] = edges[e].map((c) => base + offsets[c]);
    const key = Math.min(a, b) * 3 + delta.indexOf(Math.abs(a - b));
    if (shared.has(key)) return shared.get(key);
    const t = Math.max(
      0.004,
      Math.min(0.996, field[a] / (field[a] - field[b])),
    );
    const A = coord(a),
      B = coord(b);
    const pos = A.map(
      (v, i) => (v + t * (B[i] - v) - ([nx, ny, nz][i] - 1) / 2) * step,
    );
    const normal = delta.map(
      (d) =>
        (field[a + d] - field[a - d]) * (1 - t) +
        (field[b + d] - field[b - d]) * t,
    );
    const id = vertex(
      pos,
      normal,
      Math.min(1, Math.max(0, -12 * (skin[a] * (1 - t) + skin[b] * t))),
    );
    shared.set(key, id);
    return id;
  }
  function mean(arr, ids, k) {
    return ids.reduce((s, i) => s + arr[i * 3 + k], 0) / ids.length;
  }
  for (let l = 1; l < nz - 2; l++)
    for (let j = 1; j < ny - 2; j++)
      for (let i = 1; i < nx - 2; i++) {
        const base = i + nx * j + plane * l;
        let mask = 0;
        for (let k = 0; k < 8; k++)
          if (field[base + offsets[k]] < 0) mask |= 1 << k;
        for (const loop of table[mask]) {
          const ids = loop.map((e) => crossing(base, e));
          // Orient the loop using its first crossing edge from solid to air.
          const [a, b] = edges[loop[0]].map((c) => base + offsets[c]);
          const axis = delta.indexOf(Math.abs(a - b)),
            u = (axis + 1) % 3,
            v = (axis + 2) % 3;
          const [o, f, r] = [ids[0] * 3, ids[1] * 3, ids.at(-1) * 3];
          const winding =
            (positions[f + u] - positions[o + u]) *
              (positions[r + v] - positions[o + v]) -
            (positions[f + v] - positions[o + v]) *
              (positions[r + u] - positions[o + u]);
          if (winding * (b - a) * (field[b] - field[a]) < 0) ids.reverse();
          if (ids.length === 3) indices.push(...ids);
          else {
            const center = vertex(
              [0, 1, 2].map((k) => mean(positions, ids, k)),
              [0, 1, 2].map((k) => mean(normals, ids, k)),
              ids.reduce((s, i) => s + masks[i], 0) / ids.length,
            );
            ids.forEach((a, k) =>
              indices.push(a, ids[(k + 1) % ids.length], center),
            );
          }
        }
      }
  // Relax along shared edges, restrain exterior ridges and cap total displacement.
  if (!fast) {
    const start = positions.slice(),
      acc = new Float32Array(start.length),
      degree = new Uint16Array(masks.length);
    for (const strength of [0.46, 0.36, -0.24, 0.31]) {
      acc.fill(0);
      degree.fill(0);
      for (let i = 0; i < indices.length; i++) {
        const a = indices[i],
          b = indices[i % 3 === 2 ? i - 2 : i + 1];
        degree[a]++;
        for (let k = 0; k < 3; k++) acc[3 * a + k] += positions[3 * b + k];
      }
      for (let i = 0; i < masks.length; i++) {
        let a = 3 * i,
          d = degree[i],
          w = strength * (0.28 + (0.45 + 0.007 * smooth) * masks[i]);
        for (let k = a; k < a + 3; k++)
          positions[k] =
            start[k] +
            Math.max(
              -0.42 * step,
              Math.min(
                0.42 * step,
                positions[k] - start[k] + w * (acc[k] / d - positions[k]),
              ),
            );
      }
    }
  }
  const count = masks.length,
    links = new Map();
  for (let i = 0; !fast && i < indices.length; i += 3)
    for (let j = 0; j < 3; j++) {
      const a = indices[i + j],
        b = indices[i + ((j + 1) % 3)],
        key = Math.min(a, b) * count + Math.max(a, b);
      links.set(key, (links.get(key) || 0) + (a < b ? 1 : 1024));
    }
  let boundary = 0,
    nonmanifold = 0,
    flips = 0;
  for (const val of links.values()) {
    const degree = (val % 1024) + Math.floor(val / 1024);
    if (degree === 1) boundary++;
    else if (degree > 2) nonmanifold++;
    else if (val !== 1025) flips++;
  }
  return {
    position: new Float32Array(positions),
    normal: new Float32Array(normals),
    mask: new Float32Array(masks),
    index: new Uint32Array(indices),
    stats: {
      boundary,
      nonmanifold,
      flips,
      vertices: count,
      faces: indices.length / 3,
    },
  };
}
