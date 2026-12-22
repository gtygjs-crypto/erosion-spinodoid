import * as T from "three";

// Angular sky with slow cloud drift, ribbons and meteors.
export function noiseTexture() {
  const field = new Float32Array(512 * 512);
  let seed = 74123;
  for (let n = 4; n <= 256; n *= 2) {
    const grid = Float32Array.from(
      { length: n * n },
      () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    );
    const mix = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t);
    for (let i = 0; i < field.length; i++) {
      const x = ((i % 512) * n) / 512,
        y = ((i >> 9) * n) / 512,
        a = Math.floor(x),
        b = Math.floor(y),
        c = (a + 1) % n,
        d = (b + 1) % n;
      field[i] +=
        (mix(
          mix(grid[b * n + a], grid[b * n + c], x - a),
          mix(grid[d * n + a], grid[d * n + c], x - a),
          y - b,
        ) *
          2) /
        n;
    }
  }
  const cloudMap = new T.DataTexture(
    Uint8Array.from(field, (v) => v * 255),
    512,
    512,
    T.RedFormat,
  );
  cloudMap.magFilter = cloudMap.minFilter = T.LinearFilter;
  cloudMap.wrapS = cloudMap.wrapT = T.RepeatWrapping;
  cloudMap.needsUpdate = true;
  return cloudMap;
}
export function nightSky(scene, cloudMap = noiseTexture()) {
  const time = { value: 0 },
    fade = { value: 0 };
  const sky = new T.Mesh(
    new T.SphereGeometry(68, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { fade, seconds: time, clouds: { value: cloudMap } },
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;uniform float fade,seconds;
 float hash(vec2 x){vec3 p=fract(x.xyx*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 uniform sampler2D clouds;
 float fb(vec2 p){return texture2D(clouds,p*.25).r;}
 void main(){
 vec3 d=normalize(dir);vec2 v=d.xy+d.z*vec2(.24,-.31);
 float n=fb(v*5.3+3.8);
 float cloud=fb(v*9.+n*2.1+.026*vec2(sin(seconds*.024),cos(seconds*.019)-1.));
 float band=exp(-6.*abs(d.y+.42*d.x+.30+(n-.5)*.52));
 vec3 col=vec3(.003,.004,.007)+vec3(.028,.047,.064)*band*(.18+2.9*cloud*cloud)*smoothstep(.13,.68,n);
 // Sparse, feathered light ribbons behind the specimen.
 float epoch=floor((seconds+16.)/21.);
 float t=(mod(seconds+16.,21.)-1.5*hash(vec2(epoch,7.)))/6.;
 if(t>0. && t<1.){
   float q=d.y+.19*d.x+.06*d.x*d.x+.19-.12*hash(vec2(epoch,1.))-.048*t;
   float dx=d.x-mix(-.65,.65,t);
   float veil=sin(t*3.14159)*exp(-10.*dx*dx);
   col+=vec3(.032,.05,.064)*veil*(exp(-abs(q)*92.)+.22*exp(-abs(q)*23.));
 }
 float cycle=floor((seconds+14.)/19.);
 float age=mod(seconds+14.,19.)-3.*hash(vec2(cycle,9.));
 if(age<1.35 && age>0. && d.z<0.){
 vec2 p=d.xy-vec2(hash(vec2(cycle,3.))*.65-.32,-.32+hash(vec2(5.,cycle))*.12);
 p=mat2(.84,.54,-.54,.84)*p;
 float tail=(age-.6)*.37-p.x;
 float a=max(.00042,fwidth(p.y));
 col+=vec3(.38,.48,.56)*sin(age*2.327)*exp(-abs(p.y)/a)*exp(-max(tail,0.)*32.)*smoothstep(-.003,.001,tail);
 }
 gl_FragColor=vec4(mix(col,vec3(.96),fade),1.);}`,
    }),
  );
  scene.add(sky);
  return (blend, t) => {
    fade.value = blend;
    sky.visible = blend < 1;
    sky.rotation.y = 0.012 * Math.sin(t * 0.026);
    time.value = t;
  };
}
