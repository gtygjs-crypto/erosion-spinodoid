import { portableMesh } from "./material.js";
import * as T from "three";
import { coreSettings, studio, sculpture, materials } from "./material";
import { shapes } from "./core/config";
import { sanitize, defaults } from "./ui";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
const req = (q) =>
  new Promise((yes, no) => {
    q.onsuccess = () => yes(q.result);
    q.onerror = () => no(q.error);
  });
const surface = sculpture(),
  clay = new T.MeshStandardMaterial({ roughness: 0.82 });
let db,
  r,
  scene,
  cam,
  m,
  mode = 0;
async function store(op, key, x) {
  if (!db) {
    const q = indexedDB.open("ErosionMuseum", 1);
    q.onupgradeneeded = () => {
      for (let k of ["info", "mesh"]) q.result.createObjectStore(k);
    };
    db = await req(q);
  }
  let t = db.transaction(
    ["info", "mesh"],
    op === "put" || op === "delete" ? "readwrite" : "readonly",
  );
  const info = t.objectStore("info"),
    mesh = t.objectStore("mesh");
  if (op === "all") return req(info.getAll());
  if (op === "get") return req(mesh.get(key));
  if (op === "delete") {
    info.delete(key);
    mesh.delete(key);
  } else {
    info.put(x.item, key);
    if (x.data) mesh.put(x.data, key);
  }
  await new Promise((ok, no) => {
    t.oncomplete = ok;
    t.onabort = () => no(t.error);
  });
}
function geometry(data) {
  let g = new T.BufferGeometry();
  for (let [k, v] of Object.entries(data))
    if (k === "index") g.setIndex(new T.BufferAttribute(v, 1));
    else g.setAttribute(k, new T.BufferAttribute(v, k === "cavity" ? 1 : 3));
  return g;
}
function photo(g, p, size = 320, y = 0, x = 0, zoom = 1, style = mode) {
  if (!r) {
    r = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    scene = new T.Scene();
    scene.background = new T.Color(0xffffff);
    scene.environment = studio(r);
    scene.environmentIntensity = 0.28;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.04;
    cam = new T.PerspectiveCamera(28, 1, 0.01, 50);
    cam.position.set(1.1, 2.6, 4.5);
    cam.lookAt(0, 0, 0);
    const light = new T.DirectionalLight(0xffffff, 1.65);
    light.position.set(-4, 5, 2);
    const rim = new T.DirectionalLight(0xdceaff, 2.15);
    rim.position.set(3, 3, -4);
    scene.add(light, rim, new T.HemisphereLight(0xfff7eb, 0xbdcedb, 0.64));
    m = new T.Mesh(undefined, surface.mat);
    scene.add(m);
  }
  if (r.domElement.width !== size) r.setSize(size, size);
  g.computeBoundingBox();
  m.geometry = g;
  m.scale.setScalar(
    (1.62 / Math.max(...g.boundingBox.getSize(new T.Vector3()).toArray())) *
      zoom,
  );
  m.rotation.set(x, y, 0);
  m.material = style ? clay : surface.mat;
  if (style) clay.color.set(style === 1 ? "#bfbab2" : "#444444");
  else {
    p = { ...defaults, ...p };
    const mat = surface.mat;
    coreSettings(surface.uniforms, p);
    mat.envMap = scene.environment;
    mat.color.set(p.color);
    mat.emissive.set(p.emission);
    Object.assign(mat, {
      roughness: p.rough / 100,
      metalness: p.metal / 100,
      envMapIntensity:
        p.reflect * (p.material === 6 || p.metal > 50 ? 0.007 : 0.0023),
      emissiveIntensity: p.glow * 0.01,
    });
    for (const [k, v] of Object.entries({
      beam: 100,
      strength: 0,
      flow: p.flow * 0.01,
      polish: p.polish * 0.01,
      grain: 360 - p.grain * 2.9,
      grit: p.grit * 0.01,
      variation: p.variation * 0.015,
      coat: p.coat * 0.01,
      bump: p.bump * 0.01,
      layers: p.layers * 0.01,
      ao: p.ao * 0.01,
      sand: +(p.material === 1),
    }))
      surface.uniforms[k].value = v;
  }
  r.render(scene, cam);
  return r.domElement;
}
export async function collect(item, g, stats) {
  let data = {
    position: g.attributes.position.array,
    normal: g.attributes.normal.array,
    cavity: g.attributes.cavity.array,
    index: g.index.array,
  };
  item.id = crypto.randomUUID();
  item.code = "ES–" + item.id.slice(0, 6).toUpperCase();
  item.stats = stats;
  item.title = shapes[item.p.shape];
  item.surfaceVersion = 30;
  item.photos = [0, 1, 2].map((i) =>
    photo(g, item.p, 320, 0, 0, 1, i).toDataURL("image/webp", 0.85),
  );
  await store("put", item.id, { item, data });
}
export async function museum({ dialog, article, open, load, saveFile }) {
  const items = (await store("all")).sort((a, b) =>
    b.time.localeCompare(a.time),
  );
  for (let a of JSON.parse(localStorage.getItem("erosion-v2") || "[]")) {
    if (
      items.some((b) => b.time === a.time) ||
      localStorage.getItem("es-migrated:" + a.time)
    )
      continue;
    const p = sanitize(a.p);
    const data = await new Promise((ok, no) => {
      let w = new Worker(new URL("./worker.js", import.meta.url), {
        type: "module",
      });
      w.onmessage = (e) => {
        w.terminate();
        e.data.result ? ok(e.data.result) : no(Error());
      };
      w.onerror = no;
      w.postMessage({ p, res: 144 });
    });
    await collect(
      { time: a.time, p, camera: a.camera },
      geometry({
        position: data.position,
        normal: data.normal,
        cavity: data.mask,
        index: data.index,
      }),
      data.stats,
    );
    localStorage.setItem("es-migrated:" + a.time, "1");
  }
  if (items.length !== (await store("all")).length)
    return museum({ dialog, article, open, load, saveFile });
  mode = 0;
  for (const item of items) {
    if (item.surfaceVersion === 30) continue;
    const data = await store("get", item.id);
    if (!data) continue;
    const mesh = geometry(data);
    try {
      item.photos = [0, 1, 2].map((style) =>
        photo(mesh, item.p, 320, 0, 0, 1, style).toDataURL("image/webp", 0.9),
      );
      item.surfaceVersion = 30;
      await store("put", item.id, { item });
    } finally {
      mesh.dispose();
    }
  }
  let token = 0,
    active = [],
    chosen = [],
    query = "",
    fav = false,
    reverse = false,
    shape = "";
  dialog.classList.add("museum");
  function clear() {
    token++;
    for (let g of active) g.dispose();
    active = [];
  }
  dialog.addEventListener(
    "close",
    () => {
      clear();
      dialog.classList.remove("museum");
    },
    { once: true },
  );
  const $ = (s) => article.querySelector(s);
  function grid() {
    clear();
    open(`<small>EROSION　 /　数字雕塑档案　 ·　${items.length} 件</small><h1>COLLECTION</h1>
 <div class="bar"><input placeholder="搜索编号、名称、种子"><select id="filter"><option value="">所有岩形</option>${shapes.map((k) => "<option>" + k + "</option>").join("")}</select><select id="mat"><option>原始材质</option><option>灰白黏土</option><option>黑白</option></select><button id="order">时间 ↕</button><button id="fav">☆ 收藏</button><button id="density">疏 / 密</button><button id="import">导入 JSON / GLB</button><button id="backup">备份配方</button></div><section class="tray"></section>`);
    $("#mat").selectedIndex = mode;
    $("#filter").value = shape;
    $("input").value = query;
    const tray = $(".tray");
    function draw() {
      clear();
      tray.replaceChildren();
      for (let a of reverse ? [...items].reverse() : items) {
        if (
          (fav && !a.fav) ||
          (shape && shape !== shapes[a.p.shape]) ||
          !(a.title + a.code + a.p.seed)
            .toLowerCase()
            .includes(query.toLowerCase())
        )
          continue;
        let el = document.createElement("div");
        tray.append(el);
        el.innerHTML = `<img draggable="false"><b></b><p>${a.code} · ${materials[a.p.material]?.[0] || ""}　 /　${a.p.erosion}%　 ·　${a.p.seed}</p><button>＋ 对比</button>`;
        el.querySelector("b").textContent = (a.fav ? "★ " : "") + a.title;
        const img = el.firstChild;
        img.src = a.photos[mode];
        img.onclick = () => show([a]);
        let geo,
          start,
          dragX = 0;
        img.onpointermove = (e) => {
          if (e.buttons) dragX += e.movementX * 0.017;
        };
        img.onpointerenter = async () => {
          clear();
          const t = token;
          let data = await store("get", a.id);
          if (token !== t) return;
          geo = geometry(data);
          active.push(geo);
          start = performance.now();
          function animate() {
            if (t !== token) return;
            img.src = photo(
              geo,
              a.p,
              320,
              Math.sin((performance.now() - start) * 0.001) * 0.45 + dragX,
            ).toDataURL("image/webp", 0.8);
            requestAnimationFrame(animate);
          }
          animate();
        };
        img.onpointerleave = () => {
          clear();
          img.src = a.photos[mode];
        };
        el.lastChild.onclick = () => {
          if (chosen.includes(a)) return;
          chosen.push(a);
          el.lastChild.textContent = "已选择";
          if (chosen.length === 2) show(chosen);
        };
      }
      if (!tray.children.length)
        tray.textContent = items.length
          ? "没有匹配的标本"
          : "在实验中保存第一件岩石，建立个人标本档案。";
    }
    $("input").oninput = (e) => {
      query = e.target.value;
      draw();
    };
    $("#filter").onchange = (e) => {
      shape = e.target.value;
      draw();
    };
    $("#order").onclick = () => {
      reverse = !reverse;
      draw();
    };
    $("#fav").onclick = (e) => {
      fav = !fav;
      e.target.textContent = fav ? "★ 收藏" : "☆ 收藏";
      draw();
    };
    $("#mat").onchange = (e) => {
      mode = e.target.selectedIndex;
      draw();
    };
    $("#density").onclick = () => tray.classList.toggle("wide");
    $("#backup").onclick = () =>
      saveFile(
        new Blob([JSON.stringify(items.map(({ photos, ...a }) => a))]),
        "json",
      );
    draw();
  }
  async function show(list) {
    clear();
    chosen = [];
    let t = token;
    const gs = await Promise.all(
      list.map(async (a) => geometry(await store("get", a.id))),
    );
    if (t !== token) return;
    active = gs;
    open(
      '<button id="grid">← COLLECTION</button><div class="specimens"></div>',
    );
    $("#grid").onclick = grid;
    let x = 0,
      y = 0,
      z = 1;
    const redraw = () =>
      article.querySelectorAll("canvas").forEach((c, i) => {
        const ctx = c.getContext("2d");
        ctx.clearRect(0, 0, 720, 720);
        ctx.drawImage(photo(gs[i], list[i].p, 720, y, x, z, mode), 0, 0);
      });
    list.forEach((a, i) => {
      const el = document.createElement("div");
      $(".specimens").append(el);
      el.innerHTML = `<canvas width="720" height="720"></canvas><h3>${a.code} · ${materials[a.p.material]?.[0] || ""}　 /　${shapes[a.p.shape]}</h3><p>${a.time.slice(0, 10)}　 ·　SEED ${a.p.seed}　 ·　侵蚀 ${a.p.erosion}%　 ·　波长 ${a.p.scale} u　 ·　方向 ${a.p.bias}%　 ·　连通 ${a.p.link}%<br>实体 ${a.stats.solid.toFixed(1)}%　 ·　${a.stats.faces} △　 ·　${a.stats.vertices} 顶点</p><input aria-label="名称"><input placeholder="添加备注"><div class="bar"></div>`;
      let c = el.firstChild;
      c.onpointerdown = (e) => c.setPointerCapture(e.pointerId);
      c.onpointermove = (e) => {
        if (e.buttons) {
          y += e.movementX * 0.012;
          x += e.movementY * 0.012;
          redraw();
        }
      };
      c.onwheel = (e) => {
        e.preventDefault();
        z = Math.min(4, Math.max(0.35, z * Math.exp(-e.deltaY * 0.001)));
        redraw();
      };
      el.querySelectorAll("input").forEach((v, j) => {
        let k = j ? "note" : "title";
        v.value = a[k] || "";
        v.onchange = () => {
          a[k] = v.value;
          store("put", a.id, { item: a });
        };
      });
      const button = (s, fn) => {
        let b = document.createElement("button");
        b.textContent = s;
        b.onclick = fn;
        el.lastChild.append(b);
      };
      button("继续实验", () => {
        dialog.close();
        load(a, gs[i].clone());
      });
      button(a.fav ? "★" : "☆", async (e) => {
        a.fav = !a.fav;
        e.target.textContent = a.fav ? "★" : "☆";
        await store("put", a.id, { item: a });
      });
      button("PNG", () => saveFile(c.toDataURL(), "png"));
      button("JSON", () =>
        saveFile(
          new Blob([JSON.stringify({ ...a, photos: undefined })]),
          "json",
        ),
      );
      button("GLB", async () => {
        let model = portableMesh(gs[i], { ...defaults, ...a.p });
        model.geometry.deleteAttribute("cavity");
        saveFile(
          new Blob([
            await new GLTFExporter().parseAsync(model, { binary: true }),
          ]),
          "glb",
        );
        model.geometry.dispose();
        [model.material].flat().forEach((m) => m.dispose());
      });
      button("删除", async () => {
        if (confirm("删除该标本？")) {
          await store("delete", a.id);
          items.splice(items.indexOf(a), 1);
          grid();
        }
      });
      if (list.length === 1)
        for (let dir of [-1, 1])
          button(dir < 0 ? "←" : "→", () =>
            show([
              items[(items.indexOf(a) + dir + items.length) % items.length],
            ]),
          );
    });
    redraw();
  }
  grid();
}
