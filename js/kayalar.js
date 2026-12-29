// Yüzeydeki kayalar, taşlar ve çakıllar
import * as T from '../lib/three.module.min.js';
import { ayMalzeme, ortak } from './arazi.js';
import { zar, dunya } from './veri.js';

// 16 biçim, her biri merkezden bakınca tek yüzeyli: r(yön). Biçimler ekran kartına sekizyüzlü açılımla doku olarak gider;
// bütün ayrıntı düzeyleri aynı normal dokusunu kullandığı için düzey değişimi göze batmaz ve hepsi birkaç çizim çağrısıyla biter.
// ek: yakın plan dokusu (0 tane, 1 gaz kabarcığı oyuğu, 2 katman). sy: basıklık, en: en/boy oranı, gom: toprak çizgisi (-1 taban, 1 tepe)
const bic = (tur, ek, sy, en, gom) => ({ tur, ek, sy, en, gom });
const BICIM = [
  bic('kose', 0, [.6, .95], [.7, 1], [-.4, .05]), bic('kose', 0, [.55, .85], [.6, .95], [-.4, .1]), bic('kose', 0, [.5, .8], [.65, 1], [-.35, .15]), bic('catlak', 0, [.65, .95], [.7, 1], [-.35, .05]),
  bic('ruzgar', 0, [.55, .85], [.55, .8], [-.3, .1]), bic('ruzgar', 0, [.45, .75], [.5, .8], [-.3, .1]),
  bic('kabarcik', 1, [.6, .9], [.7, 1], [-.4, .05]), bic('kabarcik', 1, [.55, .85], [.65, 1], [-.4, .1]), bic('oyuk', 1, [.6, .85], [.75, 1], [-.3, .1]),
  bic('levha', 2, [.2, .36], [.6, .95], [-.3, .3]), bic('levha', 2, [.18, .32], [.55, .9], [-.3, .35]), bic('katman', 2, [.4, .65], [.6, .9], [-.3, .15]),
  bic('yuvar', 0, [.6, .85], [.7, .95], [-.4, .1]), bic('yuvar', 0, [.5, .75], [.6, .9], [-.4, .1]),
  bic('kirik', 0, [.4, .7], [.5, .85], [-.35, .1]), bic('kirik', 0, [.35, .6], [.45, .8], [-.35, .1]),
];
// Bölge karakteri. aile: biçim sırasıyla ağırlıklar; boy: küçükten büyüğe her sınıfın payı; renk: iki uç (doğrusal); toz: rengi ve miktarı
const BOLGE = {
  taurus: { aile: [3, 3, 3, 1.5, 0, 0, 1.5, 1, .6, 0, 0, .3, 2.5, 2, 1.5, 1.5], boy: [1.1, 1, .8, .5, .26, .11, .045, .012], renk: [[.105, .102, .097], [.300, .292, .276]], toz: [.185, .179, .168], tozluk: .42 },
};
const { floor, hypot, min, max, abs, sqrt, PI } = Math, ys = (a, b, v) => { v = max(0, min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, kar = (a, b, u) => a + (b - a) * u;
function g2(x, z, t) { const X = floor(x), Z = floor(z); let u = x - X, v = z - Z; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); return kar(kar(zar(X, Z, t), zar(X + 1, Z, t), u), kar(zar(X, Z + 1, t), zar(X + 1, Z + 1, t), u), v); }
const g3 = (x, y, z, t) => { const Y = floor(y); let v = y - Y; v *= v * (3 - 2 * v); return kar(g2(x, z, t + Y * 57), g2(x, z, t + Y * 57 + 57), v) - .5; };
const uret = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- Biçimler ----
function bicimKur(no) {
  const { tur } = BICIM[no], r = uret(no * 7919 + 11), duz = [], oyuk = [], yon = (y0 = -1, y1 = 1) => { const y = kar(y0, y1, r()), a = r() * 2 * PI, k = sqrt(1 - y * y); return [k * Math.cos(a), y, k * Math.sin(a)]; };
  const ekle = (n, d) => duz.push([...n, d]);
  if (tur === 'levha' || tur === 'katman') { ekle([.05, .998, .03], .62); ekle([0, -1, 0], .62); const n = 5 + no % 2, o = r() * 6; for (let i = 0; i < n; i++) { const a = o + (i + .7 * r()) / n * 2 * PI, y = (r() - .5) * .3, k = sqrt(1 - y * y); ekle([k * Math.cos(a), y, k * Math.sin(a)], .46 + .36 * r()); } }
  else if (tur === 'ruzgar') { const o = r() * 6; for (let i = 0; i < 3; i++) { const a = o + (i + .3 * r()) * 2.1, y = .5 + .25 * r(), k = sqrt(1 - y * y); ekle([k * Math.cos(a), y, k * Math.sin(a)], .5 + .16 * r()); } for (let i = 0; i < 4; i++) ekle(yon(-.6, .1), .72 + .2 * r()); }
  else if (tur !== 'yuvar') { const n = tur === 'kirik' ? 7 : tur === 'oyuk' ? 9 : 13; for (let i = 0; i < n; i++) ekle(yon(), (tur === 'kirik' ? .42 : .56) + .34 * r()); }
  const nOyuk = tur === 'oyuk' ? 34 : tur === 'kabarcik' ? 70 : tur === 'kose' || tur === 'catlak' ? 5 : 0;
  for (let i = 0; i < nOyuk; i++) { const b = tur === 'oyuk' ? .09 + .2 * r() ** 2 : tur === 'kabarcik' ? .045 + .10 * r() ** 2 : .16 + .2 * r(); oyuk.push([...yon(-.5, 1), b, b * (nOyuk > 9 ? .55 : .22)]); }
  const yum = { kose: .014, catlak: .018, ruzgar: .032, kabarcik: .06, oyuk: .09, levha: .014, katman: .02, kirik: .008 }[tur], cn = yon(-.3, .3), puruz = { kose: .07, catlak: .08, ruzgar: .03, kabarcik: .08, oyuk: .09, levha: .045, katman: .05, yuvar: .2, kirik: .04 }[tur], t = no * 131;
  return (x, y, z) => {
    let R = tur === 'yuvar' ? .84 : .98;
    if (duz.length) { let s = Math.exp(-R / yum); for (const [a, b, c, d] of duz) { const k = a * x + b * y + c * z; if (k > .05) s += Math.exp(-d / k / yum); } R = -yum * Math.log(s); }
    const X = x * R, Y = y * R, Z = z * R;
    R += puruz * (g3(X * 1.7 + 9, Y * 1.7, Z * 1.7, t) * 1.3 + (g3(X * 4 + 5, Y * 4, Z * 4, t + 1) * .7 + g3(X * 9, Y * 9, Z * 9, t + 2) * .42 + g3(X * 19, Y * 19, Z * 19, t + 3) * .24) * (tur === 'yuvar' ? .22 : 1));
    if (tur === 'levha' || tur === 'katman') { const k = sqrt(x * x + z * z), c = (tur === 'levha' ? 5 : 7), h = Y * c + g3(X * 2, 1, Z * 2, t + 4) * .8, i = floor(h), f = h - i; R -= ys(.35, .9, k) * (.13 * zar(i, no, 5) + .05 * ys(.72, .98, f)); }
    if (tur === 'ruzgar') R -= .022 * abs(Math.sin((X * cn[2] - Z * cn[0]) * 15 + g3(X * 3, Y * 3, Z * 3, t + 6) * 4)) * ys(-.1, .5, y);
    if (tur === 'catlak') { const k = abs(X * cn[0] + Y * cn[1] + Z * cn[2] + g3(X * 3, Y * 3, Z * 3, t + 7) * .22 - .08); R -= .13 * Math.exp(-k * k / .0009); }
    for (const [a, b, c, s, d] of oyuk) { const q = ((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) / (s * s); if (q < 1) R -= d * (1 - q) ** 1.5; }
    return max(.2, R);
  };
}
function bicimDokulari(n) {
  const L = BICIM.length, w = n + 2, normal = new Uint8Array(n * n * L * 4), boy = new Uint16Array(n * n * L), P = new Float32Array(w * w * 3), R = new Float32Array(w * w), hf = T.DataUtils.toHalfFloat, sg = v => v < 0 ? -1 : 1;
  for (let l = 0; l < L; l++) {
    const f = bicimKur(l); let tepe = 0, en = 0, nn = 0;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      let u = (i - .5) / n * 2 - 1, v = (j - .5) / n * 2 - 1; if (abs(u) > 1) { u = sg(u) * (2 - abs(u)); v = -v; } if (abs(v) > 1) { v = sg(v) * (2 - abs(v)); u = -u; }
      let x = u, z = v; const y = 1 - abs(u) - abs(v); if (y < 0) { x = (1 - abs(v)) * sg(u); z = (1 - abs(u)) * sg(v); }
      const b = 1 / hypot(x, y, z), k = j * w + i, r = R[k] = f(x * b, y * b, z * b); P[k * 3] = x * b * r; P[k * 3 + 1] = y * b * r; P[k * 3 + 2] = z * b * r;
      if (y * b * r > tepe) tepe = y * b * r; if (abs(y * b) < .15) { en += r; nn++; }
    }
    BICIM[l].tepe = tepe; BICIM[l].yan = en / nn;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = (j + 1) * w + i + 1, a = k * 3, o = (l * n + j) * n + i, d = (q, e) => P[(k + q) * 3 + e] - P[(k - q) * 3 + e];
      const ax = d(1, 0), ay = d(1, 1), az = d(1, 2), bx = d(w, 0), by = d(w, 1), bz = d(w, 2); let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const s = 1 / (hypot(x, y, z) || 1) * (x * P[a] + y * P[a + 1] + z * P[a + 2] < 0 ? -1 : 1);
      let ort = 0, c = 0; for (const q of [3, -3, 3 * w, -3 * w]) { const e = k + q; if (e > 0 && e < w * w) { ort += R[e]; c++; } }
      normal[o * 4] = 127.5 + 127 * x * s; normal[o * 4 + 1] = 127.5 + 127 * y * s; normal[o * 4 + 2] = 127.5 + 127 * z * s; normal[o * 4 + 3] = max(0, min(255, 178 + (R[k] - ort / c) * 2600)); boy[o] = hf(R[k]);
    }
  }
  const t = new T.DataArrayTexture(normal, n, n, L); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  const h = new T.DataArrayTexture(boy, n, n, L); h.format = T.RedFormat; h.type = T.HalfFloatType; h.minFilter = h.magFilter = T.LinearFilter; h.unpackAlignment = 1; h.needsUpdate = true;
  return [t, h];
}
function ekDoku(n) {                   // döşenebilir yakın plan: eğim (rg), ton (b), çukurluk (a); katlar: tane, kabarcık oyuğu, katman
  const a = new Uint8Array(n * n * 3 * 4), b = v => max(0, min(255, 128 + v * 127));
  for (let l = 0; l < 3; l++) {
    const h = new Float32Array(n * n), al = new Float32Array(n * n);
    for (const [f, g] of l === 2 ? [[8, .22], [32, .16], [64, .12]] : [[8, .3], [16, .28], [32, .26], [64, .24], [128, .2]]) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const s = n / f, X = floor(x / s), Y = floor(y / s); let u = x / s - X, v = y / s - Y; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const q = (i, j) => zar((X + i) % f, (Y + j) % f, f + l * 999), k = kar(kar(q(0, 0), q(1, 0), u), kar(q(0, 1), q(1, 1), u), v) - .5;
      h[y * n + x] += k * g * (l === 2 ? .8 : 1); al[y * n + x] += k * g * 1.3;
    }
    if (l === 2) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dal = 5 * Math.sin(x / n * 2 * PI) + 2 * Math.sin(x / n * 6 * PI + 2), Y = (y + dal + n) % n; let k = 0; for (const [f, g] of [[9, .8], [23, .5], [51, .25]]) { const s = Y / n * f, i = floor(s), u = ys(.62, .95, s - i); k += g * (kar(zar(i, f, 3), zar((i + 1) % f, f, 3), u) - .5); } h[y * n + x] += k * 1.1; al[y * n + x] += k * .75; }
    const cukur = l === 1 ? 420 : l === 0 ? 60 : 12;
    for (let i = 0; i < cukur; i++) { const cx = floor(zar(i, 1, l + 50) * n), cy = floor(zar(i, 2, l + 50) * n), r = (l === 1 ? 1.6 + 8 * zar(i, 3, 50) ** 4 : 1.2 + 2.5 * zar(i, 3, 51) ** 3) * n / 256, e = .6 + .5 * zar(i, 4, 50), Q = Math.ceil(r); for (let y = -Q; y <= Q; y++) for (let x = -Q; x <= Q; x++) { const q = (x * x * e + y * y / e) / (r * r); if (q >= 1) continue; const k = ((cy + y + n) % n) * n + (cx + x + n) % n; h[k] -= sqrt(1 - q) * min(1.3, r * .24); al[k] -= (1 - q) * .55; } }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, sx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], sy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]; a.set([b(sx * 1.5), b(sy * 1.5), b(al[i]), b(h[i])], (l * n * n + i) * 4); }
  }
  const t = new T.DataArrayTexture(a, n, n, 3); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function kure(d) {                     // köşeleri birleştirilmiş küre; toprağın altında kalacak dip kesilir
  const p = new T.IcosahedronGeometry(1, d).attributes.position, m = new Map(), v = [], ix = [];
  for (let i = 0; i < p.count; i += 3) { if (d > 0 && max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) < -.74) continue; for (let j = i; j < i + 3; j++) { const q = [p.getX(j), p.getY(j), p.getZ(j)], k = q.map(e => Math.round(e * 1e4)).join(); if (!m.has(k)) { m.set(k, v.length / 3); v.push(...q); } ix.push(m.get(k)); } }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); return g;
}

