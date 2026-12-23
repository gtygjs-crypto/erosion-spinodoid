import { landscape } from "./land.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { gsap } from "gsap";
import { coreSettings, sculpture, studio } from "./material.js";
import { random } from "./core/config.js";
export const canvas = document.querySelector("canvas");
if (
  !canvas.getContext("webgl2", {
    antialias: true,
    stencil: true,
    preserveDrawingBuffer: true,
  })
) {
  document.querySelector("#notice").textContent =
    "需要 WebGL 2，请开启浏览器硬件加速。";
  throw Error("WebGL 2");
}
const renderer = new T.WebGLRenderer({
  canvas,
  alpha: false,
  antialias: true,
  stencil: true,
  preserveDrawingBuffer: true,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.localClippingEnabled = true;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(34, 1, 0.01, 130);
camera.position.set(2, 3, 6);
export const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = true;
orbit.dampingFactor = 0.12;
const target = new T.WebGLRenderTarget(1, 1, {
  stencilBuffer: true,
  type: T.HalfFloatType,
  depthTexture: new T.DepthTexture(
    1,
    1,
    T.UnsignedInt248Type,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    T.DepthStencilFormat,
  ),
});
target.depthTexture.format = T.DepthStencilFormat;
const post = new T.Scene(),
  flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postU = {
  edition:{value:new T.Vector3()},
  image: { value: target.texture },
  zmap: { value: target.depthTexture },
  strength: { value: 0 },
  blur: { value: 0 },
  focus: { value: 1 },
  px: { value: new T.Vector2() },
  clip: { value: new T.Vector2() },
  expGain: { value: 1 },
};
post.add(
  new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: postU,
      vertexShader: `varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
uniform vec3 edition;
float speck(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float haze(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(speck(a),speck(a+vec2(1,0)),f.x),mix(speck(a+vec2(0,1)),speck(a+1.),f.x),f.y);
}
float mist(vec2 p){
 float v=0.,amp=.53;
 for(int i=0;i<7;i++){v+=amp*haze(p);p=mat2(1.61,-1.23,1.23,1.61)*p+4.7;amp*=.49;}
 return v;
}
varying vec2 tex; uniform sampler2D image,zmap; uniform float strength,blur,focus,expGain;uniform vec2 px,clip;
void main(){
 float z=texture2D(zmap,tex).x;
 float depth=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
 float radius=blur*min(1.,abs(depth-focus)*3.);
 vec3 c=texture2D(image,tex).rgb,glow=vec3(0.);
 if(strength>0.||radius>.01){
 for(int i=0;i<12;i++){
 float a=float(i)*2.4;vec2 d=vec2(cos(a),sin(a))*px*sqrt(float(i)+1.);
 if(radius>.01)c+=texture2D(image,tex+d*radius).rgb;
 if(strength>0.)glow+=max(texture2D(image,tex+d*3.).rgb-1.,vec3(0.));
 }
 if(radius>.01)c/=13.;
 }
 c=(c+glow*strength/12.)*expGain;
 gl_FragColor=vec4(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),1.);
 #include <colorspace_fragment>
 if(edition.x>0.){
  vec2 st=tex-.5;st.x*=px.y/px.x;
  float n=speck(gl_FragCoord.xy)-.5;
  vec3 col=gl_FragColor.rgb;
  if(edition.y<0.){
    float l=dot(col,vec3(.299,.587,.114));
    col=z>=1.?vec3(.012):vec3(clamp(l*1.66+.14+n*.18,0.,1.));
  }else if(z>=1.){
    float t=edition.z;
    vec2 a=st-vec2(.02,-.215);
    float sh=exp(-dot(a*a,vec2(16.,360.)));
    if(edition.y<.5){
      vec2 uv=st*2.+vec2(.23+t*.009,.08);
      float h=mist(uv+mist(uv*1.35));
      col=mix(vec3(.49,.56,.61),vec3(1.,.943,.86),smoothstep(.22,.78,h));
      col+=.12*smoothstep(.48,.75,mist(uv*2.+h));
    }else if(edition.y<1.5){
      col=mix(vec3(.84,.89,.94),vec3(.34,.45,.55),smoothstep(-.4,.68,st.x+st.y*.62));
      col+=.22*exp(-pow(abs(st.x+.31*st.y+.11)*5.,2.))-.42*sh;
    }else if(edition.y<2.5){
      float v=st.y+.073;
      col=mix(vec3(.81,.85,.83)+.17*exp(-abs(v)*12.)-.16*sh,vec3(.018,.042,.057)+.045*st.y,smoothstep(-.005,.005,v));
      if(st.y<-.115){
        vec2 r=vec2(tex.x,.77-tex.y);
        if(texture2D(zmap,r).x<1.)col*=1.-.28*exp((st.y+.115)*9.);
      }
    }else{
      float b=st.y-.7*st.x;
      col=vec3(.93,.86,.765)*(.87+.2*smoothstep(-.46,.1,b)-.18*smoothstep(.26,.68,b))-.39*sh;
    }
    col+=n*.037;
  }
  gl_FragColor.rgb=mix(gl_FragColor.rgb,col,edition.x);
 }
}`,
    }),
  ),
);
const { mat, uniforms: u } = sculpture();
const root = new T.Group(),
  key = new T.DirectionalLight(),
  rim = new T.DirectionalLight(),
  sky = new T.HemisphereLight(0xe8efff, 0x99928a);
