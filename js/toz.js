// Ay tozu. Hava olmadığından toz bulut olmaz, asılı kalmaz, savrulmaz: her tane taş gibi parabol çizip yere düşer.
// Uçuş tamamen ekran kartında hesaplanır; işlemci yalnızca yeni tanelerin çıkış yerini, hızını ve anını yazar.
import * as T from '../lib/three.module.min.js';
import { ortak } from './arazi.js';
import { YAKIN } from './veri.js';
import { gurultuDoku } from './gok.js';
import { G } from './gezgin.js';
const kucuk = matchMedia('(pointer:coarse)').matches;
const GOLGE = `uniform sampler2D uGolge,uGH;uniform mat4 uGM;uniform float uGolgeVar,uGHVar;
#include <packing>
float golge(vec3 p){vec2 u=p.xz/${YAKIN}.+.5;float s=1.;if(uGolgeVar>0.&&u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.)s=textureLod(uGolge,u,0.).r;
 if(uGHVar>0.){vec4 q=uGM*vec4(p,1.);if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.&&q.z<1.)s*=step(q.z-.001,unpackRGBAToDepth(textureLod(uGH,q.xy,0.)));}return s;}`;

export class Toz {
  constructor(sahne, yuks) {
    this.yuks = yuks; this.zaman = { value: 0 }; this.olcek = { value: 600 }; this.i = 0; this.son = -99; gurultuDoku();
    const n = this.n = kucuk ? 2600 : 9000, g = this.g = new T.BufferGeometry(), oz = (ad, b) => { const a = new T.BufferAttribute(new Float32Array(n * b), b).setUsage(T.DynamicDrawUsage); g.setAttribute(ad, a); return a; };
    this.p = oz('position', 3); this.v = oz('hiz', 4); this.b = oz('hal', 3); this.v.array.fill(-1e5);    // hiz: xyz + doğuş anı; hal: yarıçap, saydamlık, zemin yüksekliği
    const u = { uZaman: this.zaman, uOlcek: this.olcek }; for (const k of ['uGunes', 'uGunIsik', 'uGokIsik', 'uGolge', 'uGH', 'uGM', 'uGolgeVar', 'uGHVar']) u[k] = ortak[k];
    this.m = new T.Points(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 hiz;attribute vec3 hal;uniform float uZaman,uOlcek;uniform vec3 uGunes,uGunIsik,uGokIsik;varying vec4 r;varying float ince;${GOLGE}
       void main(){float t=uZaman-hiz.w;vec3 w=position+hiz.xyz*t;w.y-=${(G / 2).toFixed(3)}*t*t;gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;r=vec4(0.);ince=0.;if(t<0.||t>9.||w.y<hal.z-.03)return;
        vec4 q=viewMatrix*vec4(w,1.);if(q.z>-.2)return;float R=hal.x*(1.+min(t,1.5)*(hal.x>.03?1.6:0.)),px=R*2.*uOlcek/-q.z;vec3 v=normalize(w-cameraPosition);float c=dot(v,uGunes);
        gl_Position=projectionMatrix*q;gl_PointSize=clamp(px,1.3,220.);float s=golge(w);ince=step(hal.x,.03);
        r=vec4(vec3(.235,.226,.212)*(uGunIsik*s*(.30+.16*c*c+.55*pow(max(c,0.),6.))+uGokIsik*.9)*(ince>.5?1.1:1.),hal.y*min(1.,px/1.3)*smoothstep(.6,3.5,-q.z)*(hal.x>.03?1./(1.+t*2.2):1.));}`,
      fragmentShader: `varying vec4 r;varying float ince;void main(){float k=length(gl_PointCoord-.5)*2.;if(k>1.)discard;float a=r.a*mix((1.-k*k)*(1.-k*k),smoothstep(1.,.6,k),ince);if(a<.003)discard;gl_FragColor=vec4(r.rgb,a);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }` }));
    this.m.frustumCulled = false; this.m.renderOrder = 3; sahne.add(this.m);
  }
  tane(x, y, z, vx, vy, vz, R, a, yer) {
    const i = this.i; this.i = (i + 1) % this.n; this.p.setXYZ(i, x, y, z); this.v.setXYZW(i, vx, vy, vz, this.zaman.value + Math.random() * .03); this.b.setXYZ(i, R, a, yer); this.kirli = true; this.son = this.zaman.value;
  }
  // Tekerlek: x, z değme noktası; hx, hz aracın hızı (m/s). Çamurluk çoğunu tutar, kalanı arkada horoz kuyruğu gibi yükselir.
  cikar(x, z, hx, hz, guc) {
    const r = Math.random, y = this.yuks(x, z), h = Math.hypot(hx, hz) || 1, ux = hx / h, uz = hz / h; h > 0;
    for (let i = 0; i < 9; i++) { const s = r() * r(), ileri = h * (.05 + .42 * r()), yan = (r() - .5) * h * .22, yuk = h * (.06 + .36 * s) * (.5 + guc * .5) + .1, kum = i < 4, q = (r() - .5) * .22;
      this.tane(x - uz * q - ux * .1, y + .02, z + ux * q - uz * .1, ux * ileri - uz * yan, yuk, uz * ileri + ux * yan, kum ? .005 + .008 * r() : .05 + .07 * r(), kum ? .9 : .09 + .10 * guc, y); }
  }
  // Ayak: her yöne alçak, yayvan bir halka
  ayak(x, z, guc) { const r = Math.random, y = this.yuks(x, z); for (let i = 0; i < 16; i++) { const a = r() * 6.283, h = (.25 + r()) * guc, kum = i % 2; this.tane(x + Math.cos(a) * .1, y + .02, z + Math.sin(a) * .1, Math.cos(a) * h, .2 + .5 * r() * guc, Math.sin(a) * h, kum ? .004 + .006 * r() : .04 + .04 * r(), kum ? .9 : .07, y); } }
  guncelle(dt, t, gok, h) {
    this.zaman.value = t; this.olcek.value = h * .9; this.m.visible = t - this.son < 9;
    if (this.kirli) { this.kirli = false; this.p.needsUpdate = this.v.needsUpdate = this.b.needsUpdate = true; }
  }
}
