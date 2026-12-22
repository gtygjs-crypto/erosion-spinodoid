import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { portableMesh } from "./material.js";
import {
  assets,
  origin,
  padding,
  pose,
  lights,
  defaults,
  finish,
  finishes,
} from "./config/exhibition.js";
import "./exhibit.css";

const fields = {
  x: ["X / m", -1000, 1000, 0.01],
  y: ["Y / m", -1000, 1000, 0.01],
  z: ["Z / m", -1000, 1000, 0.01],
  yaw: ["朝向 °", 0, 360],
  size: ["缩放 %", 1, 2000],
  color: ["基色"],
  rough: ["粗糙度 %", 0, 100, 0.1],
  metal: ["金属度 %", 0, 100],
  reflection: ["反射 %", 0, 200],
  exposure: ["曝光 %", 20, 200],
  fill: ["补光 %", 0, 200],
  sun: ["太阳 %", 0, 200],
  tint: ["日光颜色"],
  az: ["方位 °", 0, 360],
  alt: ["高度 °", 0, 90],
};
function inputs(keys) {
  return keys
    .split(" ")
    .map((k) => {
      const [title, min, max, step = 1] = fields[k],
        attr =
          'data-k="' +
          k +
          '" aria-label="' +
          title +
          '" min="' +
          min +
          '" max="' +
          max +
          '" step="' +
          step +
          '"';
      return (
        "<label>" +
        title +
        (min === undefined
          ? "<input type=color " + attr + ">"
          : (min < 0 ? "<span></span>" : "<input type=range " + attr + ">") +
            "<input type=number " +
            attr +
            ">") +
        "</label>"
      );
    })
    .join("");
}
const V = () => new T.Vector3(),
  box = (o) => new T.Box3().setFromObject(o, true),
  rad = T.MathUtils.degToRad;
