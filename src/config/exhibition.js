export const assets = { sceneUrl: null, sculptureUrl: null };
export const origin = [0, 0, 0],
  padding = 1.16;
export const pose = { x: 0, y: 0, z: 0, yaw: 0, size: 100 };
export const finishes = {
  matte: ["304 不锈钢 · 哑光", "#b9bec4", 46, 100, 92],
  mirror: ["304 不锈钢 · 镜面", "#e2e5e9", 7.5, 100, 67],
  concrete: ["黑色水泥", "#333436", 89, 2, 40],
  mineral: ["天然矿石", "#887e72", 82, 4, 54],
  composite: ["原始复合材质"],
  original: ["模型原材质"],
};
export function finish(mode) {
  const [, color, rough, metal, reflection] = finishes[mode];
  return color ? { mode, color, rough, metal, reflection } : { mode };
}
export const lights = {
  exposure: 74,
  fill: 65,
  sun: 90,
  tint: "#fff5eb",
  az: 45,
  alt: 45,
  shadow: true,
};
export const defaults = { ...pose, ...finish("matte"), ...lights, wire: false };
