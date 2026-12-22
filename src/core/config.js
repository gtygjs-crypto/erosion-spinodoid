export const shapes = ["RIDGE", "PEAK", "STRATA", "FACET"],
  names = ["斜坡岩", "裂峰岩", "断层岩", "棱晶岩"];
export const initial = {
  shape: 0,
  seed: 998147,
  width: 1,
  height: 1,
  depth: 1,
  sharp: 95,
  noise: 32,
  fault: 12,
  offset: 40,
  field: 2,
  scale: 29,
  bias: 74,
  cone: 17,
  az: 24,
  el: 22,
  solid: 60,
  multi: 21,
  random: 34,
  erosion: 68,
  wall: 59,
  reach: 90,
  cluster: 83,
  coverage: 26,
  regions: 2,
  specimen: 100,
  linked: true,
  elongation: 78,
  ratio: 50,
  top: 90,
  side: 15,
  base: 78,
  link: 50,
  smooth: 70,
  location: 50,
  quality: 224,
  weather: 1,
  pore: 58,
  thin: 40,
  contrast: 54,
  pierce: 52,
  secondary: 56,
  uneven: 45,
  bridge: 54,
  preserve: 78,
  warp: 32,
};
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const recipes = [
  [25, 55, 35, 15, 12, 22, 26, 20, 80, 65, 39, 28],
  [64, 61, 58, 40, 54, 52, 56, 45, 54, 45, 65, 50],
  [78, 78, 60, 52, 60, 73, 52, 66, 70, 38, 49, 78],
  [88, 69, 40, 85, 42, 62, 44, 30, 52, 22, 38, 74],
  [73, 114, 38, 28, 52, 34, 30, 52, 56, 55, 33, 50],
].map((a) =>
  Object.fromEntries(
    "erosion scale pore thin contrast pierce secondary uneven bridge preserve multi link"
      .split(" ")
      .map((k, i) => [k, a[i]]),
  ),
);