function free(o) {
  o.traverse((n) => {
    n.geometry?.dispose();
    for (const m of [n.material].flat())
      if (m) {
        Object.values(m).forEach((v) => {
          if (v?.isTexture && !v.isRenderTargetTexture) v.dispose();
        });
        m.dispose();
      }
  });
  o.removeFromParent();
}
export function exhibit(g, p, saved, commit) {
  const d = document.createElement("dialog");
  d.id = "exhibit";
  const $ = (q) => d.querySelector(q),
    all = (q) => [...d.querySelectorAll(q)];
  d.innerHTML = `<div class="screen"><div class="stamp">蚀石　/　GALLERY　　<span>布展实验室</span></div><button id="frame">重置视角</button></div>
 <div class="settings"><div class="row"><b>EROSION　/　04.1</b><button id="done">应用并返回 ×</button></div>
 <div class="row"><button id="back">↶ 撤销</button><button id="next">↷ 重做</button><button id="json">导出配置 ↓</button></div>
 <div class="row"><button data-load="room">环境 GLB ↑</button><button data-load="art">雕塑 GLB ↑</button></div>
 <input type=file accept=".glb" id="room" hidden><input type=file accept=".glb" id="art" hidden>
 <div id="status" role=status></div><button id="restore">恢复白盒与生成岩体</button>
 <div class="row tabs"><button>摆位</button><button>材质</button><button>光照</button></div>
 <div class="tab"><div class="row modes"><button>观察</button><button>移动</button><button>旋转</button><button>等比缩放</button></div>
 ${inputs("x y z yaw size")}<div class="row"><span id="height"></span><button id="resetPose">重置摆位</button></div></div>
 <div class="tab" hidden><select id="finish">${Object.entries(finishes)
   .map(([k, v]) => '<option value="' + k + '">' + v[0] + "</option>")
   .join("")}</select>
 <div id="edit">${inputs("color rough metal reflection")}</div>
 <label>叠加网格框线<input type=checkbox data-k="wire"></label><button id="resetMat">重置材质</button></div>
 <div class="tab" hidden>${inputs("exposure fill sun tint")}<div id="dial" title="中心为天顶，外圈为地平线"><i></i></div>
 ${inputs("az alt")}<label>实时阴影<input type=checkbox data-k="shadow"></label><button id="resetLight">重置光照</button></div>
 <p>拖动环视 · 滚轮缩放 · 右键平移<br>本地 GLB 仅在本次布展中显示，不写入标本。返回后可收藏生成岩体及布展参数。</p></div>`;
  document.body.append(d);
  d.showModal();
  const r = new T.WebGLRenderer({ antialias: true }),
    cam = new T.PerspectiveCamera(36, 1, 0.01, 1000),
    sc = new T.Scene(),
    area = $(".screen");
  area.append(r.domElement);
  r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.ACESFilmicToneMapping;
  const orbit = new OrbitControls(cam, r.domElement),
    tc = new TransformControls(cam, r.domElement),
    helper = tc.getHelper();
  tc.setSize(0.72);
  const sculptureRoot = new T.Group(),
    environmentRoot = new T.Group(),
    sun = new T.DirectionalLight(),
    fill = new T.HemisphereLight(0xffffff, 0xbfc0ba);
  sc.add(sculptureRoot, environmentRoot, sun, sun.target, fill, helper);
  sc.background = new T.Color(0xf7f7f5);
  const pm = new T.PMREMGenerator(r),
    room = new RoomEnvironment(),
    hdr = pm.fromScene(room);
  sc.environment = hdr.texture;
  room.dispose();
  pm.dispose();
  const cube = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType }),
    probe = new T.CubeCamera(0.01, 5000, cube);
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.00015;
  const floor = new T.Mesh(
    new T.PlaneGeometry(4000, 4000),
    new T.MeshStandardMaterial({ color: 0xe9e9e6, roughness: 0.92 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.material.envMap = hdr.texture; floor.material.envMapIntensity = 0.33;
  // Modulate only direct illumination, after Three's shadow visibility test.
  const clock = { value: 0 };
  function ripple(m) {
    if (!m.isMeshStandardMaterial) return;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.exhibitTime = clock;
      shader.vertexShader =
        "varying vec3 exhibitWorld;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nexhibitWorld=(modelMatrix*vec4(transformed,1.)).xyz;",
        );
      shader.fragmentShader =
        "varying vec3 exhibitWorld; uniform float exhibitTime;\n" +
        shader.fragmentShader.replace(
          "#include <lights_fragment_begin>",
          T.ShaderChunk.lights_fragment_begin.replaceAll(
            "RE_Direct( directLight,",
            `
       {
        vec2 q=exhibitWorld.xz+exhibitWorld.y*vec2(.3,.7);
        float u=exhibitTime*.44;
        float a=sin(q.x*4.+sin(q.y*3.+u)+u)+.6*sin(q.y*5.+sin(4.*q.x-u)-u);
        float b=sin(q.y*3.4+sin(2.7*q.x+u)-u*.4);
        directLight.color*=.91+.48*exp(-9.*a*a)*(.6+.4*b);
       }
       RE_Direct( directLight,`,
          ),
        );
    };
  }
  ripple(floor.material);
  environmentRoot.add(floor);
  const mat = new T.MeshStandardMaterial(),
    lineMat = new T.LineBasicMaterial({
      color: 0x292828,
      transparent: true,
      opacity: 0.53,
      depthWrite: false,
    });
  ripple(mat);
  let art,
    space,
    baseHeight,
    original = new Map(),
    lines = [],
    s = { ...defaults },
    before,
    undo = [],
    redo = [],
    dirty = true,
    ended = false;
  const serial = { art: 0, room: 0 };
  function valid(v) {
    const a = { ...defaults };
    for (const [k, [, min, max]] of Object.entries(fields)) {
      if (min === undefined) {
        if (/^#[0-9a-f]{6}$/i.test(v?.[k])) a[k] = v[k];
      } else if (Number.isFinite(v?.[k]))
        a[k] = T.MathUtils.clamp(v[k], min, max);
    }
    if (Object.hasOwn(finishes, v?.mode)) a.mode = v.mode;
    for (const k of ["wire", "shadow"])
      if (typeof v?.[k] === "boolean") a[k] = v[k];
    return a;
  }
  function sync() {
    for (const el of all("[data-k]")) {
      const k = el.dataset.k;
      if (el.type === "checkbox") el.checked = s[k];
      else if (document.activeElement !== el || el.type !== "number")
        el.value = s[k];
    }
    $("#finish").value = s.mode;
    $("#edit").hidden = !finishes[s.mode][1];
    $("#back").disabled = !undo.length;
    $("#next").disabled = !redo.length;
    $("#height").textContent =
      "实际高度　" + ((baseHeight * s.size) / 100).toFixed(3) + " m";
    const dist = 50 * (1 - s.alt / 90);
    Object.assign($("#dial i").style, {
      left: 50 + dist * Math.sin(rad(s.az)) + "%",
      top: 50 + dist * Math.cos(rad(s.az)) + "%",
    });
  }
  function apply() {
    sculptureRoot.position.fromArray(origin).add(V().set(s.x, s.y, s.z));
    sculptureRoot.rotation.set(0, rad(s.yaw), 0);
    sculptureRoot.scale.setScalar(s.size / 100);
    mat.color.set(s.color);
    mat.roughness = s.rough / 100;
    mat.metalness = s.metal / 100;
    mat.envMapIntensity = s.reflection / 100;
    const env = s.mode === "mirror" ? cube.texture : hdr.texture;
    if (mat.envMap !== env) {
      mat.envMap = env;
      mat.needsUpdate = true;
    }
    for (const [n, m] of original) n.material = finishes[s.mode][1] ? mat : m;
    if (s.wire && !lines.length)
      for (const n of original.keys()) {
        const l = new T.LineSegments(
          new T.WireframeGeometry(n.geometry),
          lineMat,
        );
        l.renderOrder = 3;
        n.add(l);
        lines.push(l);
      }
    lineMat.color.set(mat.color.g < 0.18 ? 0xdadada : 0x222222);
    lines.forEach((l) => (l.visible = s.wire));
    r.toneMappingExposure = s.exposure / 100;
    fill.intensity = s.fill / 100;
    sun.intensity = (s.sun / 100) * Math.PI;
    sun.color.set(s.tint);
    sun.castShadow = s.shadow;
    const h = Math.max(0.01, (baseHeight * s.size) / 100),
      span = Math.max(((radius * s.size) / 100) * 3, h * 2, Math.abs(s.y) * 2);
    const c = V().copy(sculptureRoot.position);
    c.y += h / 2;
    sun.target.position.copy(c);
    sun.position
      .copy(c)
      .addScaledVector(
        V().setFromSphericalCoords(1, rad(90 - s.alt), rad(s.az)),
        span * 4,
      );
    Object.assign(sun.shadow.camera, {
      left: -span,
      right: span,
      top: span,
      bottom: -span,
      near: 0.001,
      far: span * 10,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = h * 0.001;
    probe.position.copy(c);
    dirty = true;
    sync();
  }
  function fit() {
    const b = box(art),
      center = b.getCenter(V()),
      a = rad(cam.fov / 2),
      distance =
        (b.getBoundingSphere(new T.Sphere()).radius * padding) /
        Math.sin(Math.min(a, Math.atan(Math.tan(a) * cam.aspect)));
    cam.position
      .copy(center)
      .addScaledVector(V().set(0.16, 0.44, 1).normalize(), distance);
    cam.near = Math.max(0.00001, distance / 1500);
    cam.far = Math.max(5000, distance * 100);
    cam.updateProjectionMatrix();
    orbit.target.copy(center);
    orbit.update();
  }
  function start() {
    before ??= { ...s };
  }
  function end() {
    if (before && JSON.stringify(before) !== JSON.stringify(s)) {
      undo.push(before);
      if (undo.length > 80) undo.shift();
      redo = [];
    }
    before = null;
    sync();
  }
  function change(v) {
    start();
    Object.assign(s, v);
    apply();
    end();
  }
  function history(a, b) {
    end();
    if (a.length) {
      b.push(s);
      s = a.pop();
      apply();
    }
  }
  $("#back").onclick = () => history(undo, redo);
  $("#next").onclick = () => history(redo, undo);
  d.onkeydown = (e) => {
    e.stopPropagation();
    if ((e.ctrlKey || e.metaKey) && ["z", "y"].includes(e.key.toLowerCase())) {
      e.preventDefault();
      $(e.shiftKey || e.key === "y" ? "#next" : "#back").click();
    }
  };
  for (const el of all("[data-k]")) {
    el.oninput = () => {
      const k = el.dataset.k;
      if (el.type === "number" && !Number.isFinite(el.valueAsNumber)) return;
      start();
      s = valid({
        ...s,
        [k]:
          el.type === "checkbox"
            ? el.checked
            : el.type === "color"
              ? el.value
              : +el.value,
      });
      apply();
    };
    el.onchange = () => {
      if (el.type === "number") el.value = s[el.dataset.k];
      end();
    };
    el.onblur = end;
  }
  $("#finish").onchange = (e) => change(finish(e.target.value));
  $("#resetPose").onclick = () => change(pose);
  $("#resetLight").onclick = () => change(lights);
  $("#resetMat").onclick = () => change(finish(s.mode));
  $("#frame").onclick = fit;
  function tool(i) {
    tc.detach();
    if (i) {
      tc.setMode(["", "translate", "rotate", "scale"][i]);
      tc.showX = tc.showZ = i !== 2;
      tc.attach(sculptureRoot);
    }
    all(".modes button").forEach((b, j) => b.classList.toggle("sel", j === i));
  }
  all(".modes button").forEach((b, i) => (b.onclick = () => tool(i)));
  all(".tabs button").forEach(
    (b, i) =>
      (b.onclick = () => {
        tool(0);
        all(".tab").forEach((t, j) => (t.hidden = i !== j));
        all(".tabs button").forEach((t) => t.classList.toggle("sel", t === b));
      }),
  );
  $(".tabs button").click();
  tc.addEventListener("dragging-changed", (e) => {
    orbit.enabled = !e.value;
    if (e.value) start();
    else end();
  });
  tc.addEventListener("objectChange", () => {
    const a = sculptureRoot.position.clone().sub(V().fromArray(origin)),
      q = sculptureRoot.scale;
    const scale = tc.axis === "Y" ? q.y : tc.axis === "Z" ? q.z : q.x;
    const round = (x) => Math.round(x * 1000) / 1000;
    s = valid({
      ...s,
      x: round(a.x),
      y: round(a.y),
      z: round(a.z),
      yaw: round(
        (T.MathUtils.radToDeg(
          2 *
            Math.atan2(sculptureRoot.quaternion.y, sculptureRoot.quaternion.w),
        ) +
          720) %
          360,
      ),
      size: round(Math.abs(scale) * 100),
    });
    apply();
  });
  const dial = $("#dial");
  dial.onpointerdown = (e) => {
    dial.setPointerCapture(e.pointerId);
    start();
    dial.onpointermove(e);
  };
  dial.onpointermove = (e) => {
    if (!dial.hasPointerCapture(e.pointerId)) return;
    const b = dial.getBoundingClientRect(),
      x = (e.clientX - b.left) / b.width - 0.5,
      z = (e.clientY - b.top) / b.height - 0.5;
    if (Math.hypot(x, z) > 0.005)
      s.az = Math.round((T.MathUtils.radToDeg(Math.atan2(x, z)) + 360) % 360);
    s.alt = Math.max(0, Math.round(90 - 180 * Math.hypot(x, z)));
    apply();
  };
  dial.onlostpointercapture = end;
  let radius;
  function removeArt() {
    for (const [n, m] of original) n.material = m;
    lines.forEach((l) => {
      l.removeFromParent();
      l.geometry.dispose();
    });
    lines = [];
    original.clear();
    if (art) free(art);
  }
  function install(o, kind, local) {
    const b = box(o),
      h = b.max.y - b.min.y;
    let count = 0;
    o.traverse((n) => {
      if (n.isMesh) {
        count++;
        n.receiveShadow = n.castShadow = true;
      }
    });
    if (
      !count ||
      !Number.isFinite(b.getSize(V()).length()) ||
      (kind === "art" && h <= 0)
    )
      throw Error("模型没有有效网格");
    if (kind === "art") {
      removeArt();
      art = o;
      radius = b.getBoundingSphere(new T.Sphere()).radius;
      baseHeight = h;
      o.position.sub(b.getCenter(V()).setY(b.min.y));
      sculptureRoot.add(o);
      o.traverse((n) => {
        if (n.isMesh) {
          original.set(n, n.material);
          if (!local) [n.material].flat().forEach(ripple);
        }
      });
      if (local) Object.assign(s, pose, finish("original"));
      $("#finish option[value=composite]").disabled = local;
      $("#finish option[value=original]").disabled = !local;
      if (!local && s.mode === "original") s.mode = "composite";
    } else {
      if (space) free(space);
      space = o;
      floor.visible = false;
      environmentRoot.add(o);
    }
    before = null;
    undo = [];
    redo = [];
    apply();
    fit();
  }
  function reset() {
    serial.art++;
    serial.room++;
    if (space) free(space);
    space = null;
    floor.visible = true;
    s = valid(saved);
    install(portableMesh(g, p), "art", false);
    $("#status").textContent = "白盒展厅　/　Spinodoid";
  }
  async function load(kind, file, url) {
    const id = ++serial[kind];
    try {
      const buf = file
        ? await file.arrayBuffer()
        : await (await fetch(url)).arrayBuffer();
      const dv = new DataView(buf);
      if (dv.getUint32(0, true) !== 0x46546c67) throw Error();
      const j = JSON.parse(
        new TextDecoder().decode(
          new Uint8Array(buf, 20, dv.getUint32(12, true)),
        ),
      );
      if (
        [...(j.images || []), ...(j.buffers || [])].some(
          (x) => x.uri && !x.uri.startsWith("data:"),
        )
      )
        throw Error();
      const o = (await new GLTFLoader().parseAsync(buf, "")).scene;
      if (ended || serial[kind] !== id) {
        free(o);
        return;
      }
      install(o, kind, !!file);
      $("#status").textContent = "已载入 · " + (file?.name || url);
    } catch {
      if (id === serial[kind])
        $("#status").textContent = "导入失败，已保留画面。请选择自包含 GLB。";
    }
  }
  for (const b of all("[data-load]")) {
    const k = b.dataset.load,
      input = $("#" + k);
    b.onclick = () => input.click();
    input.onchange = () => {
      if (input.files[0]) load(k, input.files[0]);
      input.value = "";
    };
  }
  $("#restore").onclick = reset;
  $("#json").onclick = () => {
    const a = document.createElement("a");
    a.download = "exhibition.json";
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ assets, origin, defaults: s }, null, 2)], {
        type: "application/json",
      }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  function resize() {
    const w = area.clientWidth,
      h = area.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    if (art) fit();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(area);
  resize();
  reset();
  if (assets.sceneUrl) load("room", null, assets.sceneUrl);
  if (assets.sculptureUrl) load("art", null, assets.sculptureUrl);
  let last = -500;
  r.setAnimationLoop((t) => {
    if (dirty && s.mode === "mirror" && t - last > 150) {
      const visible = helper.visible;
      helper.visible = sculptureRoot.visible = false;
      const bg = sc.background;
      sc.background = hdr.texture;
      try {
        probe.update(r, sc);
      } finally {
        sc.background = bg;
        sculptureRoot.visible = true;
        helper.visible = visible;
      }
      dirty = false;
      last = t;
    }
    clock.value = t * 0.001;
    r.render(sc, cam);
  });
  $("#done").onclick = () => d.close();
  d.onclose = () => {
    ended = true;
    r.setAnimationLoop(null);
    ro.disconnect();
    tc.detach();
    sc.remove(helper);
    tc.dispose();
    orbit.dispose();
    removeArt();
    free(sc);
    sun.shadow.dispose();
    hdr.dispose();
    cube.dispose();
    mat.dispose();
    lineMat.dispose();
    r.dispose();
    r.forceContextLoss();
    d.remove();
    if (JSON.stringify(saved) !== JSON.stringify(s)) commit({ ...s });
  };
}
