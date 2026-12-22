import { nightSky } from "./atmosphere.js";
import * as T from "three";
export const caustic = `
uniform float flowTime,water,waveSize,softLight,waterAngle;
float caustic(vec3 p){
 vec2 v=(p.xz+p.y*vec2(cos(waterAngle),sin(waterAngle))*.67)*waveSize;
 float t=flowTime*(1.22+.14*sin(p.x*.8+p.z*.35)*cos(flowTime*.15)/(1.+flowTime*.02));
 vec2 w=p.xz+vec2(.08*t,-.045*t);
 float poolMask=.5+.27*sin(w.x*1.07+w.y*.59+sin(w.y*.9))+.23*cos(w.y*1.24-w.x*.83);
 v+=1.6*sin(.36*v.yx+.24*t)+.85*cos(.52*v.xy-.19*t);
 vec2 q=v+.35*sin(v.yx*1.6+t)+.16*cos(v.xy*2.2-t*.48);
 float a=sin(q.x+.63*sin(q.y*1.7-t))+cos(q.y+t*.51);
 float b=cos(q.x*1.63+t*.45)+sin(q.y*1.71+.63*sin(q.x-t*.62));
 return water*(.012+1.64*smoothstep(.35,.8,poolMask))*(.6*exp(-abs(a)*softLight)+.3*exp(-abs(b)*softLight*1.9)+.27*exp(-abs(a+b)*2.));
}`;
export function landscape(scene, u) {
  const sky = nightSky(scene);
  const wall = new T.MeshStandardMaterial({ color: 0xe2e5e3, roughness: 0.98 });
  wall.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader =
      "varying vec3 wp;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;",
      );
    s.fragmentShader =
      "varying vec3 wp;\n" +
      caustic +
      "\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>\nfloat ray=wp.x+.46*wp.z+.12*sin(flowTime*.35);
 float haze=.23*exp(-pow(abs(ray+2.)*.88,2.))+.12*exp(-abs(ray+3.4)*3.)+.15*exp(-abs(ray-2.2)*1.6);
 float contact=1.-.31*exp(-dot(wp.xz,wp.xz)*.94);
 diffuseColor.rgb*=contact;
 diffuseColor.rgb*=vec3(.475,.505,.51)+haze+vec3(.88,1.,.97)*2.35*caustic(wp);`,
      );
  };
  let gallery = new T.Mesh(new T.PlaneGeometry(160, 160), wall);
  gallery.rotation.x = -Math.PI / 2;
  gallery.receiveShadow = true;
  scene.add(gallery);
  const rays = new T.Mesh(
    new T.PlaneGeometry(28, 11),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { uTime: u.flowTime },
      vertexShader:
        "varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform float uTime;
 void main(){float x=v.x-v.y*.48+.1*sin(uTime*.5);float a=.14*exp(-abs(x-1.)*1.65)+.065*exp(-abs(x+.25)*5.)+.12*exp(-abs(x+3.5)*.84);
 gl_FragColor=vec4(.91,.98,1.,a*smoothstep(-5.5,-3.8,v.y)*(1.-smoothstep(3.,5.5,v.y)));}`,
    }),
  );
  scene.add(rays);
  rays.position.set(0, 4.6, -1.8);
  const white = new T.Fog(0xf3f7f6, 7.8, 16);
  wall.transparent = true;
  return (p, y, t, mix) => {
    sky(mix, t);
    gallery.visible = rays.visible = mix > 0;
    gallery.position.y = y;
    wall.opacity = mix;
    white.far = 16 + 120 * (1 - mix);
    scene.fog = mix > 0 ? white : null;
  };
}
