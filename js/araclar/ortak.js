// Araç modellerinin ortak yapı taşları: malzemeler (dosyasız, tuvalde üretilen dokular), geometri yardımcıları ve parçaları birleştirme.
// Ölçüler metre, ön taraf -z, y yukarı. Bütün malzemeler ayMalzeme'den geçer: tepe gölgesi ve toz ondan gelir.
import * as T from '../../lib/three.module.min.js';
import { ayMalzeme } from '../arazi.js';
import { zar } from '../veri.js';

// ---- dokular
const tuval = (n, ciz, renk = true) => {
  const c = document.createElement('canvas'); c.width = c.height = n; ciz(c.getContext('2d'), n);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (renk) t.colorSpace = T.SRGBColorSpace; return t;
};
// yükseklik işlevinden (0..1, döşenebilir) normal haritası
export const normalDoku = (n, h, guc = 2) => tuval(n, x => {
  const im = x.createImageData(n, n), v = new Float32Array(n * n); for (let i = 0; i < n * n; i++) v[i] = h(i % n / n, (i / n | 0) / n);
  for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) {
    const dx = (v[y * n + (k + n - 1) % n] - v[y * n + (k + 1) % n]) * guc * n / 64, dy = (v[((y + 1) % n) * n + k] - v[((y + n - 1) % n) * n + k]) * guc * n / 64, l = Math.hypot(dx, dy, 1), i = (y * n + k) * 4;
    im.data[i] = 128 + 127 * dx / l; im.data[i + 1] = 128 + 127 * dy / l; im.data[i + 2] = 128 + 127 / l; im.data[i + 3] = 255;
  }
  x.putImageData(im, 0, 0);
}, false);
const gurultu = (f, k) => (u, v) => { const X = u * f, Y = v * f, a = Math.floor(X), b = Math.floor(Y), p = X - a, q = Y - b, s = p * p * (3 - 2 * p), t = q * q * (3 - 2 * q), z = (i, j) => zar((a + i) % f, (b + j) % f, k); return (z(0, 0) * (1 - s) + z(1, 0) * s) * (1 - t) + (z(0, 1) * (1 - s) + z(1, 1) * s) * t; };
// buruşuk folyo: üst üste binen kıvrım çizgileri
const folyo = (() => { const g = [4, 9, 19].map((f, i) => gurultu(f, 40 + i)); return (u, v) => { let s = 0; g.forEach((q, i) => s += (1 - Math.abs(q(u, v) * 2 - 1)) ** 2 / (1 + i)); return s / 1.8; }; })();

// Toz: yukarı bakan yüzlerde ve girintilerde birikir. miktar 0..1
export function tozlu(m, miktar = .35, ad = '') {
  const u = { uToz: { value: miktar } };
  return ayMalzeme(m, { ad: 'arac' + ad, uniforms: u, derle: s => {
    s.vertexShader = 'varying vec3 vYer;varying vec3 vNd;\n' + s.vertexShader.replace('#include <fog_vertex>', 'vYer=position;vNd=normalize(mat3(modelMatrix)*objectNormal);\n#include <fog_vertex>');
    s.fragmentShader = `varying vec3 vYer;varying vec3 vNd;uniform float uToz;
      float tz1(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
       #define TH(a) fract(sin(dot(i+a,vec3(127.1,311.7,74.7)))*43758.5453)
       return mix(mix(mix(TH(vec3(0,0,0)),TH(vec3(1,0,0)),f.x),mix(TH(vec3(0,1,0)),TH(vec3(1,1,0)),f.x),f.y),mix(mix(TH(vec3(0,0,1)),TH(vec3(1,0,1)),f.x),mix(TH(vec3(0,1,1)),TH(vec3(1,1,1)),f.x),f.y),f.z);}
      ` + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float tzN=tz1(vYer*9.)*.6+tz1(vYer*37.)*.4,tzK=clamp(uToz*(.35+1.25*smoothstep(-.1,.9,vNd.y))*(.45+1.1*tzN),0.,.95);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.150,.145,.137),tzK);roughnessFactor=mix(roughnessFactor,.97,tzK);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor*=1.-tzK;');
  } });
}