scene.add(root, key, rim, sky);
scene.environment = studio(renderer);
mat.envMap = scene.environment;
mat.fog = false;
key.castShadow = true;
key.shadow.mapSize.set(1536, 1536);
Object.assign(key.shadow.camera, {
  left: -4,
  right: 4,
  top: 4,
  bottom: -4,
  near: 0.2,
  far: 20,
});
key.shadow.camera.updateProjectionMatrix();
key.shadow.normalBias = 0.004;
key.shadow.bias = -0.00012;
rim.position.set(1, 2, -4);
const floor = new T.Mesh(
  new T.PlaneGeometry(130, 130),
  new T.ShadowMaterial({ opacity: 0.8 }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const updateLand = landscape(scene, u);
let galleryMix;
scene.background = new T.Color();
const space = new T.Group(),
  rand = random(899);
scene.add(space);
const stars = new T.BufferGeometry(),
  coords = [],
  colors = [];
for (let i = 0; i < 5500; i++) {
  const v = new T.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5)
    .normalize()
    .multiplyScalar(15 + rand() * 25);
  coords.push(...v.toArray());
  const light = rand() ** 4 * 0.93 + 0.03;
  colors.push(light * 0.91, light * 0.94, light);
}
stars.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
stars.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
const dots = new T.Points(
  stars,
  new T.PointsMaterial({
    size: 0.048,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
  }),
);
space.add(dots);
// A separate seeded population keeps existing shard trajectories unchanged.
const motes = [],
  seedDust = random(5841);
for (let layer = 0; layer < 3; layer++) {
  const xyz = [];
  for (let i = 0; i < 360; i++) {
    const a = seedDust() * Math.PI * 2,
      r = 1.25 + seedDust() * 2.8;
    xyz.push(r * Math.cos(a), (seedDust() - 0.5) * 3.4, r * Math.sin(a));
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  const points = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xb5cbd9,
      size: 0.005 + layer * 0.002,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  space.add(points);
  motes.push(points);
}
const debris = [];
const shardMat = new T.MeshStandardMaterial({
  color: 0x46484d,
  roughness: 0.92,
  transparent: true,
});
const shards = Array.from({ length: 12 }, (_, i) => {
  const g = new T.IcosahedronGeometry(1, [10, 6, 3][Math.floor(i / 4)]);
  const pos = g.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j),
      z = pos.getZ(j);
    const d =
      0.94 +
      0.14 * Math.sin(x * 5 + i) * Math.cos(z * 4 + y) +
      0.05 * Math.sin(13 * y + z * 6 + i) +
      0.035 * Math.cos(x * 21 - z * 15);
    pos.setXYZ(
      j,
      Math.min(x * d, 0.73 + 0.23 * y),
      Math.max(y * d, -0.64 + 0.22 * z) * [0.35, 0.85, 0.62, 0.56][i % 4],
      Math.min(0.78 - x * 0.2, z * d) * (0.53 + 0.14 * (i % 4)),
    );
  }
  g.computeVertexNormals();
  return g;
});
for (let i = 0; i < 48; i++) {
  const scale = 0.033 + 0.132 * rand() ** 3;
  const obj = new T.Mesh(
    shards[(scale > 0.09 ? 0 : scale > 0.04 ? 4 : 8) + (i % 4)],
    shardMat,
  );
  obj.scale.set(scale, scale * (0.75 + 0.45 * rand()), scale);
  obj.rotation.set(rand() * 5, rand() * 5, rand() * 5);
  space.add(obj);
  debris.push({
    obj,
    phase: rand() * 6.28,
    r: 2.25 + rand() * 2.2,
    speed: 0.02 + rand() * 0.042,
    tilt: rand() * 2 - 1,
  });
}
const plane = new T.Plane(),
  cap = new T.Mesh(
    new T.PlaneGeometry(15, 15),
    new T.MeshBasicMaterial({
      color: 0xb85d39,
      side: T.DoubleSide,
      stencilWrite: true,
      stencilRef: 0,
      stencilFunc: T.NotEqualStencilFunc,
      stencilZPass: T.ReplaceStencilOp,
    }),
  );