// ---- Gölgelendirici ----
const KOSE = `
attribute vec4 a0,a1,a2,a3,a4;uniform highp sampler2DArray uBoy;uniform vec2 uMer;
vec2 okt(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);vec2 p=d.xz;if(d.y<0.)p=(1.-abs(p.yx))*vec2(p.x<0.?-1.:1.,p.y<0.?-1.:1.);return p*.5+.5;}
vec3 dondur(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 zeminN(){return vec3(a4.x,sqrt(max(0.,1.-dot(a4.xy,a4.xy))),a4.y);}
float sonuk(){return 1.-smoothstep(.72,1.,distance(a0.xz,uMer)/a4.w);}
`;
// a0: zemindeki nokta, boy. a1: dönüş. a2: eksen ölçekleri, biçim+tohum. a3: renk, toz. a4: zemin eğimi (xz), toprak çizgisi, görünme uzaklığı
const YER = `float sf=sonuk();vec3 zn=zeminN(),kp=position*textureLod(uBoy,vec3(okt(normalize(position)),floor(a2.w)),0.).r;
 vec3 transformed=a0.xyz+(dondur(a1,kp*a2.xyz)*a0.w-zn*a4.z)*sf;`;
function malzemeKur(u, hafif) {
  const m = ayMalzeme(new T.MeshLambertMaterial({ shadowSide: T.DoubleSide }), {
    ad: 'kaya' + hafif, uniforms: u, derle: s => {
      s.vertexShader = KOSE + `varying vec3 vK,vM,vRenk;varying vec4 vEk;flat varying vec4 vQ,vS;` + s.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=dondur(a1,normalize(position/a2.xyz));')
        .replace('#include <begin_vertex>', YER + `vK=kp;vM=kp*a2.xyz*a0.w;vQ=a1;vS=a2;vRenk=a3.rgb;vEk=vec4(dot(transformed-a0.xyz,zn),a0.w,a3.w,0.);`);
      s.fragmentShader = `precision highp sampler2DArray;uniform sampler2DArray uNor,uEk;uniform float uKat[16];uniform vec3 uToz;
       varying vec3 vK,vM,vRenk;varying vec4 vEk;flat varying vec4 vQ,vS;
       vec2 okt(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);vec2 p=d.xz;if(d.y<0.)p=(1.-abs(p.yx))*vec2(p.x<0.?-1.:1.,p.y<0.?-1.:1.);return p*.5+.5;}
       vec3 dondur(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}\n` + s.fragmentShader
        .replace('#include <map_fragment>', `
         vec3 kd=normalize(vK);float bn=floor(vS.w),toh=fract(vS.w),kat=uKat[int(bn+.5)],uzk=distance(vDunya,cameraPosition);
         vec4 kn=textureLod(uNor,vec3(okt(kd),bn),max(0.,log2(length(fwidth(kd))*float(textureSize(uNor,0).x)*.42)));
         vec3 n=normalize((kn.xyz-.5)/vS.xyz);float cuk=kn.a;
         vec3 ag=pow(abs(n),vec3(4.));ag/=ag.x+ag.y+ag.z;vec3 pm=vM+toh*37.;float kat2=kat>1.5?0.:kat;
         float ol=max(.42,vEk.y*.8);vec4 e;
         vec4 ex=texture(uEk,vec3(pm.zy/ol,kat)),ey=texture(uEk,vec3(pm.xz/ol,kat2)),ez=texture(uEk,vec3(pm.xy/ol,kat));
         e=ex*ag.x+ey*ag.y+ez*ag.z;ex-=.5;ey-=.5;ez-=.5;
         vec3 dn=vec3(0.,ex.g,ex.r)*ag.x+vec3(ey.r,0.,ey.g)*ag.y+vec3(ez.r,ez.g,0.)*ag.z;n-=dn*1.1*exp(-uzk/(ol*75.));
         ${hafif ? '' : `if(uzk<9.){vec4 fx=texture(uEk,vec3(pm.zy/.093+.3,0.)),fy=texture(uEk,vec3(pm.xz/.093+.3,0.)),fz=texture(uEk,vec3(pm.xy/.093+.3,0.));
          vec4 f=fx*ag.x+fy*ag.y+fz*ag.z-.5;fx-=.5;fy-=.5;fz-=.5;float yk=1.-smoothstep(3.,9.,uzk);
          n-=(vec3(0.,fx.g,fx.r)*ag.x+vec3(fy.r,0.,fy.g)*ag.y+vec3(fz.r,fz.g,0.)*ag.z)*.75*yk;e.b+=f.b*.5*yk;}`}
         n=normalize(n);vec3 nw=normalize(dondur(vQ,n));
         float iri=texture(uEk,vec3(pm.xz*.31+pm.y*.21,0.)).b-.5;
         vec3 rk=vRenk*(1.+(e.b-.5)*1.15+iri*.7);rk=mix(rk,rk*vec3(1.05,1.,.94),smoothstep(-.05,.3,iri));
         float oy=smoothstep(.12,.62,cuk);rk*=mix(.50,1.,oy)*mix(1.,mix(.62,1.08,smoothstep(.2,.6,e.a)),exp(-uzk/(ol*55.)));rk*=1.+.35*smoothstep(.72,.95,cuk);
         float tz=smoothstep(.50,.96,nw.y+(e.b-.5)*.55+iri*.7)*vEk.z;tz=max(tz,(1.-oy)*.45*vEk.z*step(0.,nw.y));
         float et=vEk.x/(vEk.y*.16+.012)+(e.b-.5)*1.2+iri*2.2;tz=max(tz,(1.-smoothstep(.15,1.35,et))*.85);
         rk=mix(rk,uToz*(1.+(e.b-.5)*.35+iri*.4),clamp(tz,0.,.94));
         rk*=mix(.52,1.,smoothstep(-.02,.55,vEk.x/vEk.y+.05+max(0.,nw.y)*.25));diffuseColor.rgb=rk;`)
        .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize((viewMatrix*vec4(nw,0.)).xyz);vec3 nonPerturbedNormal=normal;');
    },
  });
  // Güneş gölgesi aynı biçimden çıkar; çok küçük taşların gölgesini lekeler çizer
  const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  d.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = KOSE + s.vertexShader.replace('#include <begin_vertex>', YER + `if(a0.w<${GOLGE_BOY})transformed=a0.xyz-zn;`); };
  d.customProgramCacheKey = () => 'kayaGolge'; return [m, d];
}
// Zemin lekesi: taşın dibindeki temas karartısı ve gölge haritasının yetişmediği yerde güneş gölgesi
const lekeMalzeme = u => ayMalzeme(new T.MeshBasicMaterial({ color: 0x050505, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), {
  ad: 'leke', uniforms: u, derle: s => {
    s.vertexShader = `attribute vec4 b0,b1;attribute float b2;uniform vec2 uMer;uniform vec3 uGunes;varying vec4 vL;varying vec2 vB;` + s.vertexShader.replace('#include <begin_vertex>', `
     vec3 zn=vec3(b1.x,sqrt(max(0.,1.-dot(b1.xy,b1.xy))),b1.y);float f=1.-smoothstep(.72,1.,distance(b0.xz,uMer)/b1.w),r=b0.w*f,c=dot(uGunes,zn);
     vec3 g=uGunes-zn*c;float gl=length(g);vec3 X=gl>.001?-g/gl:normalize(cross(zn,vec3(0.,0.,1.))),Z=cross(X,zn);float L=c>0.?min(b1.z*f*gl/max(c,.05),r*5.)*step(.5,b2):0.;
     vec2 q=vec2(mix(-1.6*r,max(1.6*r,L+.3*r),position.x),(position.z*2.-1.)*1.6*r);vec3 transformed=b0.xyz+X*q.x+Z*q.y+zn*(.005+.008*b0.w);vL=vec4(q/max(r,1e-4),L/max(r,1e-4),b2);vB=vec2(f*smoothstep(.1,.6,b1.z/b0.w),c);`);
    s.fragmentShader = 'varying vec4 vL;varying vec2 vB;' + s.fragmentShader.replace('#include <map_fragment>', `
     float ka=1.-smoothstep(.55,1.55,length(vL.xy)),u=clamp(vL.x/max(vL.z,.01),0.,1.),w=mix(.92,.5,u);
     float go=vL.z>.05?(1.-smoothstep(w*.72,w*1.12,length(vec2(vL.x-clamp(vL.x,0.,max(0.,vL.z-w*.6)),vL.y)))):0.;
     diffuseColor.a=max(ka*.36,go*.62*tepeGolge()*smoothstep(0.,.06,vB.y))*smoothstep(0.,.8,vB.x);`);
  },
});

// ---- Dağılım ----
// Boy sınıfları ikişer kat büyür. Görünme uzaklığı boyla orantılı: her sınıf kendi menzilinde, kendi hücrelerinde üretilir.
const S0 = .0125, SINIF = 8, AD = 20, BD = 9, GOLGE_BOY = .045, ENGEL_UZAK = 46;
export class Kayalar {
  constructor(sahne, yuks) {
    this.yuks = yuks; this.hx = null; this.yogun = 1; this.sabit = []; this.engel = []; this.yakin = []; this.kis = 1;
    const el = this.el = matchMedia('(pointer:coarse)').matches, [nor, boy] = bicimDokulari(el ? 128 : 192);
    this.u = { uNor: { value: nor }, uBoy: { value: boy }, uEk: { value: ekDoku(256) }, uKat: { value: BICIM.map(b => b.ek) }, uToz: { value: new T.Color() }, uMer: { value: new T.Vector2() } };
    const [m, golge] = malzemeKur(this.u, el ? 1 : 0), tampon = (g, n, d, ad) => { const b = new T.InstancedInterleavedBuffer(new Float32Array(n * d), d).setUsage(T.DynamicDrawUsage); ad.forEach(([a, k, o]) => g.setAttribute(a, new T.InterleavedBufferAttribute(b, k, o))); g.instanceCount = 0; return b; };
    // [küre bölümü, en çok örnek, bu düzeyin bittiği uzaklık / boy]
    this.duzey = (el ? [[7, 200, 16], [3, 900, 45], [1, 4000, 130], [0, 14000, 1e9]] : [[11, 400, 20], [5, 1800, 46], [2, 7000, 115], [0, 26000, 1e9]]).map(([d, n, uz], i) => {
      const g = kure(d), b = tampon(g, n, AD, [0, 1, 2, 3, 4].map(k => ['a' + k, 4, k * 4])), me = new T.Mesh(g, m); me.customDepthMaterial = golge; me.frustumCulled = false; me.receiveShadow = true; me.castShadow = i < 3; sahne.add(me); return { g, b, n, uz, say: 0 };
    });
    const lg = new T.InstancedBufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1], 3)); lg.setIndex([0, 2, 1, 1, 2, 3]);
    this.leke = { g: lg, n: el ? 9000 : 22000, say: 0 }; this.leke.b = tampon(lg, this.leke.n, BD, [['b0', 4, 0], ['b1', 4, 4], ['b2', 1, 8]]);
    const l = new T.Mesh(lg, lekeMalzeme(this.u)); l.material.side = T.DoubleSide; l.frustumCulled = false; l.renderOrder = 1; sahne.add(l);
  }
  sifirla() {                          // bölge değişti: önbellek boşalır
    const b = this.b = BOLGE[dunya.id] || BOLGE.taurus; this.u.uToz.value.setRGB(...b.toz); this.arazi = new Map(); this.top = b.aile.reduce((x, y) => x + y);
    const K = (this.el ? 260 : 440) / sqrt(max(1, this.yogun)); this.K = K;
    this.sinif = Array.from({ length: SINIF }, (_, i) => { const s = S0 * 2 ** i, R = min(520, K * s); return { s, R, h: R / 4, m: new Map(), p: b.boy[i] * (i < 3 ? max(.55, this.yogun ** .5) : this.yogun) }; });
  }
  // Araziye göre taş bolluğu: krater kenarı ve sırtlarda çok, çukurda az
  bolluk(x, z, s) {
    const G = 14, X = Math.round(x / G), Z = Math.round(z / G), k = (X + 4096) * 8192 + Z + 4096; let a = this.arazi.get(k);
    if (a === undefined) {
      const px = X * G, pz = Z * G, y = this.yuks, h = y(px, pz), e = 22, A = y(px + e, pz), B = y(px - e, pz), C = y(px, pz + e), D = y(px, pz - e), f = h - (A + B + C + D) / 4, dik = hypot(A - B, C - D) / 2 / e;
      a = max(.22, min(2.6, 1 + f * (f > 0 ? .9 : .55))) * (1 - .7 * ys(.45, .8, dik));
      this.arazi.set(k, a);
    }
    return a * (.10 + 2.7 * ys(.24, .86, g2(x / 41, z / 41, 71) * .46 + g2(x / 10.5, z / 10.5, 72) * .34 + g2(x / 2.7, z / 2.7, 73) * .2) ** 1.5) * (s < .1 ? .12 + 2.6 * ys(.4, .85, g2(x / 1.3, z / 1.3, 74) * .6 + g2(x / 4.7, z / 4.7, 75) * .4) : 1);
  }
  hucre(i, X, Z) {
    const { s, h, p } = this.sinif[i], r = uret(floor(zar(X, Z, 900 + i) * 4294967296) | 0), b = this.b, v = [], ek = [], TAVAN = i < 3 ? 4 : 2.8, adet = p * .0125 / (4.3 * s * s) * h * h * TAVAN, n = min(400, floor(adet + r()));
    const koy = (px, pz, boy, sk) => {
      const B = BICIM[sk], y0 = this.yuks(px, pz), e = max(.35, boy), nx = (y0 - this.yuks(px + e, pz)) / e, nz = (y0 - this.yuks(px, pz + e)) / e, l = 1 / sqrt(nx * nx + nz * nz + 1), zx = nx * l, zy = l, zz = nz * l;
      const sy = kar(...B.sy, r()), en = kar(...B.en, r()); let yaw = r() * 2 * PI, eg = (r() + r() - 1) * (sy < .35 ? .16 : .42), eg2 = (r() + r() - 1) * (sy < .35 ? .14 : .3);
      if (b.akis !== undefined && i > 2 && r() < .65) { yaw = b.akis + (r() - .5) * .7; eg2 = .2 + .25 * r(); }      // selin yatırdığı taşlar aynı yana yaslanır
      // dönüş = zemin eğimi · yaw · yatıklık
      Q.setFromUnitVectors(YUK, V.set(zx, zy, zz)); Q2.setFromAxisAngle(YUK, yaw); Q.multiply(Q2); Q2.set(sin2(eg), 0, sin2(eg2), 1).normalize(); Q.multiply(Q2);
      const gom = (kar(...B.gom, r()) - (boy < .1 ? .22 : 0)) * sy * B.tepe * boy, tepe = B.tepe * sy * boy * .97 - gom, t = r(), t2 = .72 + .62 * r() ** 1.5, [c0, c1] = b.renk, uz = min(520, this.K * boy * .98);
      v.push(px, y0, pz, boy, Q.x, Q.y, Q.z, Q.w, 1, sy, en, sk + .02 + .96 * r(), kar(c0[0], c1[0], t) * t2, kar(c0[1], c1[1], t) * t2, kar(c0[2], c1[2], t) * t2, b.tozluk * (.45 + .75 * r()), zx, zz, gom, uz);
      const uzun = en < .74 ? (1 - en) * .62 * B.yan * boy : 0; ek.push(B.yan * boy * (uzun ? en + .06 : (1 + en) / 2) * .96, max(.01, tepe), uzun * Math.cos(yaw), -uzun * Math.sin(yaw));
    };
    for (let k = 0; k < n; k++) {
      const px = (X + r()) * h, pz = (Z + r()) * h, u = r(), a = r(), boy = s * 2 ** (a * (1.25 - .25 * a) * .95), kp = r() * this.top, bos = this.sabit.some(([a, b, q]) => hypot(px - a, pz - b) < q * (s < .05 ? .8 : 1.25) + boy); if (bos) continue;
      if (u * TAVAN > this.bolluk(px, pz, s)) continue;
      let sk = 0; for (let t = kp; sk < 15 && (t -= b.aile[sk]) > 0;) sk++;
      koy(px, pz, boy, sk);
      if (i > 3 && r() < .5) for (let q = 1 + floor(r() * r() * 9), yn = r() * 6.28; q--;) {      // ana kayadan kopmuş kırıklar
        const a = yn + (r() - .5) * 2.4, m = boy * (1.02 + 1.1 * r() * r()), f = boy * (.07 + .24 * r() ** 2), z2 = pz + Math.sin(a) * m, x2 = px + Math.cos(a) * m; koy(x2, z2, f, BICIM[sk].ek === 2 ? 9 + floor(r() * 2) : 14 + floor(r() * 2));
      }
    }
    return { v: new Float32Array(v), ek: new Float32Array(ek), n: ek.length / 4 };
  }
  guncelle(x, z) {
    this.u.uMer.value.set(x, z); const bas = this.hx === null; if (bas) this.sifirla();
    const yol = bas ? 1e9 : hypot(x - this.hx, z - this.hz); if (yol < .4 && !this.eksik) return;
    // Eksik hücreler: sürerken kare başına en çok ~1,5 ms üretilir (kenarda taşlar zaten sıfır boyda), ışınlanınca hepsi birden
    const son = yol > 25 ? Infinity : performance.now() + 1.5; let yeni = 0; this.eksik = false;
    dis: for (let i = 0; i < SINIF; i++) { const c = this.sinif[i]; if (!c.p) continue; const a = c.R + .6; c.liste = [];
      for (let Z = floor((z - a) / c.h), Z1 = floor((z + a) / c.h); Z <= Z1; Z++) for (let X = floor((x - a) / c.h), X1 = floor((x + a) / c.h); X <= X1; X++) {
        if (hypot(max(X * c.h - x, 0, x - (X + 1) * c.h), max(Z * c.h - z, 0, z - (Z + 1) * c.h)) > a) continue;
        const k = (X + 32768) * 65536 + Z + 32768; let q = c.m.get(k); if (!q) { if (this.eksik || performance.now() > son) { this.eksik = true; continue; } q = this.hucre(i, X, Z); c.m.set(k, q); yeni++; } if (q.n) c.liste.push(q);
      }
      if (c.m.size > 400) for (const k of c.m.keys()) { const X = floor(k / 65536) - 32768, Z = k % 65536 - 32768; if (hypot((X + .5) * c.h - x, (Z + .5) * c.h - z) > c.R * 1.8) c.m.delete(k); }
    }
    if (yol >= .4 || yeni) { this.diz(x, z); if (yol > 25) for (let k = 0; k < 3; k++) this.diz(x, z); }
  }
  // Görünen taşları ayrıntı düzeylerine dağıtır, çarpışma listesini yeniler
  diz(x, z) {
    this.hx = x; this.hz = z; const D = this.duzey, L = this.leke, la = L.b.array; for (const d of D) d.say = 0; let ln = 0;
    const engel = this.engel = this.sabit.filter(e => hypot(e[0] - x, e[1] - z) < ENGEL_UZAK + 20);
    for (let i = SINIF - 1; i >= 0; i--) for (const { v, ek, n } of this.sinif[i].liste || []) for (let k = 0; k < n; k++) {
      const o = k * AD, dx = v[o] - x, dz = v[o + 2] - z, u = sqrt(dx * dx + dz * dz), e = k * 4, boy = v[o + 3], bk = boy * this.kis, yk = ek[e], tepe = ek[e + 1];
      if (tepe > .03 && u < ENGEL_UZAK && u < 14 + boy * 240) { const ax = ek[e + 2], az = ek[e + 3]; if (ax || az) engel.push([v[o] + ax, v[o + 2] + az, yk, tepe * .9], [v[o] - ax, v[o + 2] - az, yk, tepe * .9]); else engel.push([v[o], v[o + 2], yk, tepe]); }
      if (u > v[o + 19] + .5) continue;
      let j = 0; while (j < 3 && (u > D[j].uz * bk || D[j].say >= D[j].n)) j++; const d = D[j]; if (d.say >= d.n) continue;
      const a = d.b.array; for (let q = 0, w = d.say++ * AD; q < AD; q++) a[w + q] = v[o + q];
      if (ln < L.n && u < boy * 300) { const w = ln++ * BD; la[w] = v[o]; la[w + 1] = v[o + 1]; la[w + 2] = v[o + 2]; la[w + 3] = yk; la[w + 4] = v[o + 16]; la[w + 5] = v[o + 17]; la[w + 6] = tepe; la[w + 7] = v[o + 19]; la[w + 8] = j === 3 || boy < GOLGE_BOY || u > 42 ? 1 : 0; }
    }
    // Üçgen bütçesi: sık taşlı yerde ayrıntı uzaklıkları kısalır, seyrek yerde geri uzar
    const uc = D.reduce((t, d, i) => t + d.say * d.g.index.count / 3 * (i < 3 ? 2 : 1), 0), but = this.el ? 220000 : 600000; this.kis = max(.35, min(1, this.kis * max(.7, min(1.05, sqrt(but / uc)))));
    L.say = ln; for (const [d, w] of [...D.map(d => [d, AD]), [L, BD]]) { d.g.instanceCount = d.say; if (d.say) { d.b.clearUpdateRanges(); d.b.addUpdateRange(0, d.say * w); d.b.needsUpdate = true; } }
  }
  // engel: [x, z, yarıçap, tepe yüksekliği]. Yakındakiler her karede bir kez ayıklanır.
  ayikla(p, r) { this.yakin = this.engel.filter(e => abs(e[0] - p.x) < r + e[2] && abs(e[1] - p.z) < r + e[2]); }
  // Tekerleğin (yarıçap R) bu noktada aşılabilir taşların üstünde ne kadar yükseleceği
  tumsek(x, z, R, asar) {
    let h = 0; for (const [a, b, k, y] of this.yakin) { if (y > asar) continue; const m = k + R * .6, u = ((x - a) ** 2 + (z - b) ** 2) / (m * m); if (u < 1) h = max(h, y * min(1, (1 - u) * 1.7)); }
    return h;
  }
  // Aşılamayan kayalarla daire çarpışması; çarpma yönünü (birim vektör) ya da null döndürür.
  it(p, r, asar = .35) {
    let c = null;
    for (const [x, z, k, y] of this.engel) { if (y <= asar) continue; const dx = p.x - x, dz = p.z - z, d = hypot(dx, dz), m = r + k; if (d < m && d > 1e-4) { p.x = x + dx / d * m; p.z = z + dz / d * m; c = [dx / d, dz / d]; } }
    return c;
  }
}
const Q = new T.Quaternion(), Q2 = new T.Quaternion(), V = new T.Vector3(), YUK = new T.Vector3(0, 1, 0), sin2 = a => Math.sin(a / 2);
