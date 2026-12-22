import { caustic } from "./land.js";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
export function studio(renderer) {
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  room.children[0].intensity = 45;
  for (const obj of room.children)
    if (obj.material?.emissive) obj.material.emissive.multiplyScalar(0.42);
  const map = pm.fromScene(room, 0.038).texture;
  room.dispose();
  pm.dispose();
  return map;
}
export const materials = [
  ["黑钛", "#393c41", 83, 54, 93],
  ["天然砂岩", "#ad8d72", 1, 87, 0],
  ["黑色水泥", "#282727", 2, 84, 89],
  ["浅灰矿石", "#bdbdb9", 4, 79, 0],
  ["银色金属", "#dededf", 97, 21, 68],
  ["磨砂金属", "#97989a", 91, 66, 43],
  ["矿岩 · 拉丝内核", "#424346", 5, 86, 100],
];
export function preset(id) {
  const [, color, metal, rough, coat] = materials[id];
  return {
    material: id,
    core: id === 2 ? "#929aa0" : "#959da5",
    coreMetal: 97,
    coreRough: id === 2 ? 33 : 31,
    transition: 37,
    brush: 52,
    flow: 58,
    flowAngle: 12,
    polish: 55,
    color,
    metal,
    rough,
    coat,
    reflect: id === 0 ? 57 : 100,
    grain: 55,
    grit: id === 1 ? 87 : 69,
    bump: id === 1 ? 59 : 41,
    variation: 45,
    layers: 23,
    glow: id === 0 ? 5 : 0,
    emission: "#b4d9ff",
  };
}
const noise = `
float hash3(vec3 p){
 p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);
}
float rockNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+1.),f.x),f.y),f.z);
}`;
export function sculpture() {
  const mat = new T.MeshPhysicalMaterial({ anisotropy: 0.45 });
  const params = {
    coreColor: new T.Color(),
    alloy: 1,
    finish: 0.26,
    feather: 0.4,
    brushFreq: 300,
    grainSeed: 0,
    trend: new T.Vector3(),
    flowTime: 0,
    water: 0,
    waveSize: 1,
    softLight: 1,
    waterAngle: 0,
    flow: 0,
    polish: 0,
    grain: 1,
    grit: 1,
    bump: 1,
    variation: 1,
    layers: 1,
    coat: 1,
    ao: 1,
    mode: 0,
    spacing: 1,
    beam: 5,
    band: 0.02,
    strength: 1,
    axis: new T.Vector3(),
    tint: new T.Color(),
    sand: 0,
  };
  const uniforms = Object.fromEntries(
    Object.entries(params).map(([name, value]) => [name, { value }]),
  );
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      "attribute float cavity; varying vec3 localN; varying vec3 baseDir; varying vec3 auxDir; uniform vec3 trend; varying float pit; varying vec3 localP;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 localN=normal;
 vec3 aux=normalize(cross(trend,abs(trend.y)<.96?vec3(0,1,0):vec3(1,0,0)));
 baseDir=normalMatrix*trend;auxDir=normalMatrix*aux;localP=position;pit=cavity;`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_fragment>",
      T.ShaderChunk.lights_physical_fragment.replace(
        "vec2 anisotropyV = anisotropyVector;",
        "vec2 anisotropyV=vec2(flow*polished*valid*.88,0.);",
      ),
    );
    shader.fragmentShader =
      `varying float pit; varying vec3 localP;
 varying vec3 localN,baseDir,auxDir;
 uniform vec3 trend,coreColor;
 uniform float alloy,finish,feather,brushFreq,grainSeed;
 uniform float grain,grit,bump,variation,layers,coat,ao,mode,spacing,beam,band,strength,sand;
 uniform vec3 axis,tint;
 ${noise}
 ${caustic}
 uniform float flow,polish;
 ` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 vec3 P=localP+grainSeed;
 float n=rockNoise(P*3.1),m=rockNoise(P*14.+n*2.);
 float vein=abs(sin(P.y*8.+P.x*1.7+n*2.+m*.22));
 float fine=rockNoise(P*55.+m);
 float gritN=rockNoise(P*grain);
 float fleck=rockNoise(P*grain*2.17);
 diffuseColor.rgb*=1.+grit*(.68*(fleck-.5)-.39*smoothstep(.76,.96,gritN));
 float mineral=(n-.5)*.8+(m-.5)*.56+(fine-.5)*.45;
 float polished=coat*smoothstep(.09,.31+.45*feather,pit*(.84+.32*m));
 vec3 transverse=normalize(cross(trend,abs(trend.y)<.96?vec3(0,1,0):vec3(1,0,0)));
 vec3 warpP=P+.012*sin(P.yzx*6.);
 vec3 brushUV=vec3(dot(warpP,trend)*.019,dot(warpP,transverse),dot(warpP,cross(trend,transverse)))*brushFreq;
 float hair=(rockNoise(brushUV)-.5)/(1.+length(fwidth(brushUV))*.32);
 float tooth=hair*flow*1.9+.13*(gritN-.5);
 diffuseColor.rgb*=max(.16,1.+variation*mineral+grit*(gritN-.5)*.75+layers*(vein-.6)*.48);
 diffuseColor.rgb=mix(diffuseColor.rgb,coreColor*(1.+.31*tooth),pow(polished,3.5));
 diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.63,.37),sand*(1.-smoothstep(.01,.14,vein))*m);
 diffuseColor.rgb*=1.-.8*ao*pit*pit;
 `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
 roughnessFactor=clamp(mix(roughnessFactor,finish+.13*(.5-polish)+.10*(m-.5)+.21*tooth,polished)+.23*(fine-.5)*grit*(1.-polished),.08,1.);`,
        )
        .replace(
          "#include <metalnessmap_fragment>",
          `#include <metalnessmap_fragment>
 metalnessFactor=mix(metalnessFactor,alloy,polished);`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
 vec3 chips=vec3(fine,gritN,rockNoise(P*grain+14.))-.5;
 vec3 refDir=normalize(baseDir+.09*sin(6.*P.z)*auxDir);
 vec3 tangentV=refDir-normal*dot(normal,refDir);
 float valid=smoothstep(.001,.12,length(tangentV));
 if(length(tangentV)<.001)tangentV=auxDir;
 tangentV=normalize(tangentV);
 vec3 crossV=normalize(cross(normal,tangentV));
 normal=normalize(normal+chips*bump*(.78-.73*polished)+crossV*tooth*.073*polished);
 tbn=mat3(normalize(cross(crossV,normal)),crossV,normal);
 totalEmissiveRadiance*=pit*.23;
 `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
 outgoingLight*=1.-.53*pit*pit*polished;
 if(water>0.){
   vec3 wn=inverseTransformDirection(normal,viewMatrix);
   vec3 ray=normalize(vec3(-.67*cos(waterAngle),1.,-.67*sin(waterAngle)));
   float lit=smoothstep(.0,.85,dot(wn,ray))*(1.-.92*pit);
   outgoingLight+=(diffuseColor.rgb*.63+vec3(.056,.059,.058))*caustic(localP)*lit;
 }
 float level=localP.y/spacing;
 float stripe=1.-smoothstep(0.,max(.001,fwidth(level)),abs(fract(level)-.5));
 if(mode==1.)outgoingLight=vec3(.038+stripe*.84);
 if(mode==2.)outgoingLight=normal*.5+.5;
 if(mode==3.)outgoingLight=vec3(1.-smoothstep(0.,8.,length(vViewPosition)));
 float distBeam=abs(dot(localP,axis)-beam);
 outgoingLight+=tint*strength*(exp(-distBeam/band)*2.5+stripe*.55*exp(-distBeam/(band*6.)));
 #include <opaque_fragment>`,
        );
  };
  return { mat, uniforms };
}

