import './landing.css'
import { bindSeries, readyToEnter } from './landing.js'
import { portableMesh } from "./material.js";
import { museum, collect } from "./museum";
import "./style.css";
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  createIcons,
  Layers,
  Maximize,
  SlidersHorizontal,
  RotateCcw,
  Minus,
  Undo2,
  Redo2,
  Download,
  Bookmark,
  Camera,
  Focus,
  EyeOff,
  Pause,
  Play,
  Shuffle,
  Box,
  ScanLine,
  ScanSearch,
  Slice,
  Mouse,
  Move3d,
} from "lucide";
import { recipes, initial, shapes, names } from "./core/config.js";
import { preset } from "./material.js";
import { $, widgets, sync, sanitize, defaults } from "./ui.js";
const icons = () =>
  createIcons({
    icons: {
      Layers,
      Maximize,
      SlidersHorizontal,
      RotateCcw,
      Minus,
      Undo2,
      Redo2,
      Download,
      Bookmark,
      Camera,
      Focus,
      EyeOff,
      Pause,
      Play,
      Shuffle,
      Box,
      ScanLine,
      ScanSearch,
      Slice,
      Mouse,
      Move3d,
    },
  });
let p = { ...defaults },
  tab = 0,
  stats,
  fixed = false,
  noticeTimer,
  worker,
  serial = 0,
  timer,
  waiting = false,
  locked = false;
const history = [],
  future = [],
  panel = $("#scroll"),
  dialog = $("dialog"),
  article = $("article");
const compact = () => innerWidth <= 760;
if (compact()) document.body.classList.add("closed");
function notify(message, stay = false) {
  clearTimeout(noticeTimer);
  $("#notice").textContent = message;
  if (!stay)
    noticeTimer = setTimeout(() => ($("#notice").textContent = ""), 2300);
}
import * as S from "./stage.js";
const buttons = (id, items, fn) => {
  const nav = $(id);
  nav.innerHTML = items.map((v) => `<button>${v}</button>`).join("");
  [...nav.children].forEach((b, i) => (b.onclick = () => fn(i)));
};
const lookKeys = [
  ...Object.keys(preset(6)),
  "key",
  "fill",
  "rim",
  "temp",
  "bloom",
  "exposure",
  "light",
  "sun",
  "alt",
  "ao",
  "shadow",
];
const look = () => Object.fromEntries(lookKeys.map((k) => [k, p[k]]));
function environment(i) {
  if (i === p.env) return;
  record();
  const next = i === 2 ? "galleryLook" : "orbitLook";
  p[i === 2 ? "orbitLook" : "galleryLook"] = look();
  Object.assign(
    p,
    p[next] ??
      (i === 2
        ? { ...preset(2), key: 89, fill: 112, rim: 40, temp: 6500, bloom: 0 }
        : { ...preset(6), key: 95, fill: 37, rim: 85, temp: 6400, bloom: 4 }),
    { env: i },
  );
  render();
}
buttons("#env", ["ORBIT", "GALLERY"], (i) => environment(i + 1));
$("#about").onclick = () =>
  open(
    `<small>EROSION　 /　SPINODOID</small><h2>从宇宙残片到艺术标本</h2><p>From Cosmic Fragment to Sculptural Specimen</p><p>深空中的岩石包裹着一层金属。侵蚀沿裂隙展开，孔壁越薄，藏在岩层下的曲面越清晰。调节随机场，选取你想留住的一刻。进入白盒展厅，让漂浮的残片落地，成为一件数字雕塑。</p><p>As matter recedes, structure emerges. Shape a fragment in orbit, trace its metallic passages and preserve a moment of its transformation in the collection.</p><small>本作以 Spinodoid 三维随机场创作虚构标本，未模拟真实太空风化。</small>`,
  );