cap.renderOrder = 4;
scene.add(cap);
const cutMats = [T.BackSide, T.FrontSide].map((side, i) => {
  const op = i ? T.DecrementWrapStencilOp : T.IncrementWrapStencilOp;
  return new T.MeshBasicMaterial({
    side,
    clippingPlanes: [plane],
    colorWrite: false,
    depthWrite: false,
    depthTest: false,
    stencilWrite: true,
    stencilFunc: T.AlwaysStencilFunc,
    stencilFail: op,
    stencilZFail: op,
    stencilZPass: op,
  });
});
const wire = new T.MeshStandardMaterial({
  wireframe: true,
  color: 0x666b70,
  roughness: 1,
  transparent: true,
  opacity: 0.52,
});
const cloudMat = new T.PointsMaterial({ size: 0.009, color: 0xcfd5db });
const ray = new T.Raycaster(),
  pointer = new T.Vector2(),
  clock = new T.Clock();
let mesh,
  cloud,
  dust,
  stencils = [],
  size,
  center,
  radius,
  rest,
  drag = false,
  lastInput = 0,
  paused = matchMedia("(prefers-reduced-motion: reduce)").matches,
  elapsed = 0,
  goal = 0,
  shift = 0,
  phase = 0;
const reduced = paused;
const V = (...v) => new T.Vector3(...v);
const axis = ({ az, el }) =>
  V(
    Math.sin((az * Math.PI) / 180) * Math.cos((el * Math.PI) / 180),
    Math.sin((el * Math.PI) / 180),
    Math.cos((az * Math.PI) / 180) * Math.cos((el * Math.PI) / 180),
  );
