import { initial, names, shapes } from "./core/config.js";
import { materials, preset } from "./material.js";
export const defaults = {
  ...initial,
  spot: 0,

  waterOn: true,
  waterPower: 68,
  waterSize: 49,
  waterSpeed: 42,
  waterAngle: 45,
  softLight: 51,
  ...preset(6),
  env: 1,
  view: 0,
  style: 0,
  zoom: 46,
  dof: 5,
  focus: 100,
  key: 95,
  fill: 37,
  rim: 85,
  temp: 6400,
  light: "#ffffff",
  sun: 284,
  alt: 53,
  exposure: 98,
  shadow: 62,
  ao: 82,
  bloom: 4,
  spin: false,
  orbitSpeed: 23,
  float: 43,
  floatSpeed: 42,
  parallax: 37,
  inertia: 45,
  stars: 57,
  debris: 33,
  speed: 43,
  autoScan: false,
  scanColor: "#ff5229",
  scanSpeed: 44,
  band: 32,
  strength: 78,
  interval: 7,
  scanAxis: 0,
  spacing: 32,
  cutAxis: 1,
  cut: 38,
  cutAngle: 0,
  cutEl: 34,
  reverse: false,
  cap: true,
  edge: true,
  lens: true,
  lensSize: 176,
  quality: innerWidth < 760 ? 144 : 224,
  stats: false,
};
export const $ = (s) => document.querySelector(s);
const controls = {
  specimen: "标本尺度 Scale 35 100",
  linked: "尺度联动 Link",
  coverage: "侵蚀覆盖 Coverage 4 100",
  regions: "侵蚀区域 Regions 1 3 1 -",
  elongation: "曲面拉伸 Stretch",
  core: "内核颜色 Core",
  coreMetal: "内核金属度 Metalness",
  coreRough: "内核粗糙度 Roughness",
  transition: "材质过渡 Transition",
  brush: "拉丝尺度 Scale",
  pore: "孔径差异 Variation",
  thin: "薄壁程度 Thin",
  contrast: "壁厚差异 Walls",
  pierce: "穿透倾向 Perforation",
  secondary: "次级侵蚀 Secondary",
  uneven: "深度差异 Depth",
  bridge: "岩桥保护 Bridge",
  preserve: "保留岩面 Surface",
  warp: "空间扭曲 Warp",
  flow: "拉丝强度 Anisotropy",
  polish: "孔壁抛光 Polish",
  flowAngle: "拉丝方向 Angle 0 360 1 °",
  waterOn: "水波焦散 Caustics",
  waterPower: "焦散强度 Intensity",
  waterSize: "光纹尺度 Scale",
  waterSpeed: "流速 Speed",
  waterAngle: "投射角度 Angle 0 360 1 °",
  softLight: "光影柔度 Softness",
  width: "宽度 Width .6 1.8 .01 ×",
  height: "高度 Height .5 1.8 .01 ×",
  depth: "纵深 Depth .6 1.6 .01 ×",
  sharp: "棱角锐度 Sharpness",
  noise: "岩面起伏 Relief",
  fault: "断层 Fault",
  offset: "轮廓偏移 Offset",
  scale: "孔隙尺度 Wavelength 26 160 1 u",
  erosion: "侵蚀程度 Erosion",
  bias: "方向偏向 Anisotropy",
  seed: "随机种子 Seed 1 999999 1 -",
  cone: "波向范围 Cone 0 90 1 °",
  az: "方位角 Azimuth 0 360 1 °",
  el: "俯仰角 Elevation -90 90 1 °",
  solid: "实体占比目标 Solid 25 85",
  multi: "多尺度混合 Blend",
  random: "局部随机性 Variance",
  wall: "穴壁厚度 Wall",
  reach: "侵蚀深度 Depth",
  cluster: "孔隙聚集 Cluster",
  ratio: "大孔权重 Ratio",
  top: "上表面权重 Top",
  side: "侧面权重 Side",
  base: "底部保护 Base",
  link: "贯通倾向 Channel",
  smooth: "孔壁圆滑度 Fillet",
  location: "侵蚀位置 Drift",
  color: "基础颜色 Color",
  metal: "金属度 Metalness",
  rough: "粗糙度 Roughness",
  reflect: "环境反射 Reflection 0 200",
  grain: "颗粒尺度 Grain",
  grit: "颗粒强度 Intensity",
  bump: "法线强度 Bump",
  variation: "矿物色差 Mineral",
  layers: "层理 Strata",
  coat: "孔内金属覆盖 Coating",
  glow: "自发光 Emission",
  emission: "发光颜色 Tint",
  key: "主光 Key 0 200",
  fill: "环境补光 Fill 0 200",
  rim: "轮廓光 Rim 0 200",
  temp: "色温 Temperature 2500 9500 100 K",
  light: "主光颜色 Color",
  sun: "光源方位 Azimuth 0 360 1 °",
  alt: "高度角 Altitude 0 90 1 °",
  exposure: "曝光 Exposure 10 200",
  shadow: "阴影柔和度 Softness",
  ao: "环境遮蔽 Occlusion",
  bloom: "辉光 Bloom",
  spin: "自动环绕 Orbit",
  orbitSpeed: "环绕速度 Speed",
  float: "漂浮幅度 Amplitude",
  floatSpeed: "漂浮速度 Float",
  parallax: "鼠标视差 Parallax",
  inertia: "惯性 Inertia",
  stars: "星尘数量 Stars",
  debris: "碎石数量 Debris 0 48 1 -",
  speed: "碎石速度 Speed",
  autoScan: "自动扫描 Auto",
  scanColor: "光束颜色 Beam",
  scanSpeed: "扫描速度 Speed",
  band: "扫描宽度 Width",
  strength: "扫描强度 Intensity",
  interval: "扫描间隔 Interval 0 30 1 s",
  spacing: "等高线间距 Spacing 6 120 1 u",
  cut: "剖切深度 Section",
  cutAngle: "剖面方位 Azimuth 0 360 1 °",
  cutEl: "剖面倾角 Elevation -90 90 1 °",
  reverse: "反转方向 Reverse",
  cap: "剖面填充 Fill",
  edge: "边缘高亮 Edge",
  lens: "局部检测框 Lens",
  lensSize: "检测框宽度 Size 96 320 1 px",
  zoom: "微距距离 Distance 14 88",
  focus: "焦点 Focus 35 180",
  dof: "景深强度 DOF",
  stats: "技术信息 Statistics",
};
const menus = {
  weather: [
    "风化组织",
    [
      "浅层 · Shallow",
      "蜂窝 · Tafoni",
      "岩桥 · Bridge",
      "薄壁 · Membrane",
      "深腔 · Cavern",
    ],
  ],
  spot: ["微距取景", ["孔腔", "穴壁", "岩脊", "孔缘", "颗粒"]],
  field: ["组织类型", ["各向同性", "层片", "柱状"]],
  material: ["材质", materials.map((m) => m[0])],
  scanAxis: ["扫描方向", ["Y", "X", "Z"]],
  style: [
    "结构显示",
    ["实体材质", "网格线框", "点云", "等高线", "法线", "深度", "截面"],
  ],
  cutAxis: ["剖切轴", ["X", "Y", "Z", "自由角度"]],
  quality: [
    "成像精度",
    ["预览 · 88", "标准 · 144", "均衡 · 168", "高清 · 224", "极致 · 256"],
    [88, 144, 168, 224, 256],
  ],
};
export function sanitize(input) {
  const result = { ...defaults };
  for (const [k, v] of Object.entries(input)) {
    if (!Object.hasOwn(defaults, k) || typeof v !== typeof defaults[k])
      continue;
    if (typeof v === "string") {
      if (/^#[0-9a-f]{6}$/i.test(v)) result[k] = v;
      continue;
    }
    if (typeof v === "boolean") {
      result[k] = v;
      continue;
    }
    if (!Number.isFinite(v)) continue;
    if (menus[k]) {
      if ((menus[k][2] || menus[k][1].map((_, i) => i)).includes(v))
        result[k] = v;
      continue;
    }
    const [, , min = 0, max = 100, step = 1] = (controls[k] || "").split(" ");
    result[k] = Math.min(
      { env: 2, view: 3, shape: 3 }[k] ?? +max,
      Math.max(+min, +step === 1 ? Math.round(v) : v),
    );
  }
  result.env = input.env === 2 || input.env === "gallery" ? 2 : 1;
  return result;
}
const hints = {
  scale: "基础波长，100 u 对应一个模型单位",
  wall: "改变局部阈值，厚度与贯通程度相互影响",
  link: "提高侵蚀区孔道相接的概率",
  location: "沿方位方向移动侵蚀区域",
  solid: "基础场目标，底部保护会改变最终占比",
  bias: "零偏向时波向均匀分布",
  az: "风向为随机场与侵蚀的艺术映射",
  seed: "相同种子保留同一组随机波",
};
export function widgets(p, tab, fixed) {
  function row(k) {
    if (menus[k]) {
      const [name, opts, values] = menus[k];
      return `<label class="line">${name}<select data-k="${k}">${opts.map((v, i) => `<option value="${values?.[i] ?? i}" ${p[k] === (values?.[i] ?? i) ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
    }
    const [label, en, min = 0, max = 100, step = 1, unit = "%"] =
      controls[k].split(" ");
    const name = `<span>${label} <small>${en}</small></span>`;
    const attr = `data-k="${k}" aria-label="${label}" title="${hints[k] || label + " · 双击复位"}"`;
    if (typeof p[k] === "boolean")
      return `<label class="line">${name}<input ${attr} type="checkbox" ${p[k] ? "checked" : ""}></label>`;
    if (typeof p[k] === "string")
      return `<label class="line">${name}<input ${attr} type="color" value="${p[k]}"></label>`;
    const input = `${attr} min="${min}" max="${max}" step="${step}" value="${p[k]}"`;
    return `<div class="slider"><div class="line">${name}<div class="value"><input type="number" ${input}>${unit === "-" ? "" : unit}${k === "seed" ? '<button id="shuffle" title="换一组随机波"><i data-lucide="shuffle"></i></button>' : ""}</div></div>${k === "seed" ? "" : `<input type="range" ${input}>`}</div>`;
  }
  const rows = (keys) => keys.split(" ").filter(Boolean).map(row).join("");
  const group = (name, keys, extra = "") =>
    `<details><summary>${name}</summary>${extra}${rows(keys)}</details>`;
  const dial = (a, b) =>
    `<div class="dial" data-axis="${a}" data-alt="${b}"><i></i></div>`;
  const section =
    rows("cutAxis cut reverse cap edge") +
    (p.cutAxis === 3 ? rows("cutAngle cutEl") : "");
  const scan = rows("scanAxis scanColor scanSpeed band strength interval");
  const stats =
    rows("stats") + '<pre id="stats"></pre><small id="runtime"></small>';
  const selector = `<div class="sub">岩体形态 <small>FORM</small></div><div class="shapes">${names.map((v, i) => `<button data-shape="${i}" class="${i === p.shape ? "on" : ""}"><img src="./${shapes[i]}.svg">${v}</button>`).join("")}</div>`;
  return [
    fixed
      ? '<p>已载入固定 GLB，仅支持外观与观察调整。</p><button id="back">返回参数实验</button>'
      : selector +
        rows("weather coverage scale bias seed") +
        group(
          "侵蚀分布 · Regions",
          "specimen linked regions cluster preserve elongation",
          "<p>联动时小标本覆盖更广，孔径更细。手动修改覆盖会取消联动。</p>",
        ) +
        group(
          "外部轮廓 · Form",
          "width height depth sharp noise fault offset",
        ) +
        group(
          "随机场 · Field",
          "field cone solid multi random az el",
          
            "<p>方向参数映射波向与侵蚀区域。各向同性下方向偏向为零。</p>",
        ) +
        group(
          "风化侵蚀 · Erosion",
          "wall reach ratio top side base link smooth location",
          "<p>壁厚与贯通倾向共同影响局部阈值。</p>",
        ) +
        group(
          "孔隙组织 · Porosity",
          "pore contrast thin pierce secondary uneven bridge warp",
        ) +
        rows("quality") +
        stats,
    (p.env === 2 ? '<button id="original">原始材质 · Original</button>' : "") +
      rows("material color metal rough reflect grain grit bump") +
      group(
        "内核 · Brushed Core",
        "core coreMetal coreRough coat flow brush flowAngle polish transition",
      ) +
      group("表面 · Surface", "variation layers glow emission"),
    dial("sun", "alt") +
      rows("sun alt key fill rim light temp exposure shadow ao bloom") +
      (p.env === 2
        ? rows("waterOn waterPower waterSize waterSpeed waterAngle softLight")
        : ""),

    rows("spin orbitSpeed") +
      (p.env === 1
        ? rows("float floatSpeed parallax inertia stars debris speed")
        : "") +
      scan,
    (p.view === 2
      ? section +
        '<div class="line"><button id="near">放大 ＋</button><button id="far">缩小 −</button><button id="uncut">完整岩体</button></div>'
      : p.view === 1
        ? rows("spot zoom focus dof")
        : p.view === 3
          ? rows("style") +
            (p.style === 6
              ? section
              : rows("spacing lens lensSize") +
                "<p>单击固定或释放检测框</p>" +
                scan)
          : "<p>通过下方工具栏进入微距、剖析或扫描。</p>") + stats,
  ][tab];
}
export function sync(p, stats) {
  document.querySelectorAll("#scroll [data-k]").forEach((el) => {
    const k = el.dataset.k;
    if (el.type === "checkbox") el.checked = p[k];
    else if (document.activeElement !== el || el.type !== "number")
      el.value = p[k];
    if (el.type === "range")
      el.style.setProperty(
        "--v",
        (100 * (p[k] - el.min)) / (el.max - el.min) + "%",
      );
  });
  for (const d of document.querySelectorAll(".dial")) {
    const a = (p[d.dataset.axis] * Math.PI) / 180,
      r = (46 * (1 - p[d.dataset.alt] / 90)) / (d.dataset.alt === "el" ? 2 : 1);
    d.firstChild.style.cssText = `left:${50 + r * Math.sin(a)}%;top:${50 - r * Math.cos(a)}%`;
  }
  if ($("#stats"))
    $("#stats").textContent =
      p.stats && stats
        ? `采样   ${stats.grid}
顶点   ${stats.vertices}   三角面  ${stats.faces}
分离前实体分量 ${stats.components}
开口边 ${stats.boundary}  非流形边 ${stats.nonmanifold}
绕序异常 ${stats.flips}  生成 ${stats.ms} ms
基础场 ${stats.raw.toFixed(2)}%  岩体 ${stats.solid.toFixed(2)}%`
        : "";
}