buttons("#tabs", ["形态", "材质", "光照", "动态", "分析"], (i) => {
  tab = i;
  render();
});
buttons(
  "#views",
  ["box", "scan-search", "slice", "scan-line"].map(
    (v, i) =>
      `<i data-lucide="${v}"></i>${["整体", "微距", "剖析", "扫描"][i]} <small>${["OVERVIEW", "MACRO", "SECTION", "SCAN"][i]}</small>`,
  ),
  view,
);
function metrics() {
  if (document.querySelector("#line4")) {
    $("#line4").value = p.erosion;
    $("#value4").value = p.erosion;
    $("#line4").style.setProperty("--v", p.erosion + "%");
  }
  $("#metrics").textContent = fixed
    ? "GLB · 固定网格"
    : `SEED  ${String(p.seed).padStart(6, "0")}   /   SOLID  ${stats ? stats.solid.toFixed(1) + "%" : "…"}   /   EROSION  ${p.erosion}%`;
  sync(p, stats);
}
function render(keep = false) {
  const y = panel.scrollTop,
    opened = [...panel.querySelectorAll("details")].map((el) => el.open);
  document.body.dataset.env = p.env;
  $("#title").innerHTML = fixed
    ? "GLB"
    : shapes[p.shape] + " <span>" + names[p.shape] + "</span>";
  for (const [id, value] of [
    ["env", p.env - 1],
    ["tabs", tab],
    ["views", p.view],
  ])
    [...$("#" + id).children].forEach((el, i) =>
      el.setAttribute("aria-pressed", i === value),
    );
  $("#help").innerHTML =
    '<i data-lucide="mouse"></i>' +
    [
      "拖动旋转　滚轮缩放",
      "拖动平移　滚轮缩放",
      "滚轮剖切　拖动旋转",
      "单击固定　拖动旋转",
    ][p.view];
  $("#pause").innerHTML =
    `<i data-lucide="${S.pausedNow() ? "play" : "pause"}"></i>`;
  panel.innerHTML = widgets(p, tab, fixed);
  if (keep)
    panel.querySelectorAll("details").forEach((el, i) => (el.open = opened[i]));
  panel.scrollTop = keep ? y : 0;
  $("#save").disabled = fixed;
  $("#undo").disabled = !history.length;
  $("#redo").disabled = !future.length;
  $("#lens").hidden = true;
  locked = false;
  icons();
  metrics();
}
let draft, pending;
function stop() {
  draft?.terminate();
  draft = pending = null;
  clearTimeout(timer);
  worker?.terminate();
  worker = null;
  serial++;
  waiting = false;
}
function generate(preview = false, fit = false, after) {
  if (fixed) return;
  if (preview && draft?.busy) {
    pending = { fit };
    clearTimeout(timer);
    timer = setTimeout(() => generate(false, fit), 180);
    return;
  }
  pending = null;
  const id = ++serial;
  clearTimeout(timer);
  waiting = true;
  if (!preview && !document.body.classList.contains("opening")) notify("正在生成岩体…", true);
  const run = () => {
    if (!preview && draft?.busy) {
      draft.terminate();
      draft = null;
    }
    if (worker?.busy) {
      worker.terminate();
      worker = null;
    }
    const workerRef = () =>
      new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
    const slot = preview ? (draft ??= workerRef()) : (worker ??= workerRef());
    dispatch(slot);
  };
  function dispatch(worker) {
    worker.busy = true;
    worker.onerror = () => {
      worker.busy = false;
      waiting = false;
      notify("生成线程出错，请调整精度后重试");
    };
    worker.onmessage = ({ data }) => {
      worker.busy = false;
      if (data.id !== serial) return;
      waiting = preview;
      if (preview && pending)
        return queueMicrotask(() => generate(true, pending?.fit));
      if (data.error) {
        waiting = false;
        notify(data.error);
        return;
      }
      const { position, normal, index, mask } = data.result;
      const g = new T.BufferGeometry();
      for (const [key, array, n] of [
        ["position", position, 3],
        ["normal", normal, 3],
        ["cavity", mask, 1],
      ])
        g.setAttribute(key, new T.BufferAttribute(array, n));
      g.setIndex(new T.BufferAttribute(index, 1));
      stats = data.result.stats;
      S.setMesh(g, fit || !S.geometrySafe());
      if (document.body.dataset.tool) show4();
      metrics();
      notify("");
      after?.();
    };
    worker.postMessage({
      id,
      p: { ...p, preview },
      res: preview
        ? 64
        : p.view === 1 && p.quality >= 144
          ? Math.max(p.quality, 208)
          : p.quality,
    });
  }
  if (preview) {
    run();
    timer = setTimeout(() => generate(false, fit, after), 180);
  } else run();
}
function record() {
  history.push({ ...p });
  if (history.length > 60) history.shift();
  future.length = 0;
  $("#undo").disabled = false;
  $("#redo").disabled = true;
}
function undo(from, to) {
  if (!from.length) return;
  to.push({ ...p });
  const old = p;
  p = from.pop();
  if (old.view === 1 && p.view !== 1) S.leave();
  if (old.view !== 1 && p.view === 1) S.macro(p);
  render(true);
  progress4();
  if (
    old.strokes !== p.strokes ||
    Object.keys(initial).some((k) => old[k] !== p[k])
  )
    generate(false, old.shape !== p.shape || old.specimen !== p.specimen);
}
function view(i, point) {
  if (i) closeTools();
  if (!S.geometrySafe()) return;
  if (i === 1) S.macro(p, point);
  else if (p.view === 1) S.leave();
  if (i === 3) S.scanNow();
  p.view = i;

  tab = i ? 4 : 0;
  render();
}
function reset() {
  p.view = 0;
  tab = 0;
  S.reset();
  render();
}
function change(k, value, finish) {
  if (k === "zoom" && p.view === 1) S.zoomBy(value / p.zoom);
  if (k === "material") Object.assign(p, preset(value));
  else p[k] = value;
  if (k === "coverage") p.linked = false;
  if ((k === "linked" || k === "specimen") && p.linked)
    p.coverage = Math.round(26 + (49 * (100 - p.specimen)) / 65);
  if (k === "weather") Object.assign(p, recipes[value]);
  if (k === "spot") S.macro(p);
  if (k === "field") p.bias = value === 0 ? 0 : p.bias || 60;
  if (k === "bias" && value && p.field === 0) {
    p.field = 2;
    sync(p, stats);
  }
  if (Object.hasOwn(initial, k))
    generate(
      !finish,
      ["specimen", "width", "depth", "height"].includes(k) && !p.view,
    );
  if (["weather", "style", "cutAxis", "material", "field"].includes(k))
    render(true);
  else metrics();
}
let edit = null;
function onEdit(e) {
  const el = e.target,
    k = el.dataset.k;
  if (
    !k ||
    (e.type === "input" && el.tagName === "SELECT") ||
    (el.type === "number" && e.type === "input")
  )
    return;
  if (edit !== el) {
    record();
    edit = el;
  }
  const val =
    el.type === "color"
      ? el.value
      : el.type === "checkbox"
        ? el.checked
        : Number(el.value);
  const v = sanitize({ [k]: val })[k];
  if (e.type === "change") {
    edit = null;
    if (el.type === "number") el.value = v;
  }
  change(k, v, e.type === "change");
}
panel.oninput = onEdit;
panel.onchange = onEdit;
panel.ondblclick = (e) => {
  const k = e.target.dataset.k;
  if (k) {
    record();
    change(k, defaults[k], true);
  }
};
panel.onpointerdown = (e) => {
  const d = e.target.closest(".dial");
  if (!d) return;
  record();
  d.setPointerCapture(e.pointerId);
  const move = (event) => {
    const rect = d.getBoundingClientRect(),
      x = (event.clientX - rect.left) / rect.width - 0.5,
      y = (event.clientY - rect.top) / rect.height - 0.5;
    p[d.dataset.axis] = Math.round(
      ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360,
    );
    change(
      d.dataset.alt,
      Math.round(
        90 -
          Math.min(1, Math.hypot(x, y) / 0.46) *
            (d.dataset.alt === "el" ? 180 : 90),
      ),
      event.type === "pointerup",
    );
  };
  d.onpointermove = move;
  d.onpointerup = (event) => {
    move(event);
    d.onpointermove = null;
  };
  d.onpointercancel = () => (d.onpointermove = null);
  move(e);
};
panel.onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.id === "original") {
    record();
    Object.assign(p, p.orbitLook ?? preset(6));
    render(true);
    return;
  }
  if (b.dataset.shape !== undefined) {
    record();
    p.shape = +b.dataset.shape;
    p.strokes = [];
    render(true);
    generate(false, true);
  }
  if (b.id === "shuffle") {
    record();
    change("seed", Math.floor(Math.random() * 999999) + 1, true);
  }
  if (b.id === "back") load({ p: defaults });
  if (b.id === "near" || b.id === "far")
    S.zoomBy(b.id === "near" ? 0.85 : 1.18);
  if (b.id === "uncut") view(0);
};
S.canvas.addEventListener(
  "wheel",
  (e) => {
    if (p.view !== 2 && !(p.view === 3 && p.style === 6)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    p.cut = Math.max(0, Math.min(100, p.cut + Math.sign(e.deltaY) * 2));
    metrics();
  },
  { capture: true, passive: false },
);
S.canvas.ondblclick = (e) => {
  const pt = S.hit(e.clientX, e.clientY);
  if (pt) view(1, pt);
  else reset();
};
const lens = $("#lens"),
  zoomCanvas = lens.firstChild,
  ctx = zoomCanvas.getContext("2d");
let lensXY;
S.canvas.addEventListener("pointermove", (e) => {
  if (p.view === 3 && p.lens && !locked && !e.buttons) {
    lensXY = [e.clientX, e.clientY];
    lens.hidden = !S.hit(...lensXY);
  }
});
S.canvas.onclick = () => {
  if (!lens.hidden) locked = !locked;
};
S.canvas.onpointerleave = () => {
  if (!locked) lens.hidden = true;
};
function refreshLens() {
  if (!lens.hidden && lensXY) {
    const [x, y] = lensXY,
      s = p.lensSize,
      d = S.canvas.width / innerWidth;
    lens.style.cssText = `left:${x}px;top:${y}px`;
    if (zoomCanvas.width !== s) zoomCanvas.width = zoomCanvas.height = s;
    ctx.drawImage(
      S.canvas,
      (x - s / 4) * d,
      (y - s / 4) * d,
      (s * d) / 2,
      (s * d) / 2,
      0,
      0,
      s,
      s,
    );
  }
  requestAnimationFrame(refreshLens);
}
refreshLens();
function hide() {
  document.body.classList.toggle("hiddenUI");
}
function togglePanel() {
  document.body.classList.toggle("closed");
  if (!p.view) S.reset();
}
$("#panel").onclick = $("#collapse").onclick = togglePanel;
$("#show").onclick = $("#hide").onclick = hide;
$("#reset").onclick = () => {
  if (fixed) {
    load({ p: defaults });
    return;
  }
  record();
  p = { ...defaults };
  reset();
  generate(false, true);
};
$("#undo").onclick = () => undo(history, future);
$("#redo").onclick = () => undo(future, history);
$("#pause").onclick = () => {
  S.toggle();
  render(true);
};
$("#home").onclick = reset;
$("#full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    notify("浏览器限制了全屏操作");
  }
};
window.onkeydown = (e) => {
  if (dialog.open || e.target.matches("input,select,textarea")) return;
  const k = e.key.toLowerCase();
  if (k === "y" && e.ctrlKey) {
    e.preventDefault();
    $("#redo").click();
    return;
  }
  if (k === "escape") {
    document.body.classList.remove("hiddenUI");
    view(0);
  }
  if (k === "z" && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    $(e.shiftKey ? "#redo" : "#undo").click();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ("1234".includes(k)) view(Number(k) - 1);
  const action = { r: "home", h: "hide", f: "full", " ": "pause" }[k];
  if (action) {
    e.preventDefault();
    $("#" + action).click();
  }
};
window.onresize = () => {
  S.resizeScreen();
  if (!p.view) S.reset(false);
};
function saveFile(blob, ext) {
  if (typeof blob === "string" && blob.startsWith("data:image/png;base64,")) {
    const raw = atob(blob.split(",")[1]);
    blob = new Blob([Uint8Array.from(raw, (c) => c.charCodeAt(0))], {
      type: "image/png",
    });
  }
  const a = document.createElement("a");
  a.download = "EROSION-" + shapes[p.shape] + "-" + p.seed + "." + ext;
  a.href = typeof blob === "string" ? blob : URL.createObjectURL(blob);
  a.click();
  if (typeof blob !== "string")
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const recipe = () => ({
  version: "4.3.0",
  schemaVersion: 5,
  exhibition: p.exhibition,
  p: { ...p },
  camera: S.pose(),
  center: S.geometry()?.userData.center,
  time: new Date().toISOString(),
});
function ready() {
  if (waiting || !S.geometrySafe()) {
    notify("请等待当前网格生成完成");
    return false;
  }
  return true;
}
$("#save").onclick = async () => {
  if (tool) closeTools();
  if (playing || waiting) {
    pause4();
    generate(false, false, () => $("#save").click());
    return;
  }
  if (!ready()) return;
  try {
    await collect(recipe(), S.geometry(), stats);
    notify("已收入数字雕塑档案");
  } catch (e) {
    console.error(e);
    notify("保存失败，请检查浏览器存储");
  }
};
function load(item, saved) {
  const c = item.camera;
  if (
    !item.p ||
    typeof item.p.seed !== "number" ||
    (c &&
      ![c.eye, c.target].every(
        (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite),
      ))
  )
    throw Error("配方格式错误");
  stop();
  fixed = false;
  p = { ...sanitize(item.p), strokes: validate(item.p.strokes) };
  p.exhibition = item.exhibition ?? item.p.exhibition;
  progress4();
  for (const k of ["galleryLook", "orbitLook"])
    if (item.p[k]) {
      const o = sanitize(item.p[k]);
      p[k] = Object.fromEntries(lookKeys.map((n) => [n, o[n]]));
    }
  tab = p.view ? 4 : 0;
  stats = null;
  history.length = future.length = 0;
  render();
  if (saved) {
    stats = item.stats;
    S.setMesh(saved, true);
    if (
      Array.isArray(item.center) &&
      item.center.length === 3 &&
      item.center.every(Number.isFinite)
    )
      S.geometry().userData.center = item.center;
    metrics();
    if (c) S.restore(c);
    return;
  }
  generate(false, true, () => {
    if (c) S.restore(c);
  });
}
function open(content) {
  article.innerHTML = content;
  if (!dialog.open) dialog.showModal();
}
$("#close").onclick = () => dialog.close();
$("#camera").onclick = () => {
  if (ready()) saveFile(S.png(p, 2048), "png");
};
$("#export").onclick = () =>
  open(
    `<h2>导出作品</h2><div class="options"><button data-out="2048">PNG · 2K</button><button data-out="3840">PNG · 4K</button><button data-out="glb">GLB 模型</button>${fixed ? "" : '<button data-out="json">JSON 配方</button>'}</div><p>GLB 保存完整几何和基础 PBR 材质。扫描、微粒与程序纹理保留在网页中。</p>`,
  );
$("#archive").onclick = () =>
  museum({ dialog, article, open, load, saveFile }).catch((e) => {
    console.error(e);
    notify("档案读取失败");
  });
article.onclick = async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.id === "import") $("#file").click();
  const out = b.dataset.out;
  if (out && ready()) {
    dialog.close();
    if (out === "json")
      saveFile(new Blob([JSON.stringify(recipe(), null, 2)]), "json");
    else if (out === "glb") {
      const model = portableMesh(S.geometry(), p);
      model.geometry.deleteAttribute("cavity");
      try {
        const bytes = await new GLTFExporter().parseAsync(model, {
          binary: true,
        });
        saveFile(new Blob([bytes]), "glb");
      } finally {
        model.geometry.dispose();
        [model.material].flat().forEach((m) => m.dispose());
      }
    } else saveFile(S.png(p, +out), "png");
  }
};
$("#file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    if (f.name.toLowerCase().endsWith(".json")) {
      const data = JSON.parse(await f.text());
      if (Array.isArray(data)) {
        if (!data.every((a) => a.p && Number.isFinite(a.p.seed))) throw Error();
        localStorage.setItem(
          "erosion-v2",
          JSON.stringify([
            ...JSON.parse(localStorage.getItem("erosion-v2") || "[]"),
            ...data,
          ]),
        );
        notify("已导入配方，打开档案重建标本");
      } else load(data);
    } else {
      const { scene } = await new GLTFLoader().parseAsync(
        await f.arrayBuffer(),
        "",
      );
      scene.updateMatrixWorld(true);
      const parts = [];
      scene.traverse((obj) => {
        if (!obj.isMesh) return;
        const g = obj.geometry.index
          ? obj.geometry.toNonIndexed()
          : obj.geometry.clone();
        g.applyMatrix4(obj.matrixWorld);
        if (!g.attributes.normal) g.computeVertexNormals();
        for (const k of Object.keys(g.attributes))
          if (!["normal", "position"].includes(k)) g.deleteAttribute(k);
        parts.push(g);
      });
      const geo = mergeGeometries(parts);
      geo.computeBoundingBox();
      const scale =
        3 / Math.max(...geo.boundingBox.getSize(new T.Vector3()).toArray());
      if (!Number.isFinite(scale)) throw Error();
      geo.scale(scale, scale, scale);
      stop();
      fixed = true;
      stats = null;
      history.length = future.length = 0;
      p.view = 0;
      tab = 0;
      S.setMesh(geo, true);
      render();
    }
    dialog.close();
  } catch {
    dialog.close();
    notify("文件无法读取，请选择有效的配方或静态 GLB");
  }
  e.target.value = "";
};
render();
S.loop(() => p);
bindSeries((shape,done)=>{
  const designs=[
    {},{erosion:75,coverage:34,az:82,el:68},{erosion:72,coverage:38,az:5,el:4},{erosion:63,coverage:31,regions:1}
  ]
  Object.assign(p,defaults,{shape},preset([6,5,0,1][shape]),designs[shape])
  render()
  generate(false,true,()=>{show4();done()})
})
generate(false, true, readyToEnter);
import { sound } from "./audio";
sound(() => p);