export function coreSettings(u, p) {
  u.coreColor.value.set(p.core);
  u.alloy.value = p.coreMetal * 0.01;
  u.finish.value = p.coreRough * 0.01;
  u.feather.value = p.transition * 0.01;
  u.brushFreq.value = ((230 + p.brush * 6) * 100) / p.specimen;
  u.grainSeed.value = (p.seed % 137) * 0.047;
  const a = ((p.flowAngle + p.az * 0.25) * Math.PI) / 180;
  u.trend.value
    .set(
      Math.cos(a),
      Math.sin(a) + (p.shape === 1 ? 2 : 0.22),
      0.28 + p.el * 0.003,
    )
    .normalize();
}

// glTF cannot run our fragment shader. Partition triangles into two PBR primitives.
export function portableMesh(g, p) {
  const copy = g.clone(),
    index = copy.index?.array,
    mask = g.attributes.cavity.array;
  const shell = new T.MeshStandardMaterial({
    color: p.color,
    metalness: p.metal / 100,
    roughness: p.rough / 100,
  });
  copy.deleteAttribute("cavity");
  if (!copy.index || !p.coat) return new T.Mesh(copy, shell);
  const groups = [[], []];
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2];
    groups[
      Number((mask[a] + mask[b] + mask[c]) / 3 > 0.2 + 0.002 * p.transition)
    ].push(a, b, c);
  }
  if (!groups[1].length) return new T.Mesh(copy, shell);
  copy.clearGroups();
  index.set(groups[0]);
  index.set(groups[1], groups[0].length);
  copy.addGroup(0, groups[0].length, 0);
  copy.addGroup(groups[0].length, groups[1].length, 1);
  const t = p.coat / 100;
  const core = new T.MeshStandardMaterial({
    color: shell.color.clone().lerp(new T.Color(p.core), t),
    metalness: T.MathUtils.lerp(shell.metalness, p.coreMetal / 100, t),
    roughness: T.MathUtils.lerp(shell.roughness, p.coreRough / 100, t),
  });
  return new T.Mesh(copy, [shell, core]);
}