let hazir;
// Paylaşılan malzemeler. Yenisi gerekirse kendi dosyanızda tozlu(new T.MeshStandardMaterial({...}), toz) ile kurun ve modül düzeyinde bir kez üretin.
export function malzemeler() {
  if (hazir) return hazir;
  const S = (o, toz) => tozlu(new T.MeshStandardMaterial(o), toz, o.normalMap || o.map ? 'h' : '');
  const fN = normalDoku(256, folyo, 1.6); fN.repeat.set(1, 1);
  const boya = normalDoku(128, (u, v) => gurultu(32, 3)(u, v) * .15, .6);
  const orgu = normalDoku(64, (u, v) => .5 + .5 * Math.sin(u * 50.265) * Math.sin(v * 50.265), .8);
  const hucre = tuval(512, (x, n) => {                       // güneş hücreleri: 4 x 4, ince gümüş yollar
    x.fillStyle = '#0a1024'; x.fillRect(0, 0, n, n); const k = n / 4;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const g = x.createLinearGradient(i * k, j * k, (i + 1) * k, (j + 1) * k), t = zar(i, j, 5) * 14; g.addColorStop(0, `rgb(${16 + t},${24 + t},${62 + t})`); g.addColorStop(1, `rgb(${10 + t},${15 + t},${40 + t})`); x.fillStyle = g;
      x.beginPath(); const a = i * k + 4, b = j * k + 4, w = k - 8, c = 12; x.moveTo(a + c, b); x.lineTo(a + w - c, b); x.lineTo(a + w, b + c); x.lineTo(a + w, b + w); x.lineTo(a, b + w); x.lineTo(a, b + c); x.fill();
      x.fillStyle = 'rgba(170,180,200,.5)'; for (let q = 1; q < 10; q++) x.fillRect(a, b + q * w / 10, w, 1); x.fillStyle = 'rgba(200,205,215,.8)'; x.fillRect(a + w * .3, b, 2, w); x.fillRect(a + w * .7, b, 2, w);
    }
  });
  hazir = {
    beyaz: S({ color: 0xe2ded6, roughness: .55, metalness: .05, normalMap: boya, normalScale: new T.Vector2(.3, .3) }, .3),
    koyu: S({ color: 0x242426, roughness: .7, metalness: .25 }, .28),
    siyah: S({ color: 0x0c0c0e, roughness: .5, metalness: .1 }, .18),
    metal: S({ color: 0x9b9a98, roughness: .38, metalness: .9 }, .12),          // işlenmiş alüminyum
    celik: S({ color: 0x6f6e70, roughness: .3, metalness: 1 }, .08),
    titan: S({ color: 0x8b8074, roughness: .45, metalness: .85 }, .12),
    altin: S({ color: 0xc79a4a, roughness: .33, metalness: .95, normalMap: fN, normalScale: new T.Vector2(1.1, 1.1) }, .22),   // kapton folyo
    gumus: S({ color: 0xc9c9cc, roughness: .3, metalness: .95, normalMap: fN, normalScale: new T.Vector2(1, 1) }, .25),
    bakir: S({ color: 0xa8623a, roughness: .4, metalness: .9 }, .2),
    kumas: S({ color: 0xbfb8a8, roughness: .95, metalness: 0, normalMap: orgu }, .35),
    kablo: S({ color: 0x17171a, roughness: .8, metalness: 0 }, .22),
    cam: S({ color: 0x05070c, roughness: .06, metalness: .2 }, .05),
    panel: S({ color: 0xffffff, map: hucre, roughness: .22, metalness: .35 }, .3),
    kirmizi: S({ color: 0xa3231c, roughness: .6, metalness: .1 }, .2),
    lastik: S({ color: 0x86837e, roughness: .42, metalness: .85, side: T.DoubleSide }, .4),
  };
  hazir.panelTers = hazir.panel.clone(); hazir.panelTers.side = T.DoubleSide; hazir.panelTers.onBeforeCompile = hazir.panel.onBeforeCompile; hazir.panelTers.customProgramCacheKey = hazir.panel.customProgramCacheKey;
  return hazir;
}