import { validate } from "./core/brush";
document.body.insertAdjacentHTML(
  "beforeend",
  `<div id="studio"><nav><button id="brush4">笔刷 BRUSH</button><button id="axis4">方向 FIELD</button><button id="proc4">解析 PROCESS</button></nav><div id="tools4"></div></div>
<div id="time4"><button id="fold4">EROSION −</button><button id="zero4">↤</button><button id="reverse4">→</button><button id="play4">▶</button><input id="line4" aria-label="侵蚀进度" type="range" min="0" max="100"><input id="value4" aria-label="精确侵蚀" type="number" min="0" max="100">% <select id="speed4"><option>0.25×</option><option>0.5×</option><option selected>1×</option><option>2×</option></select><button id="loop4">循环 ○</button></div>`,
);
let playing = false,
  dir = 1,
  loop4 = false,
  tool = "",
  mode = 1,
  drag4 = null,
  step4 = 0,
  diagnostic,
  job4,
  helper,
  baseHit,
  layer4 = "combined",
  slice4 = 50;
const box = $("#tools4"),
  body = document.body,
  vec = (...a) => new T.Vector3(...a),
  C = S.canvas;
function pause4() {
  playing = false;
  clearInterval(clock4);
  $("#play4").textContent = "▶";
}
function progress4() {
  $("#line4").value = p.erosion;
  $("#line4").style.setProperty("--v", p.erosion + "%");
  if (document.activeElement !== $("#value4")) $("#value4").value = p.erosion;
  metrics();
}
progress4();
$("#fold4").onclick = (e) =>
  (e.target.textContent = $("#time4").classList.toggle("fold")
    ? "EROSION +"
    : "EROSION −");