export function setMesh(g, fit) {
  if (mesh) {
    mesh.geometry.dispose();
    dust.geometry.dispose();
    root.clear();
  }
  if (!g.getAttribute("cavity"))
    g.setAttribute(
      "cavity",
      new T.BufferAttribute(new Float32Array(g.attributes.position.count), 1),
    );
  g.computeBoundingBox();
  g.userData.center = g.boundingBox.getCenter(V()).toArray();
  g.center();
  g.computeBoundingBox();
  size = g.boundingBox.getSize(V());
  radius = size.length() / 2;
  center = g.boundingBox.getCenter(V());
  mesh = new T.Mesh(g, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.renderOrder = 5;
  cloud = new T.Points(g, cloudMat);
  stencils = cutMats.map((m, i) => {
    const x = new T.Mesh(g, m);
    x.renderOrder = i + 1;
    return x;
  });
  const flecks = [],
    pos = g.attributes.position;
  for (let j = 0; j < pos.count; j += Math.ceil(pos.count / 850)) {
    const v = V()
      .fromBufferAttribute(pos, j)
      .multiplyScalar(1 + rand() ** 3 * 0.24);
    flecks.push(...v.toArray());
  }
  dust = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(flecks, 3),
    ),
    dustMat,
  );
  root.add(mesh, cloud, ...stencils, dust);
  floor.position.y = g.boundingBox.min.y - 0.001;
  if (fit) reset(false);
}
const dustMat = new T.PointsMaterial({
  color: 0xc4ccd2,
  size: 0.005,
  transparent: true,
  opacity: 0.18,
});
export function geometry() {
  return mesh.geometry;
}
export function pose() {
  return { eye: camera.position.toArray(), target: orbit.target.toArray() };
}
function fly(eye, to, animate = true) {
  gsap.killTweensOf([camera.position, orbit.target]);
  const duration = animate && !reduced ? 1 : 0;
  for (const [obj, v] of [
    [camera.position, eye],
    [orbit.target, to],
  ])
    gsap.to(obj, { x: v.x, y: v.y, z: v.z, duration, ease: "power3.inOut" });
}
export function restore(c, animate = false) {
  fly(V(...c.eye), V(...c.target), animate);
}
function framing() {
  const rect = document.querySelector("aside").getBoundingClientRect();
  const open =
    !document.body.classList.contains("closed") &&
    !document.body.classList.contains("hiddenUI");
  return open
    ? innerWidth > 760
      ? [innerWidth - rect.width - 32, innerHeight]
      : [innerWidth, innerHeight - rect.height]
    : [innerWidth, innerHeight];
}
export function reset(animate = true) {
  if (!mesh) return;
  const [w, h] = framing(),
    v = V(-0.5, 0.48, 1.68).normalize();
  const d = Math.max(
    ((size.x + 0.21 * size.z) * innerHeight) / w / 0.438,
    ((size.y + 0.33 * size.z) * innerHeight) / h / 0.41,
  );
  fly(v.multiplyScalar(d + 0.12 * radius), V(), animate);
  rest = null;
}
export function hit(x, y) {
  ray.setFromCamera(
    { x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 },
    camera,
  );
  return mesh && ray.intersectObject(mesh)[0];
}
export function macro(p, point) {
  if (!mesh) return;
  if (!rest) rest = pose();
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.updateMatrixWorld(true);
  const g = mesh.geometry;
  let at, normal;
  if (point) {
    at = point.point;
    normal = point.face.normal.clone().transformDirection(mesh.matrixWorld);
  } else {
    mesh.updateWorldMatrix(true, false);

    const eye = camera.position.clone().normalize(),
      pool = [];
    const stride = Math.max(1, Math.floor(g.attributes.position.count / 3600));
    for (let i = 0; i < g.attributes.position.count; i += stride) {
      const v = V().fromBufferAttribute(g.attributes.position, i),
        n = V().fromBufferAttribute(g.attributes.normal, i);
      const depth = g.attributes.cavity.getX(i);
      const score =
        1.5 * Math.min(depth, 0.55) -
        Math.abs(depth - [0.86, 0.41, 0.23, 1, 0][p.spot || 0]) +
        0.17 * n.dot(eye) +
        0.04 * n.y +
        (0.06 * v.y) / radius -
        (p.spot
          ? 0
          : (0.68 * v.clone().cross(eye).lengthSq()) / (radius * radius));
      pool.push({ score, v, n });
    }
    pool.sort((a, b) => b.score - a.score);
    for (const c of pool.slice(0, 16)) {
      const world = c.v.clone().applyMatrix4(mesh.matrixWorld);
      const look = c.n.clone().lerp(eye, 0.68).normalize();
      ray.set(
        world.clone().addScaledVector(look, 3 * radius),
        look.clone().negate(),
      );
      const test = ray.intersectObject(mesh)[0];
      if (test && test.point.distanceTo(world) < 0.035 * radius) {
        at = c.v;
        normal = look;
        break;
      }
    }
    if (!at) {
      at = pool[0].v;
      normal = eye;
    }
    at.applyMatrix4(mesh.matrixWorld);
    normal.transformDirection(mesh.matrixWorld);
  }
  const dir = normal
    .lerp(V(-0.33, 1, 0.64).normalize(), point ? 0.12 : 0)
    .normalize();
  const distance = radius * p.zoom * (p.spot === 4 ? 0.004 : 0.0145);
  const origin = at.clone().addScaledVector(dir, radius * 3);
  ray.set(origin, dir.clone().negate());
  const front = ray.intersectObject(mesh)[0];
  if (front) at = front.point;
  fly(at.clone().addScaledVector(dir, distance), at);
}
export function leave() {
  if (rest) {
    restore(rest, true);
    rest = null;
  }
}
export function toggle() {
  paused = !paused;
  return paused;
}
export function pausedNow() {
  return paused;
}
export function zoomBy(f) {
  camera.position.sub(orbit.target).multiplyScalar(f).add(orbit.target);
}
export function scanNow() {
  phase = 0;
}
orbit.addEventListener("start", () => {
  drag = true;
  gsap.killTweensOf([camera.position, orbit.target]);
});
orbit.addEventListener("end", () => {
  drag = false;
  lastInput = performance.now();
});
let kick = 0;
canvas.onpointermove = (e) => {
  pointer.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
  kick = Math.min(0.09, kick + Math.abs(e.movementX) * 0.0005);
};
const lastSafe = V();
import { landing, aim, front, piece } from './landing.js'
let coverZoom=1;
let ratio = 1;
function resize(w, h) {
  renderer.setSize(w, h, false);
  target.setSize(w, h);
  postU.px.value.set(1 / w, 1 / h);
  camera.aspect = w / h;
}
export function resizeScreen() {
  ratio = Math.min(devicePixelRatio, innerWidth < 760 ? 1.4 : 2);
  resize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio));
}
resizeScreen();
let calls = 0;
function paint(p, dt = 0, full = false) {
  if (!mesh) return;
  const [w, h] = framing(),
    W = innerWidth,
    H = innerHeight;
  goal = W - w;
  const ease = full || reduced ? 1 : 1 - Math.exp(-dt * 10);
  shift += (goal - shift) * ease;
  coverZoom+=(front-coverZoom)*(reduced?1:1-Math.exp(-dt*6))
  const portrait=W<=H
  camera.zoom=1+landing*((portrait?.73:.78)-1+coverZoom*(portrait?2.45:1.82))
  postU.edition.value.set(landing,front?-1:piece,reduced?0:elapsed)
  camera.setViewOffset(
    W,
    H,
    full ? 0 : shift * 0.5 * (1-landing),
    full ? 0 : (H - h) * 0.5 * (1-landing) + H*landing*((portrait?.09:.035)+coverZoom*(portrait?.46:.58)),
    W,
    H,
  );
  camera.near = Math.max(0.002, orbit.getDistance() * 0.002);
  camera.updateProjectionMatrix();
  const deep = p.env === 1,
    section = p.view === 2 || (p.view === 3 && p.style === 6),
    macroView = p.view === 1;
  const moving = !paused && !drag && performance.now() - lastInput > 700;
  const free = !document.body.dataset.tool && moving && !p.view;
  if (moving) {
    elapsed += dt;
    phase += dt;
  }
  orbit.enableZoom = !section;
  orbit.autoRotate = free && p.spin;
  orbit.autoRotateSpeed = p.orbitSpeed * 0.06;
  orbit.mouseButtons.LEFT = macroView ? T.MOUSE.PAN : T.MOUSE.ROTATE;
  orbit.minDistance = macroView ? 0.055 : radius * 0.6;
  orbit.maxDistance = radius * 15;
  orbit.maxPolarAngle = deep ? Math.PI : Math.PI * 0.493;
  orbit.update(dt);
  if (macroView && !gsap.isTweening(camera.position) && !drag) {
    const d = camera.position.clone().sub(orbit.target),
      dist = d.length();
    if (dist > 0) {
      const rayCheck = new T.Raycaster(
        orbit.target.clone().addScaledVector(d, (3 * radius) / dist),
        d.clone().normalize().negate(),
      );
      if (lastSafe.distanceToSquared(camera.position) > 0.0001) {
        const hit = rayCheck.intersectObject(mesh)[0];
        if (hit && hit.distance < 3 * radius - dist + 0.04) {
          camera.position.copy(hit.point).addScaledVector(d, 0.055 / dist);
          orbit.target.copy(hit.point);
        }
        lastSafe.copy(camera.position);
      }
    }
  }

  const time = elapsed * p.floatSpeed * 0.015;
  if (galleryMix === undefined || full || reduced) galleryMix = deep ? 0 : 1;
  galleryMix = T.MathUtils.clamp(
    galleryMix + ((deep ? -1 : 1) * dt) / 1.28,
    0,
    1,
  );
  const blend = galleryMix * galleryMix * (3 - 2 * galleryMix);
  space.visible = blend < 1 && landing<1;
  shardMat.opacity = 1 - blend;
  dots.material.opacity = 0.8 * (1 - blend);
  scene.background.setScalar(0.002 + blend * 0.96);
  coreSettings(u, p);
  floor.visible = false;
  updateLand(p, floor.position.y, elapsed, blend);

  const drift = free ? (1 - blend) * p.float * 0.0013 : 0;
  const inertia =
    macroView || blend === 1 ? 1 : 1 - Math.exp(-dt * (13 - p.inertia * 0.1));
  kick *= 1 - inertia;
  root.position.y +=
    (drift * (Math.sin(time) + kick * 8) - root.position.y) * inertia;
  const follow = deep && free ? p.parallax * 0.003 : 0;
  root.rotation.x +=
    (aim.y * landing * .36 + pointer.y * follow + drift * Math.sin(time * 0.56) - root.rotation.x) *
    inertia;
  root.rotation.y +=
    (aim.x * landing * .88 + pointer.x * follow + drift * Math.cos(time * 0.38) - root.rotation.y) *
    inertia;
  root.rotation.z +=
    (drift * Math.sin(time * 0.37) - root.rotation.z) * inertia;
  motes.forEach((cloud, i) => {
    cloud.visible = !p.view && p.stars > 0;
    const t = reduced ? 0 : elapsed;
    cloud.rotation.y = t * (0.009 + i * 0.006);
    cloud.position.y = 0.105 * Math.sin(t * 0.19 + i * 2);
    cloud.material.opacity =
      (1 - blend) * p.stars * 0.0024 * (1 + 0.18 * Math.sin(t * 0.6 + i));
  });
  dots.geometry.setDrawRange(0, 55 * p.stars);
  dots.rotation.y = elapsed * 0.001 + pointer.x * follow * 0.2;
  dust.visible = deep && !p.view;
  dust.scale.setScalar(1 + 0.02 * Math.sin(time));
  dust.rotation.y = 0.016 * Math.sin(time);
  debris.forEach(({ obj, phase, r, speed, tilt }, i) => {
    obj.visible = i < p.debris;
    const a = phase + elapsed * speed * p.speed * 0.02;
    obj.position.set(
      Math.cos(a) * r,
      Math.sin(a) * r * tilt,
      Math.sin(a) * r - 1.65,
    );
    obj.rotation.y = a;
  });
  key.position.copy(axis({ az: p.sun, el: p.alt })).multiplyScalar(8);
  key.intensity = p.key * (0.036 - 0.011 * blend);
  sky.intensity = p.fill * (deep ? 0.008 : 0.009);
  rim.intensity = p.rim * (0.052 - 0.029 * blend);
  key.color
    .set(p.light)
    .multiply(
      new T.Color().setRGB(
        Math.min(1, 6500 / p.temp),
        1,
        Math.min(1, p.temp / 6500),
      ),
    );
  key.shadow.radius = p.shadow * 0.065;
  Object.assign(mat, {
    roughness: p.rough * 0.01,
    metalness: p.metal * 0.01,
    envMapIntensity: p.reflect * (0.004 - 0.001 * blend),
    emissiveIntensity: p.glow * 0.01,
  });
  mat.color.set(p.color);
  mat.emissive.set(p.emission);
  const style = p.view === 3 ? p.style : 0;
  mesh.material = style === 1 ? wire : mat;
  mesh.visible = style !== 2 && !document.body.dataset.layer;
  cloud.visible = style === 2;
  const normal = [
    V(1, 0, 0),
    V(0, 1, 0),
    V(0, 0, 1),
    axis({ az: p.cutAngle, el: p.cutEl }),
  ][p.cutAxis];
  if (!p.reverse) normal.negate();
  const range = size.dot(
    V(Math.abs(normal.x), Math.abs(normal.y), Math.abs(normal.z)),
  );
  plane.set(normal, (0.5 - p.cut * 0.01) * range);
  mat.clippingPlanes = section ? [plane] : null;
  cap.visible = section && p.cap;
  for (const st of stencils) st.visible = cap.visible;
  cap.position.copy(normal).multiplyScalar(-plane.constant);
  cap.quaternion.setFromUnitVectors(V(0, 0, 1), normal);
  cap.material.color.set(p.scanColor).multiplyScalar(0.095);
  const active = style !== 6 && p.view === 3;
  const duration = 9 - p.scanSpeed * 0.077;
  const progress =
    ((phase + duration * 0.42) % (duration + (p.view === 3 ? 0 : p.interval))) /
    duration;
  const values = {
    flowTime: elapsed * p.waterSpeed * 0.005,
    water: p.waterOn ? blend * p.waterPower * 0.018 : 0,
    waveSize: 9 - p.waterSize * 0.076,
    softLight: 15 - p.softLight * 0.125,
    waterAngle: (p.waterAngle * Math.PI) / 180,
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
    mode: Math.max(0, style - 2) % 4,
    spacing: p.spacing * 0.001,
    beam: section
      ? -plane.constant
      : active
        ? (progress * 2 - 1) * radius
        : 100,
    band: section ? 0.004 : Math.max(0.0005, p.band * 0.0003),
    strength: section ? +p.edge : p.strength * 0.035,
  };
  for (const name in values) u[name].value = values[name];
  u.axis.value.copy(
    section ? normal : [V(0, 1, 0), V(1, 0, 0), V(0, 0, 1)][p.scanAxis],
  );
  u.tint.value.set(p.scanColor);
  postU.strength.value = p.bloom * 0.01;
  postU.blur.value = macroView ? p.dof * 0.04 : 0;
  postU.focus.value = orbit.getDistance() * p.focus * 0.01;
  postU.clip.value.set(camera.near, camera.far);
  postU.expGain.value = p.exposure * 0.01;
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  calls = renderer.info.render.calls;
  renderer.setRenderTarget(null);
  renderer.render(post, flat);
}
export function loop(get) {
  let cost = 0,
    frames = 0;
  const gl = renderer.getContext();
  let fence = null;
  renderer.setAnimationLoop(() => {
    // Avoid queuing more frames than the GPU can process.
    if (fence) {
      const status = gl.clientWaitSync(fence, 0, 0);
      if (status === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(fence);
      fence = null;
    }
    if (
      !mesh ||
      document.hidden ||
      document.querySelector("dialog.museum[open],#exhibit[open]")
    )
      return;

    const raw = clock.getDelta(),
      dt = Math.min(raw, 0.1);
    const output = document.querySelector("#runtime");
    if (output && get().stats)
      output.textContent =
        (1 / raw).toFixed(1) +
        " FPS  ·  " +
        Math.round(raw * 1000) +
        " ms  ·  " +
        calls +
        " draws";
    if (frames === 4 && raw > 0.35 && ratio > 0.85) {
      ratio = Math.min(0.72, 1100 / innerWidth);
      resize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio));
    }
    paint(get(), dt);
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (mesh && frames++ < 90) cost += dt;
    if (frames === 90 && cost > 3.6 && ratio > 1) {
      ratio = 1;
      resize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio));
    }
  });
}
export function png(p, width) {
  const old = renderer.getSize(new T.Vector2());
  try {
    resize(width, Math.round((width * innerHeight) / innerWidth));
    paint(p, 0, true);
    return canvas.toDataURL("image/png");
  } finally {
    resize(old.x, old.y);
    paint(p);
  }
}
export function geometrySafe() {
  return !!mesh;
}

export { camera, scene, root, mesh };