// ---- geometri (hepsi BufferGeometry döndürür, merkezde)
// pahlı kutu: kenarlar ışığı yakalar. p: pah genişliği
export function pahKutu(w, h, d, p = .01) {
  p = Math.min(p, w * .49, h * .49, d * .49); const s = new T.Shape(), a = w / 2 - p, b = h / 2 - p; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: d - 2 * p, bevelEnabled: true, bevelThickness: p, bevelSize: p, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -(d - 2 * p) / 2); return g;
}
// noktalar: [[x,y,z],...] boyunca yumuşak boru (kablo, boru, tüp)
export const boru = (nokta, r, dilim = 6, adim = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(nokta.map(n => new T.Vector3(...n)), false, 'centripetal'), Math.max(2, (nokta.length - 1) * adim), r, dilim, false);
// kesit: [[r,y],...] ile döndürme yüzeyi (y ekseni)
export const torna = (kesit, n = 32) => new T.LatheGeometry(kesit.map(([r, y]) => new T.Vector2(r, y)), n);
// düz levha: [[x,z],...] dış hat, h kalınlık, yatay. delik: iç hatların listesi
export function levha(hat, h, delik = [], pah = 0) {
  const s = new T.Shape(hat.map(([x, z]) => new T.Vector2(x, -z))); for (const d of delik) s.holes.push(new T.Path(d.map(([x, z]) => new T.Vector2(x, -z))));
  return new T.ExtrudeGeometry(s, { depth: h - 2 * pah, bevelEnabled: pah > 0, bevelThickness: pah, bevelSize: pah, bevelSegments: 1 }).rotateX(-Math.PI / 2).translate(0, -h / 2 + pah, 0);
}
export const daire = (r, n = 24, x = 0, z = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.28318) * r, z + Math.sin(i / n * 6.28318) * r]);
// a'dan b'ye silindir
export function mil(a, b, r, n = 12, r2 = r) {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), l = d.length(); const g = new T.CylinderGeometry(r2, r, l, n); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.divideScalar(l))); return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
}

// Bir grubun altındaki bütün parçaları malzemeye göre tek ağa indirir. userData.ayri işaretli alt gruplar (dönen, oynayan parçalar) kendi içinde birleşir.
export function birlestir(kok) {
  const ters = new T.Matrix4(), m = new T.Matrix4(), kume = new Map(), ayri = []; kok.updateMatrixWorld(true); ters.copy(kok.matrixWorld).invert();
  const sil = [];
  const gez = o => {
    for (const c of [...o.children]) {
      if (c.userData.ayri) { ayri.push(c); continue; }
      if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material)) { const k = c.material; (kume.get(k) || kume.set(k, []).get(k)).push([c.geometry, m.multiplyMatrices(ters, c.matrixWorld).clone(), c.castShadow]); sil.push(c); }
      gez(c);
    }
  };
  gez(kok);
  for (const c of ayri) { const yer = m.multiplyMatrices(ters, c.matrixWorld).clone(); kok.add(c); yer.decompose(c.position, c.quaternion, c.scale); }
  for (const c of sil) c.removeFromParent();
  for (const [mal, l] of kume) {
    let n = 0; const p = l.map(([g, w, golge]) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(w); if (w.determinant() < 0) { for (const a of Object.values(q.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const x = a.array[(i + 1) * a.itemSize + k]; a.array[(i + 1) * a.itemSize + k] = a.array[(i + 2) * a.itemSize + k]; a.array[(i + 2) * a.itemSize + k] = x; } } n += q.attributes.position.count; g.dispose(); return q; });
    const g = new T.BufferGeometry(); let o = 0; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
    for (const q of p) { P.set(q.attributes.position.array, o * 3); N.set(q.attributes.normal.array, o * 3); if (q.attributes.uv) U.set(q.attributes.uv.array, o * 2); o += q.attributes.position.count; q.dispose(); }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2));
    const x = new T.Mesh(g, mal); x.castShadow = x.receiveShadow = true; kok.add(x);
  }
  for (const c of ayri) birlestir(c);
  return kok;
}