$("#reverse4").onclick = (e) =>
  (e.target.textContent = (dir *= -1) > 0 ? "→" : "←");
$("#loop4").onclick = (e) =>
  (e.target.textContent = (loop4 = !loop4) ? "循环 ●" : "循环 ○");
function advance4() {
  if (!playing) return;
  if (!draft?.busy) {
    let x = p.erosion + dir;
    if (x > 100 || x < 0) {
      if (!loop4) {
        pause4();
        generate();
        return;
      }
      x = dir > 0 ? 0 : 100;
    }
    p.erosion = x;
    progress4();
    generate(true);
    clearTimeout(timer);
  }
}
let clock4;
$("#play4").onclick = () => {
  if (fixed) return;
  if (playing) {
    pause4();
    generate();
    return;
  }
  closeTools();
  record();
  playing = true;
  $("#play4").textContent = "Ⅱ";
  clearInterval(clock4);
  clock4 = setInterval(advance4, 240 / parseFloat($("#speed4").value));
};
$("#speed4").onchange = () => {
  clearInterval(clock4);
  if (playing)
    clock4 = setInterval(advance4, 240 / parseFloat($("#speed4").value));
};
let scrubbing = false;
function scrub(x, done) {
  if (fixed) return;
  if (!scrubbing) {
    closeTools();
    record();
  }
  scrubbing = !done;
  p.erosion = Math.max(0, Math.min(100, Math.round(+x || 0)));
  progress4();
  generate(!done);
}
$("#line4").oninput = (e) => scrub(e.target.value, false);
$("#line4").onchange = (e) => scrub(e.target.value, true);
$("#line4").title =
  "00 原始 · 20 风化 · 40 显露 · 60 连接 · 80 展开 · 100 消解";
