// Vadideki sabit nesneler: iniş aracı, bayrak, deney istasyonu ve duraklardaki büyük kayalar. Yerleri ölçülmüş denetim noktalarından.
import * as T from '../lib/three.module.min.js';
import { ayMalzeme } from './arazi.js';
import { malzemeler, birlestir, mil, pahKutu, torna, levha, boru, tozlu } from './araclar/ortak.js';
import { zar } from './veri.js';
const TAU = Math.PI * 2;
let oz;
function ozel(M) {
  if (oz) return oz; const S = (o, toz, ad = '') => tozlu(new T.MeshStandardMaterial(o), toz, ad), doku = (w, h, ciz) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const bayrak = doku(512, 320, (x, w, h) => { for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#f2f0ec' : '#b3202c'; x.fillRect(0, i * h / 13, w, h / 13 + 1); } x.fillStyle = '#27315f'; x.fillRect(0, 0, w * .4, h * 7 / 13); x.fillStyle = '#f2f0ec'; for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) { x.beginPath(); x.arc(w * .4 * (c * 2 + (r % 2 ? 2 : 1)) / 12, h * 7 / 13 * (r + 1) / 10, 5, 0, 7); x.fill(); } });
  const yazi = doku(512, 128, (x, w, h) => { x.fillStyle = '#c9c8c4'; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1a1c'; x.font = '600 74px "Saira Semi Condensed",Arial,sans-serif'; x.textAlign = 'center'; x.fillText('UNITED STATES', w / 2, 90, w - 20); });
  return oz = { ust: S({ color: 0xb4b4b2, roughness: .5, metalness: .55, side: T.DoubleSide }, .05), ustKoyu: S({ color: 0x2c2d30, roughness: .6, metalness: .3 }, .05), folyo: M.altin, kehribar: S({ color: 0xa8672a, roughness: .38, metalness: .85, normalMap: M.altin.normalMap, normalScale: new T.Vector2(1.2, 1.2) }, .1, 'h'), siyah: S({ color: 0x18181a, roughness: .55, metalness: .3, normalMap: M.altin.normalMap, normalScale: new T.Vector2(.6, .6) }, .1, 'h'), cam: M.cam, bayrak: S({ map: bayrak, side: T.DoubleSide, roughness: .9 }, .02, 'h'), yazi: S({ map: yazi, roughness: .6 }, .02, 'h'), beyaz: M.beyaz, turuncu: S({ color: 0xc8672c, roughness: .8 }, .2) };
}
// Ay modülü: merdiven önde (-z). Yükseklik 7 m, ayaktan ayağa 9,4 m.
function modul(a) {
  const { M, g } = a, m = ozel(M), P = (q, mal, x = 0, y = 0, z = 0, u = g) => a.parca(q, mal, x, y, z, u), kutu = (w, h, d, mal, x, y, z, u = g, p = .03) => P(pahKutu(w, h, d, p), mal, x, y, z, u), tup = (p, q, r, mal = M.metal, n = 10) => P(mil(p, q, r, n), mal);
  const sek = (w, k) => [[-w, -k], [-k, -w], [k, -w], [w, -k], [w, k], [k, w], [-k, w], [-w, k]];
  // iniş katı: sekizgen, altın ve siyah örtü
  P(levha(sek(2.06, .92), 1.52, [], .03), m.folyo, 0, 2.42, 0); P(levha(sek(2.10, .94), .10, [], .02), m.siyah, 0, 3.20, 0); P(levha(sek(2.0, .9), .10, [], .02), m.siyah, 0, 1.62, 0);
  for (let i = 0; i < 8; i++) { const t = i * TAU / 8, dik = i % 2 === 0, u = new T.Group(); u.rotation.y = t; g.add(u); if (dik) kutu(1.70, 1.36, .05, i % 4 ? m.kehribar : m.siyah, 0, 2.42, -2.075, u); else kutu(1.44, 1.36, .05, i % 3 ? m.folyo : m.siyah, 0, 2.42, -2.10, u); kutu(.04, 1.4, .06, m.siyah, .72, 2.42, -2.10, u, .01); }
  P(torna([[.18, 1.72], [.26, 1.45], [.44, 1.1], [.60, .75], [.68, .50], [.665, .50], [.58, .76], [.42, 1.1], [.24, 1.45]], 40), M.koyu); P(new T.SphereGeometry(.18, 16, 10), M.koyu, 0, 1.72, 0);
  // bacaklar
  for (let i = 0; i < 4; i++) {
    const t = i * TAU / 4, d = r => [Math.sin(t) * -r, Math.cos(t) * -r], yz = (r, y, s = 0) => { const [x, z] = d(r); return [x + Math.cos(t) * s, y, z - Math.sin(t) * s]; }, u = i % 2 ? m.folyo : m.kehribar;
    tup(yz(2.35, 3.12), yz(3.72, 1.10), .115, m.folyo, 14); tup(yz(3.72, 1.10), yz(4.18, .20), .085, M.metal, 14); const [px, pz] = d(4.2); P(torna([[0, .0], [.40, .02], [.47, .15], [.45, .17], [.30, .10], [0, .09]], 28), u, px, 0, pz);
    for (const s of [-1, 1]) { tup(yz(3.62, 1.26), yz(2.05, 1.72, s * .92), .055, m.folyo); tup(yz(2.35, 3.10), yz(2.06, 3.12, s * .92), .06, m.siyah); tup(yz(2.80, 2.45), yz(2.05, 1.75, s * .92), .045, m.siyah); }
    if (i) tup(yz(4.45, .05), yz(4.95, .06), .012, M.metal, 6);
  }
  // merdiven ve çıkış sahanlığı
  for (const s of [-1, 1]) tup([s * .23, 3.0, -2.62], [s * .23, .95, -4.02], .022); for (let i = 0; i < 9; i++) { const k = i / 8; tup([-.23, 2.95 - k * 1.95, -2.655 - k * 1.33], [.23, 2.95 - k * 1.95, -2.655 - k * 1.33], .016, M.metal, 8); }
  kutu(.86, .05, 1.05, m.ust, 0, 3.24, -2.45, g, .015); for (const s of [-1, 1]) { P(boru([[s * .42, 3.26, -2.95], [s * .42, 3.72, -2.85], [s * .42, 3.78, -2.2], [s * .42, 3.30, -2.05]], .016, 8, 8), M.metal); }
  kutu(.50, .16, .02, M.metal, 0, 1.92, -3.42, g, .004).rotation.x = .6;                                                     // hatıra plaketi
  kutu(1.15, .22, .02, m.yazi, -1.32, 2.86, -1.62, g, .004).rotation.y = .785;
  // çıkış katı: silindir kabin, önde iki üçgen pencere, kare kapak
  const kabin = new T.CylinderGeometry(1.17, 1.17, 1.30, 40).rotateX(Math.PI / 2); P(kabin, m.ust, 0, 4.72, -.92); P(torna([[0, 0], [.86, 0], [1.17, .20]], 40).rotateX(Math.PI / 2), m.ust, 0, 4.72, -1.77);
  kutu(2.05, 1.95, 1.42, m.ust, 0, 4.62, .42, g, .22); kutu(2.55, 1.30, .92, m.ustKoyu, 0, 4.55, 1.45, g, .10); kutu(2.30, 1.50, .10, m.ust, 0, 4.62, 1.95, g, .03); kutu(1.0, .98, .10, m.ust, 0, 4.06, -1.80, g, .03); kutu(.86, .84, .05, m.ustKoyu, 0, 4.06, -1.835, g, .06); kutu(.80, .78, .07, m.ust, 0, 4.06, -1.84, g, .06); kutu(.10, .05, .05, M.koyu, .26, 4.06, -1.89, g, .01); kutu(.34, 1.05, .30, m.ustKoyu, .92, 4.36, -1.40, g, .08).rotation.y = -.7; kutu(.34, 1.05, .30, m.ust, -.92, 4.36, -1.40, g, .08).rotation.y = .7; kutu(.16, .78, .07, m.ustKoyu, 0, 5.06, -1.79, g, .02); kutu(1.5, .10, .30, m.ustKoyu, 0, 5.52, -1.52, g, .03);
  for (const s of [-1, 1]) {
    const uc = new T.Shape(); uc.moveTo(s * .04, .24); uc.lineTo(s * .54, .24); uc.lineTo(s * .22, -.24); uc.closePath(); const c = P(new T.ExtrudeGeometry(uc, { depth: .03, bevelEnabled: false }), m.cam, s * .14, 5.02, -1.76); c.rotation.set(.24, s * .14, 0); const ce = P(new T.ExtrudeGeometry(uc, { depth: .02, bevelEnabled: true, bevelSize: .05, bevelThickness: .01, bevelSegments: 1 }), m.ustKoyu, s * .14, 5.02, -1.745); ce.rotation.copy(c.rotation);
    // yan yakıt tankları ve örtüler
    P(new T.SphereGeometry(.72, 24, 16).scale(.92, 1, 1), s < 0 ? m.ust : m.ustKoyu, s * 1.36, 4.28, .30); kutu(.62, 1.10, 1.20, s < 0 ? m.ustKoyu : m.ust, s * 1.28, 4.55, .30, g, .14); kutu(.30, .55, .70, m.ust, s * 1.10, 4.95, -.86, g, .08);
    // yönelim roketleri
    for (const z of [-1.05, 1.62]) { const X = s * 1.92; tup([s * 1.05, 4.75, z * .82], [X, 4.80, z], .035, m.ustKoyu); kutu(.20, .24, .20, m.ust, X, 4.80, z, g, .03); for (const [dx, dy, dz] of [[0, 1, 0], [0, -1, 0], [s, 0, 0], [0, 0, Math.sign(z)]]) { const n = P(torna([[.028, 0], [.045, .08], [.085, .20]], 16), M.titan, X + dx * .09, 4.80 + dy * .11, z + dz * .09); n.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx, dy, dz)); } }
  }
  // üst: kenetlenme tüneli, antenler, buluşma radarı
  P(new T.CylinderGeometry(.46, .50, .34, 28), m.ust, 0, 5.72, .30); P(new T.CylinderGeometry(.40, .40, .04, 28), m.ustKoyu, 0, 5.90, .30);
  P(torna([[.02, 0], [.18, .03], [.33, .11]], 28).rotateX(-1.2), m.ust, 0, 5.98, -1.08); tup([0, 5.62, -.70], [0, 5.98, -1.06], .06, m.ustKoyu); P(new T.SphereGeometry(.10, 12, 8), m.ustKoyu, 0, 5.96, -1.02);
  tup([1.05, 5.45, -.15], [1.55, 6.20, -.25], .03); P(torna([[.02, 0], [.20, .03], [.34, .12]], 28).rotateX(-.5).rotateZ(.5), m.ust, 1.58, 6.24, -.26); for (const s of [-1, 1]) { tup([s * .75, 5.55, .95], [s * .85, 6.55, 1.05], .012); P(new T.CylinderGeometry(.05, .05, .22, 10), m.beyaz, s * .85, 6.58, 1.05); }
  P(torna([[.10, 3.72], [.16, 3.55], [.34, 3.30]], 24), M.titan, 0, 0, .15); kutu(1.9, .34, 1.9, m.siyah, 0, 3.44, .1, g, .06);
}
// Bayrak: hava olmadığından üstte yatay çubukla açık tutulur
function bayrak(a) {
  const m = ozel(a.M), n = 22, g = new T.PlaneGeometry(1.5, .92, n, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = (.46 - y) / .92; p.setZ(i, (Math.sin(x * 9 + 1) * .035 + Math.sin(x * 17 + y * 3) * .018) * (.35 + k) + k * k * .06 * Math.sin(x * 4)); } g.computeVertexNormals();
  a.parca(g, m.bayrak, .76, 1.92, 0); a.parca(mil([0, 0, 0], [0, 2.44, 0], .013, 10), a.M.metal, 0, 0, 0); a.parca(mil([0, 2.395, 0], [1.54, 2.395, 0], .010, 8), a.M.metal, 0, 0, 0);
}
// Deney istasyonu: ortada merkez istasyonu, çevresinde kablolu cihazlar
function deney(a, yer) {
  const { M } = a, m = ozel(M), P = (q, mal, x, y, z) => a.parca(q, mal, x, y + yer(x, z), z), K = (w, h, d, mal, x, y, z) => P(pahKutu(w, h, d, .015), mal, x, y, z);
  const kablo = (x, z, x0 = 0, z0 = 0) => { const n = []; for (let i = 0; i <= 6; i++) { const k = i / 6, e = Math.sin(k * 3.14) * (zar(i, x * 10 | 0, 3) - .5) * 1.6, X = x0 + (x - x0) * k + e, Z = z0 + (z - z0) * k - e; n.push([X, yer(X, Z) + .02, Z]); } a.parca(boru(n, .012, 5, 6), m.turuncu, 0, 0, 0); };
  K(.70, .30, .66, m.beyaz, 0, .16, 0); K(.72, .03, .68, M.gumus, 0, .66, 0); for (const [x, z] of [[-.3, -.28], [.3, -.28], [-.3, .28], [.3, .28]]) P(new T.CylinderGeometry(.008, .008, .36, 6), M.metal, x, .48, z); P(new T.CylinderGeometry(.02, .02, .55, 10), m.beyaz, .1, .92, 0);
  // nükleer pil (RTG)
  for (let i = 0; i < 8; i++) { const q = P(new T.BoxGeometry(.012, .42, .16), M.koyu, 2.4 + Math.sin(i * TAU / 8) * .15, .30, -.8 + Math.cos(i * TAU / 8) * .15); q.rotation.y = i * TAU / 8; } P(new T.CylinderGeometry(.09, .09, .44, 16), M.koyu, 2.4, .30, -.8); kablo(2.4, -.8);
  for (const [x, z, w, h, d, q] of [[4.6, 5.4, .34, .30, .34, m.beyaz], [12, -4.6, .30, .36, .28, m.beyaz], [-8.6, -3.4, .32, .40, .32, M.gumus], [-7.2, -8.2, .30, .22, .30, m.beyaz], [.8, -9.6, .24, .26, .24, m.beyaz]]) { K(w, h, d, q, x, h / 2 + .06, z); K(w * 1.05, .02, d * 1.05, M.altin, x, h + .07, z); kablo(x, z); }
}
// Büyük kaya: düzlemlerle yontulmuş, iri taneli yüzey
function kaya(sahne, yuks, x, z, boy, tohum, { bas = .8, en = .8, don = 0, gom = .12, kes = 0, renk = .235 } = {}) {
  const g = new T.IcosahedronGeometry(1, 24), p = g.attributes.position, v = new T.Vector3(), duz = Array.from({ length: 16 }, (_, i) => { const u = new T.Vector3(zar(i, tohum, 1) - .5, zar(i, tohum, 2) - .5, zar(i, tohum, 3) - .5).normalize(); return [u, .58 + .30 * zar(i, tohum, 4)]; }); if (kes) duz.push([new T.Vector3(kes, .1, .1).normalize(), .22]);
  const gz = (X, Y, Z, k) => { const a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z), f = [X - a, Y - b, Z - c].map(t => t * t * (3 - 2 * t)); let s = 0; for (let i = 0; i < 8; i++) s += zar(a + (i & 1), b + (i >> 1 & 1) + (c + (i >> 2)) * 57, k) * ((i & 1) ? f[0] : 1 - f[0]) * ((i >> 1 & 1) ? f[1] : 1 - f[1]) * ((i >> 2) ? f[2] : 1 - f[2]); return s - .5; };
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let R = 1; for (const [u, d] of duz) { const k = v.dot(u); if (k > .05) R = Math.min(R, d / k); } const f = R; R += gz(v.x * f * 2.3, v.y * f * 2.3, v.z * f * 2.3, tohum) * .10 + gz(v.x * f * 6, v.y * f * 6, v.z * f * 6, tohum + 1) * .045 + gz(v.x * f * 15, v.y * f * 15, v.z * f * 15, tohum + 2) * .022; p.setXYZ(i, v.x * R * boy, v.y * R * boy * bas, v.z * R * boy * en); }
  g.computeVertexNormals(); g.rotateY(don); g.computeBoundingBox(); const b = g.boundingBox, X0 = x, Z0 = z; let y = 1e9; for (let i = 0; i < 8; i++) y = Math.min(y, yuks(X0 + Math.cos(i * TAU / 8) * boy * .55, Z0 + Math.sin(i * TAU / 8) * boy * .55)); y = Math.min(y, yuks(X0, Z0)) - b.min.y - (b.max.y - b.min.y) * gom;
  KAYAM ??= ayMalzeme(new T.MeshLambertMaterial({ color: 0xffffff }), { ad: 'buyukkaya', uniforms: {}, derle: s => {
    s.vertexShader = 'varying vec3 vN2;attribute vec3 renk;varying vec3 vR2;' + s.vertexShader.replace('#include <fog_vertex>', 'vN2=normalize(mat3(modelMatrix)*objectNormal);vR2=renk;\n#include <fog_vertex>');
    s.fragmentShader = `varying vec3 vN2;varying vec3 vR2;float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
     float g3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z)-.5;}
     vec3 kabar;float yuz(vec3 p){return g3(p*2.1)*.30+g3(p*5.3)*.16+g3(p*13.)*.075+g3(p*31.)*.036;}` + s.fragmentShader
      .replace('#include <map_fragment>', `vec3 ky=vDunya;float u2=distance(ky,cameraPosition),t0=yuz(ky);diffuseColor.rgb=vR2*(1.+t0*1.5+(u2<25.?g3(ky*90.)*.35:0.));
        vec3 N2=normalize(vN2);float tz=smoothstep(.55,.95,N2.y+t0*.9)*.75;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.180,.174,.163),tz);float e=.012+u2*.0012;kabar=vec3(yuz(ky+vec3(e,0,0)),yuz(ky+vec3(0,e,0)),yuz(ky+vec3(0,0,e)))-t0;kabar/=e;kabar*=(1.-tz*.6)*.55;`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 nw2=normalize(vN2);nw2=normalize(nw2-(kabar-nw2*dot(kabar,nw2))*.5);vec3 normal=normalize((viewMatrix*vec4(nw2,0.)).xyz);vec3 nonPerturbedNormal=normal;');
  } });
  const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set([renk * 1.02, renk, renk * .955], i * 3); g.setAttribute('renk', new T.BufferAttribute(c, 3));
  const q = new T.Mesh(g, KAYAM); q.position.set(X0, y, Z0); q.castShadow = q.receiveShadow = true; sahne.add(q);
  return [x, z, boy * (en + 1) / 2 * .78, (y + b.max.y) - yuks(x, z)];
}
let KAYAM;

// Bölgenin nesnelerini kurar; çarpma listesini döndürür: [x, z, yarıçap, yükseklik]
export function nesneKur(id, sahne, yuks) {
  if (id !== 'taurus') return []; const M = malzemeler(), engel = [];
  const kur = (x, z, yon, f, egim = 0, u) => { const g = new T.Group(), a = { M, g, parca: (geo, mal, X, Y, Z, k = g) => { const q = new T.Mesh(geo, mal); q.position.set(X, Y, Z); q.castShadow = q.receiveShadow = true; k.add(q); return q; } }; const c = Math.cos(yon), s = Math.sin(yon), y0 = yuks(x, z); f(a, (X, Z) => yuks(x + X * c + Z * s, z - X * s + Z * c) - y0); birlestir(g); g.position.set(x, y0, z);
    const e = egim || 1, n = new T.Vector3(yuks(x - e, z) - yuks(x + e, z), 2 * e, yuks(x, z - e) - yuks(x, z + e)).normalize(); if (egim) g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n); g.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yon)); if (egim) g.position.y = [0, 1, 2, 3].reduce((t, i) => t + yuks(x + Math.sin(i * TAU / 4 + yon) * 4.2, z + Math.cos(i * TAU / 4 + yon) * 4.2), 0) / 4 - .04; sahne.add(g); return g; };
  kur(1928, 114, Math.PI / 2, modul, 4.2); engel.push([1928, 114, 3.6, 7]); for (let i = 0; i < 4; i++) engel.push([1928 + Math.cos(i * TAU / 4) * 4.2, 114 + Math.sin(i * TAU / 4) * 4.2, .5, 1]);
  kur(1923, 95, .5, bayrak); engel.push([1923, 95, .12, 2.4]);
  kur(1737, 78, .3, deney); engel.push([1737, 78, .5, .7]);
  // Altıncı durak: beşe bölünmüş dev kaya. Yedinci ve ikinci durak kayaları
  for (const [x, z, b, t, o] of [[2733, -2910, 5.2, 11, { bas: .92, en: .72, don: .5, kes: 1 }], [2741, -2904, 4.4, 12, { bas: .85, en: .78, don: .9, kes: -1 }], [2744.5, -2913, 3.3, 13, { bas: .8, en: .7, don: 2 }], [2729, -2902, 2.3, 14, { bas: .75, don: 1.2 }], [2737, -2897, 1.7, 15, { bas: .7, don: .2 }],
    [3224, -2936, 2.0, 21, { bas: .85, don: 1 }], [3229, -2931, .9, 22, {}], [-4950, 2906, 1.4, 31, { bas: .8 }], [-4938, 2911, 1.1, 32, { bas: .9, don: 2 }], [624, 262, 1.8, 41, { bas: .55 }], [619, 268, 1.3, 42, { bas: .5, don: 1 }], [2362, 1152, 1.2, 51, { bas: .7 }]]) engel.push(kaya(sahne, yuks, x, z, b, t, o));
  return engel;
}
