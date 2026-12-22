export function validate(strokes = []) {
  if (
    !Array.isArray(strokes) ||
    strokes.length > 5000 ||
    strokes.some(
      (s) =>
        !Array.isArray(s) ||
        s.length !== 11 ||
        s.some((v) => !Number.isFinite(v) || Math.abs(v) > 6) ||
        ![1, -1, 2].includes(s[6]) ||
        s.slice(7).some((v) => v <= 0 || v > 1),
    )
  )
    throw Error("笔画格式或范围错误");
  return strokes;
}
export function paint(strokes, n, h) {
  if (!strokes?.length) return;
  const [a, b, c] = n,
    delta = new Float32Array(a * b * c),
    guard = new Float32Array(delta.length);
  for (const [x, y, z, u, v, w, mode, r, force, fall, d] of validate(strokes)) {
    const l = Math.hypot(r, d) / h + 1,
      [X, Y, Z] = [x, y, z].map((q, i) => q / h + (n[i] - 1) / 2);
    for (let k = Math.max(0, Math.floor(Z - l)); k < Math.min(c, Z + l); k++)
      for (let j = Math.max(0, Math.floor(Y - l)); j < Math.min(b, Y + l); j++)
        for (
          let i = Math.max(0, Math.floor(X - l));
          i < Math.min(a, X + l);
          i++
        ) {
          let A = (i - X) * h,
            B = (j - Y) * h,
            C = (k - Z) * h,
            t = -(A * u + B * v + C * w);
          let q =
            Math.max(0, A * A + B * B + C * C - t * t) / (r * r) +
            (t / (t < 0 ? r * 0.62 : d)) ** 2;
          if (q >= 1) continue;
          const id = i + a * (j + b * k),
            weight = force * (1 - q) ** (0.35 + fall * 2);
          if (mode === 2) guard[id] = Math.min(1, guard[id] + weight);
          else delta[id] = Math.max(-1, Math.min(1, delta[id] + mode * weight));
        }
  }
  return { delta, guard };
}