$("#reverse4").title = "切换演化方向";
$("#zero4").title = "返回原始岩体";
$("#play4").title = "播放或暂停侵蚀";
$("#value4").onchange = (e) => {
  scrub(e.target.value, true);
  e.target.value = p.erosion;
};
$("#zero4").onclick = () => scrub(0, true);
const ring = new T.Mesh(
  new T.RingGeometry(0.973, 1, 80),
  new T.MeshBasicMaterial({
    color: 0xff7040,
    side: T.DoubleSide,
    depthTest: false,
    transparent: true,
    opacity: 0.8,
  }),
);
ring.renderOrder = 100;
ring.visible = false;
S.scene.add(ring);
function clearLayer() {
  delete body.dataset.layer;
  if (helper) {
    helper.traverse((a) => {
      a.geometry?.dispose();
      a.material?.dispose();
    });
    helper.removeFromParent();
    helper = null;
  }
}
function closeTools() {
  if (playing) {
    pause4();
    generate();
  }
  if (drag4) finish4();
  S.orbit.mouseButtons.RIGHT = T.MOUSE.PAN;
  tool = "";
  delete body.dataset.tool;
  box.innerHTML = "";
  clearLayer();
  ring.visible = false;
  job4?.terminate();
  baseHit?.geometry.dispose();
  baseHit?.material.dispose();
  baseHit = diagnostic = null;
  document
    .querySelectorAll("#studio nav button")
    .forEach((b) => b.classList.remove("active"));
}
const labels4 = ["BOUNDARY", "WAVES", "FIELD", "MASK", "MESH", "MATERIAL"],
  notes4 = [
    "侵蚀前的原始岩体边界",
    "三组随机波的单位方向，橙线为采样主轴",
    "亮度反映三维随机场在当前深度的取值",
    "橙色为增强侵蚀，浅色为保留倾向。综合图显示局部阈值。",
    "当前网格的三角面连接",
    "由顶点侵蚀属性混合岩壳与金属",
  ];
function diagnose() {
  job4?.terminate();
  const worker4 = (job4 = new Worker(new URL("./worker.js", import.meta.url), {
    type: "module",
  }));
  worker4.onmessage = ({ data }) => {
    if (worker4 !== job4) return;
    worker4.terminate();
    if (data.error) return notify(data.error);
    diagnostic = data.result.info;
    const { position, index } = data.result;
    baseHit?.geometry.dispose();
    baseHit?.material.dispose();
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(position, 3));
    g.setIndex(new T.BufferAttribute(index, 1));
    g.computeVertexNormals();
    baseHit = new T.Mesh(g, new T.MeshNormalMaterial());
    show4();
  };
  worker4.postMessage({
    id: 0,
    p: { ...p, inspect: true, preview: true },
    res: 96,
  });
}
function show4() {
  clearLayer();
  if (!diagnostic || !S.mesh || !tool || tool === "brush") return;
  const { n, h, dirs, skin } = diagnostic,
    group = (helper = new T.Group()),
    origin = S.mesh.geometry.userData.center || [0, 0, 0];
  S.root.add(group);
  const put4 = (a) => {
    group.add(a);
    return a;
  };
  if (tool === "proc" && step4 !== 5) body.dataset.layer = "yes";
  if (tool === "axis" || step4 === 1) {
    const a = (p.az * Math.PI) / 180,
      b = (p.el * Math.PI) / 180,
      R = S.mesh.geometry.boundingBox.getSize(vec()).length() * 0.48;
    const axis = vec(
      Math.cos(b) * Math.sin(a),
      Math.sin(b),
      Math.cos(b) * Math.cos(a),
    );
    const line = (v, color) => {
      let obj = put4(
        new T.Line(
          new T.BufferGeometry().setFromPoints([vec(), v]),
          new T.LineBasicMaterial({
            color,
            transparent: true,
            opacity: color === 0xff6633 ? 1 : 0.52,
            depthTest: false,
          }),
        ),
      );
      obj.renderOrder = 50;
    };
    for (let i = 0; i < dirs.length; i += 3)
      line(
        vec()
          .fromArray(dirs, i)
          .multiplyScalar(R * 0.88),
        p.env === 1 ? 0xd2d9de : 0x415365,
      );
    line(axis.multiplyScalar(R), 0xff6633);
    let tip = put4(
      new T.Mesh(
        new T.SphereGeometry(R * 0.034, 16, 12),
        new T.MeshBasicMaterial({
          color: 0xff6633,
          depthTest: false,
          transparent: true,
        }),
      ),
    );
    tip.position.copy(axis);
    tip.renderOrder = 51;
  } else if (step4 === 0) {
    let m = put4(
      new T.Mesh(
        baseHit.geometry.clone(),
        new T.MeshStandardMaterial({ color: 0x979797 }),
      ),
    );
    m.position.sub(vec(...origin));
  } else if (step4 === 4)
    put4(
      new T.Mesh(
        S.mesh.geometry.clone(),
        new T.MeshBasicMaterial({
          wireframe: true,
          color: p.env === 1 ? 0xbac3ce : 0x384251,
        }),
      ),
    );
  else if (step4 < 4) {
    const pos = [],
      col = [],
      src = diagnostic[step4 === 2 ? "waves" : layer4];
    for (let i = 0; i < skin.length; i++) {
      if (skin[i] > 0) continue;
      const z = Math.floor(i / n[0] / n[1]);
      if (Math.abs(z - ((n[2] - 1) * slice4) / 100) > 1) continue;
      const a = vec(i % n[0], Math.floor(i / n[0]) % n[1], z);
      a.sub(
        vec(...n)
          .addScalar(-1)
          .multiplyScalar(0.5),
      )
        .multiplyScalar(h)
        .sub(vec(...origin));
      pos.push(...a.toArray());
      let f = src[i],
        v = 0.05 + 0.88 / (1 + Math.exp(-2 * f));
      if (step4 === 3 && layer4 === "manual" && f > 0) col.push(1, 0.2, 0.04);
      else if (step4 === 3 && layer4 === "manual")
        col.push(0.08 - f * 0.9, 0.08 - f * 0.9, 0.08 - f * 0.9);
      else col.push(v, v, v);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    put4(
      new T.Points(
        g,
        new T.PointsMaterial({ size: h * 6, vertexColors: true }),
      ),
    );
  }
}
const opts = { r: 24, s: 66, f: 52, d: 32 };
function slider4(k, label, v, min, max) {
  return `<label>${label} <input type="range" min="${min}" max="${max}" value="${v}" id="v4${k}"><output>${v}</output></label>`;
}
function controls4() {
  if (tool === "brush") {
    box.innerHTML =
      ["侵蚀", "修复", "保护"]
        .map(
          (s, i) =>
            `<button data-mode="${[1, -1, 2][i]}" class="${mode === [1, -1, 2][i] ? "active" : ""}">${s}</button>`,
        )
        .join("") +
      Object.keys(opts)
        .map((k, i) =>
          slider4(
            k,
            ["半径", "强度", "衰减", "深度"][i],
            opts[k],
            1,
            i === 0 ? 60 : 100,
          ),
        )
        .join("") +
      '<button id="erase4">清除笔画</button><p>左键绘制 · 右键旋转 · [ ] 调整半径</p>';
    box.querySelectorAll("[data-mode]").forEach(
      (b) =>
        (b.onclick = () => {
          mode = +b.dataset.mode;
          controls4();
        }),
    );
    $("#erase4").onclick = () => {
      record();
      p.strokes = [];
      generate();
    };
  } else if (tool === "axis") {
    box.innerHTML =
      slider4("az", "方位", p.az, 0, 360) +
      slider4("el", "仰角", p.el, -90, 90) +
      slider4("bias", "偏向", p.bias, 0, 100) +
      slider4("elongation", "拉伸", p.elongation, 0, 100) +
      "<p>拖动球面调整方向 · 右键旋转视角<br>灰线显示拉伸前的采样方向</p>";
  } else {
    box.innerHTML =
      labels4
        .map(
          (s, i) =>
            `<button data-step="${i}" class="${i === step4 ? "active" : ""}">0${i + 1} ${s}</button>`,
        )
        .join("") +
      "<p>" +
      notes4[step4] +
      "</p>" +
      (step4 === 3
        ? ["auto", "manual", "combined"]
            .map(
              (k, i) =>
                `<button data-layer4="${k}" class="${layer4 === k ? "active" : ""}">${["自动", "笔刷", "综合"][i]}</button>`,
            )
            .join("")
        : "") +
      ([2, 3].includes(step4) ? slider4("slice", "切片", slice4, 5, 95) : "");
    box.querySelectorAll("[data-step]").forEach(
      (b) =>
        (b.onclick = () => {
          step4 = +b.dataset.step;
          controls4();
          show4();
        }),
    );
    box.querySelectorAll("[data-layer4]").forEach(
      (b) =>
        (b.onclick = () => {
          layer4 = b.dataset.layer4;
          controls4();
          show4();
        }),
    );
  }
  box.querySelectorAll("input").forEach((el) => {
    const k = el.id.slice(2);
    el.style.setProperty(
      "--v",
      (100 * (el.value - el.min)) / (el.max - el.min) + "%",
    );
    el.oninput = () => {
      const v = +el.value;
      el.nextElementSibling.value = v;
      el.style.setProperty(
        "--v",
        (100 * (v - el.min)) / (el.max - el.min) + "%",
      );
      if (k === "slice") {
        slice4 = v;
        show4();
      } else if (tool === "brush") opts[k] = v;
      else {
        if (!el.dataset.started) {
          record();
          el.dataset.started = 1;
        }
        change(k, v, false);
        sync(p, stats);
        show4();
      }
    };
    el.onchange = () => {
      if (tool === "axis") {
        delete el.dataset.started;
        generate();
        diagnose();
      }
    };
  });
}
for (const name of ["brush", "axis", "proc"])
  $("#" + name + "4").onclick = (e) => {
    const old = tool;
    closeTools();
    if (old === name) return;
    if (fixed || !S.mesh) return notify("请先生成参数化岩体");
    if (p.view) view(0);
    body.dataset.tool = tool = name;
    e.target.classList.add("active");
    controls4();
    diagnose();
  };
function point4(e) {
  if (!S.mesh) return;
  const rect = C.getBoundingClientRect(),
    ray = new T.Raycaster();
  ray.setFromCamera(
    {
      x: (2 * (e.clientX - rect.left)) / rect.width - 1,
      y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
    },
    S.camera,
  );
  const m = S.mesh,
    center = vec(...(m.geometry.userData.center || [0, 0, 0]));
  if (tool === "axis") {
    const r = m.geometry.boundingBox.getSize(vec()).length() * 0.48,
      local = ray.ray.clone().applyMatrix4(m.matrixWorld.clone().invert());
    const q =
      local.intersectSphere(new T.Sphere(vec(), r), vec()) ||
      local.closestPointToPoint(vec(), vec());
    if (drag4) {
      q.normalize();
      p.el = Math.round(
        (Math.asin(Math.max(-1, Math.min(1, q.y))) * 180) / Math.PI,
      );
      if (Math.abs(q.y) < 0.9999)
        p.az = (360 + Math.round((Math.atan2(q.x, q.z) * 180) / Math.PI)) % 360;
      controls4();
      sync(p, stats);
      show4();
      generate(true);
    }
    return;
  }
  if (tool !== "brush") return;
  const target = mode !== 1 && baseHit ? baseHit : m;
  if (target !== m)
    target.matrixWorld
      .copy(m.matrixWorld)
      .multiply(
        new T.Matrix4().makeTranslation(...center.clone().negate().toArray()),
      );
  const hit = ray.intersectObject(target)[0];
  ring.visible = !!hit;
  if (!hit) {
    if (drag4) drag4.prev = null;
    return;
  }
  const normal = hit.face.normal.clone(),
    scale = p.specimen / 100,
    r = opts.r / 100;
  ring.position.copy(hit.point);
  ring.quaternion.setFromUnitVectors(
    vec(0, 0, 1),
    normal.clone().transformDirection(m.matrixWorld),
  );
  ring.scale.setScalar(r * scale);
  ring.material.color.set(
    mode === 1 ? 0xff6235 : mode === 2 ? 0x94badf : 0xffffff,
  );
  if (!drag4) return;
  const v = m.worldToLocal(hit.point.clone()).add(center).divideScalar(scale);
  const prev = drag4.prev || v,
    d = prev.distanceTo(v);
  if (drag4.prev && d < r * 0.28) return;
  const count = d > r * 3 ? 1 : Math.max(1, Math.ceil(d / (r * 0.36))),
    points = [];
  for (let i = 1; i <= count; i++)
    points.push([
      ...prev
        .clone()
        .lerp(v, i / count)
        .toArray(),
      ...normal.toArray(),
      mode,
      r,
      opts.s / 100,
      opts.f / 100,
      opts.d / 100,
    ]);
  if ((p.strokes?.length || 0) + count > 5000) return notify("笔画采样已满");
  p.strokes = [...(p.strokes || []), ...points];
  drag4.prev = v;
  generate(true);
}
C.addEventListener(
  "pointerdown",
  (e) => {
    if (!["axis", "brush"].includes(tool)) return;
    if (e.button === 2) {
      S.orbit.mouseButtons.RIGHT = T.MOUSE.ROTATE;
      return;
    }
    if (e.button !== 0 || drag4) return;
    if (!diagnostic) {
      notify("正在准备空间数据…");
      return;
    }
    e.stopImmediatePropagation();
    C.setPointerCapture(e.pointerId);
    record();
    drag4 = { id: e.pointerId };
    S.orbit.enabled = false;
    point4(e);
  },
  true,
);
C.addEventListener(
  "pointermove",
  (e) => {
    if (drag4) e.stopImmediatePropagation();
    if (
      (tool === "brush" || tool === "axis") &&
      (!drag4 || e.pointerId === drag4.id)
    )
      point4(e);
  },
  true,
);
function finish4() {
  if (!drag4) return;
  drag4 = null;
  S.orbit.enabled = true;
  generate();
  if (tool === "axis") diagnose();
}
for (const k of ["pointerup", "pointercancel", "lostpointercapture"])
  C.addEventListener(k, finish4, true);
window.addEventListener("blur", finish4);
C.addEventListener("pointerleave", () => (ring.visible = false));
window.addEventListener(
  "keydown",
  (e) => {
    if (
      e.key === "Escape" ||
      e.key === "h" ||
      e.ctrlKey ||
      ["1", "2", "3", "4"].includes(e.key)
    )
      closeTools();
    if (tool === "brush" && ["[", "]"].includes(e.key)) {
      opts.r = Math.max(1, Math.min(60, opts.r + (e.key === "[" ? -2 : 2)));
      controls4();
    }
  },
  true,
);
document.addEventListener(
  "pointerdown",
  (e) => {
    if (e.target.closest("header,footer,aside") && !e.target.closest("#save"))
      closeTools();
  },
  true,
);

import { exhibit } from "./exhibition.js";
$("#install").onclick = () => {
  if (!ready()) return;
  closeTools();
  pause4();
  exhibit(
    S.geometry(),
    { ...p, ...(p.orbitLook || preset(6)) },
    p.exhibition,
    (v) => {
      record();
      p.exhibition = v;
    },
  );
};
