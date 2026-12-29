// Apollo Lunar Roving Vehicle (LRV-3). Ölçüler NASA LRV kullanım el kitabına yakın.
import * as T from '../../lib/three.module.min.js';
import { mil, pahKutu, torna, boru, tozlu, daire, levha } from './ortak.js';
import { dunyaYonu } from '../gok.js';
import { astronot } from './astronot.js';

let oz;
const tuval = (w, h, ciz) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; return t; };
function ozel() {
  if (oz) return oz; const S = (o, toz, ad = '') => tozlu(new T.MeshStandardMaterial(o), toz, ad);
  const tel = tuval(64, 64, (x, n) => { x.clearRect(0, 0, n, n); x.lineWidth = 7; for (const [c, k] of [['#8f8d88', 1], ['#c4c1b9', -1]]) { x.strokeStyle = c; for (let i = -1; i < 3; i++) { x.beginPath(); x.moveTo(i * 32, k > 0 ? 0 : n); x.lineTo(i * 32 + n, k > 0 ? n : 0); x.stroke(); } } }); tel.repeat.set(46, 6);
  const semsiye = tuval(64, 64, (x, n) => { x.clearRect(0, 0, n, n); x.strokeStyle = '#d8b365'; x.lineWidth = 6; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, n); x.moveTo(0, i * 16); x.lineTo(n, i * 16); x.stroke(); } }); semsiye.repeat.set(30, 12);
  const konsol = tuval(256, 256, (x, n) => { x.fillStyle = '#2b2c2e'; x.fillRect(0, 0, n, n); x.fillStyle = '#d9d8d2'; for (const [a, b, w, h] of [[14, 14, 100, 60], [128, 14, 52, 60], [192, 14, 50, 60]]) x.fillRect(a, b, w, h); x.fillStyle = '#111'; x.beginPath(); x.arc(64, 44, 24, 0, 7); x.fill(); x.fillRect(134, 30, 40, 16); x.fillRect(198, 30, 38, 16); x.strokeStyle = '#eee'; x.lineWidth = 2; for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { x.strokeRect(16 + i * 33, 92 + j * 40, 26, 30); x.fillStyle = '#c9c8c2'; x.beginPath(); x.arc(29 + i * 33, 107 + j * 40, 5, 0, 7); x.fill(); } x.fillStyle = '#d6b13a'; x.fillRect(14, 82, 228, 4); });
  const harita = tuval(256, 128, (x, w, h) => { x.fillStyle = '#cfcdc4'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(70,75,80,.55)'; x.lineWidth = 1; for (let i = 0; i < 60; i++) { x.beginPath(); x.arc((i * 73) % w, (i * 41) % h, 6 + (i * 17) % 26, 0, 7); x.stroke(); } x.fillStyle = '#8d8b84'; for (const k of [64, 128, 192]) x.fillRect(k - 3, 0, 6, h); });
  return oz = {
    tel: S({ map: tel, alphaTest: .45, side: T.DoubleSide, roughness: .5, metalness: .7 }, .25, 'h'), sems: S({ map: semsiye, alphaTest: .4, side: T.DoubleSide, roughness: .35, metalness: .8 }, .03, 'h'),
    konsol: S({ map: konsol, roughness: .7 }, .18, 'h'), harita: S({ map: harita, side: T.DoubleSide, roughness: .8 }, .25, 'h'),
    camurluk: S({ color: 0x9b6f45, roughness: .75, side: T.DoubleSide }, .45), dokuma: S({ color: 0x8c8f8f, roughness: .95, side: T.DoubleSide }, .4), ortu: S({ color: 0xe4e2dc, roughness: .8 }, .3), taban: S({ color: 0xa9a8a4, roughness: .55, metalness: .7, side: T.DoubleSide }, .6),
  };
}
const TAU = Math.PI * 2;
function kur(a) {
  const { M, g } = a, m = ozel(), P = (q, mal, x = 0, y = 0, z = 0, u = g) => a.parca(q, mal, x, y, z, u), kutu = (w, h, d, mal, x, y, z, u = g, p = .012) => P(pahKutu(w, h, d, p), mal, x, y, z, u), tup = (n, r, mal = M.metal, u = g) => { for (let i = 0; i < n.length - 1; i++) P(mil(n[i], n[i + 1], r, 10), mal, 0, 0, 0, u); };
  const Y = .47, R = .024;
  // alüminyum boru şasi: ön, orta, arka bölüm
  for (const s of [-1, 1]) { tup([[s * .50, Y, -1.50], [s * .52, Y, -.62], [s * .72, Y, -.60], [s * .72, Y, .92], [s * .52, Y, .94], [s * .50, Y, 1.52]], R); tup([[s * .52, Y + .02, -1.145], [s * .52, Y + .17, -1.145]], .02); tup([[s * .52, Y + .02, 1.145], [s * .52, Y + .17, 1.145]], .02); }
  for (const z of [-1.50, -1.145, -.61, -.1, .42, .93, 1.145, 1.52]) tup([[-(Math.abs(z) > .95 ? .5 : .72), Y, z], [Math.abs(z) > .95 ? .5 : .72, Y, z]], R * .85);
  // oluklu taban sacı
  P(levha([[-.70, -.58], [.70, -.58], [.70, .90], [-.70, .90]], .012), m.taban, 0, Y + .02, 0); for (let i = 0; i < 17; i++) kutu(.022, .012, 1.44, m.taban, -.64 + i * .08, Y + .03, .16, g, .004);
  // ön bölüm: iki akü, yön jiroskopu ve elektronik; üstlerinde beyaz ve altın örtü
  kutu(.43, .24, .27, m.ortu, -.25, Y + .13, -1.33); kutu(.43, .24, .27, m.ortu, .25, Y + .13, -1.33); kutu(.94, .02, .30, M.gumus, 0, Y + .262, -1.33); kutu(.52, .19, .30, M.altin, -.18, Y + .11, -.98); kutu(.28, .23, .30, m.ortu, .27, Y + .13, -.98); kutu(.30, .015, .32, M.gumus, .27, Y + .25, -.98);
  // televizyonla yayın için haberleşme birimi (LCRU) en önde
  kutu(.56, .16, .24, m.ortu, 0, Y + .19, -1.66); kutu(.54, .014, .22, M.gumus, 0, Y + .278, -1.66); tup([[-.2, Y, -1.50], [-.2, Y + .1, -1.66]], .015); tup([[.2, Y, -1.50], [.2, Y + .1, -1.66]], .015);
  // yer izleyicisi için TV kamerası (sağ ön): kafa görünüme göre döner
  tup([[.47, Y, -1.50], [.47, 1.18, -1.58]], .016); a.direk.position.set(.47, 1.18, -1.58); a.direk.userData.ayri = true;
  { const b = a.bas; kutu(.16, .10, .14, M.koyu, 0, .05, 0, b); kutu(.15, .16, .34, M.altin, 0, .19, -.02, b); P(new T.CylinderGeometry(.052, .045, .16, 20).rotateX(Math.PI / 2), M.siyah, 0, .19, -.26, b); P(new T.CylinderGeometry(.040, .040, .01, 20).rotateX(Math.PI / 2), M.cam, 0, .19, -.336, b); kutu(.18, .01, .22, M.altin, 0, .285, -.14, b); }
  // yüksek kazançlı anten (sol ön): şemsiye gibi açılır, Dünya'ya bakar
  tup([[-.44, Y, -1.50], [-.44, 2.02, -1.54]], .017); const an = new T.Group(); an.userData.ayri = true; an.position.set(-.44, 2.06, -1.54); g.add(an);
  { const kes = []; for (let i = 0; i <= 10; i++) { const r = .48 * i / 10; kes.push([Math.max(r, .012), .62 * r * r + .06]); } P(torna(kes, 40), m.sems, 0, 0, 0, an); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU, n = []; for (let q = 0; q <= 4; q++) { const r = .48 * q / 4; n.push([Math.cos(t) * r, .62 * r * r + .055, Math.sin(t) * r]); } tup(n, .0035, M.altin, an); }
    P(mil([0, 0, 0], [0, .36, 0], .011, 8), M.metal, 0, 0, 0, an); P(new T.CylinderGeometry(.05, .035, .05, 16), M.altin, 0, .36, 0, an); P(new T.CylinderGeometry(.035, .035, .08, 12), M.koyu, 0, 0, 0, an); kutu(.05, .10, .05, M.koyu, .06, .02, 0, an); }
  // düşük kazançlı anten sol koltuğun önünde
  tup([[-.62, Y, -.60], [-.62, 1.32, -.66]], .010); P(new T.ConeGeometry(.05, .12, 14, 1, true).rotateX(-.6), m.ortu, -.62, 1.36, -.66);
  // kumanda konsolu ve T kol
  tup([[0, Y, -.50], [0, .92, -.42]], .022); { const u = new T.Group(); u.position.set(0, 1.04, -.44); u.rotation.x = -.42; g.add(u); kutu(.34, .30, .17, M.koyu, 0, 0, 0, u); P(new T.PlaneGeometry(.31, .27), m.konsol, 0, 0, .0865, u); kutu(.02, .10, .06, m.ortu, 0, .20, .02, u); }
  kutu(.16, .07, .34, M.koyu, 0, .80, -.12); tup([[0, .83, -.18], [0, .95, -.19]], .012, M.siyah); tup([[-.06, .95, -.19], [.06, .95, -.19]], .014, M.siyah); tup([[0, .92, -.42], [0, .80, -.26]], .018);
  // koltuklar: boru iskelet, dokuma kumaş
  for (const s of [-1, 1]) {
    const x = s * .42; tup([[x - .24, Y + .05, .10], [x - .24, .80, .06], [x - .24, .78, .52], [x - .24, 1.30, .66], [x + .24, 1.30, .66], [x + .24, .78, .52], [x + .24, .80, .06], [x + .24, Y + .05, .10]], .014); tup([[x - .24, .79, .30], [x - .24, Y + .04, .42]], .012); tup([[x + .24, .79, .30], [x + .24, Y + .04, .42]], .012); tup([[x - .24, .80, .06], [x + .24, .80, .06]], .014);
    P(new T.PlaneGeometry(.46, .46, 1, 1).rotateX(-Math.PI / 2 + .04), m.dokuma, x, .79, .29); { const q = P(new T.PlaneGeometry(.46, .50), m.dokuma, x, 1.04, .595); q.rotation.x = .265; } for (let i = 0; i < 4; i++) { const q = kutu(.47, .035, .008, m.ortu, x, .86 + i * .12, .548 + i * .0325, g, .003); q.rotation.x = .265; }
    kutu(.045, .02, .32, m.dokuma, s * .70, .97, .30, g, .006); tup([[s * .70, .96, .18], [s * .70, Y, .12]], .011); tup([[s * .70, .96, .44], [s * .70, Y, .44]], .011);       // dış kolçak
    tup([[s * .20, Y + .05, -.55], [s * .20, 1.12, -.52], [s * .30, 1.14, -.50]], .011);                                                                                          // binme tutamağı
    { const q = kutu(.36, .015, .26, m.taban, x, Y + .10, -.46, g, .005); q.rotation.x = .55; }
  }
  // arka: alet paleti, örnek torbaları, kürek, tırmık, maşa, delgi
  tup([[-.50, Y, 1.50], [-.50, 1.08, 1.56], [.50, 1.08, 1.56], [.50, Y, 1.50]], .016); tup([[-.50, .78, 1.53], [.50, .78, 1.53]], .012); P(levha([[-.5, .98], [.5, .98], [.5, 1.52], [-.5, 1.52]], .012), m.taban, 0, Y + .045, 0);
  kutu(.44, .26, .30, m.ortu, -.22, Y + .19, 1.22, g, .03); kutu(.34, .30, .28, m.ortu, .24, Y + .21, 1.22, g, .04); kutu(.30, .34, .10, m.ortu, -.26, 1.0, 1.64, g, .03); kutu(.30, .30, .12, m.ortu, .24, .96, 1.65, g, .03); kutu(.26, .03, .10, M.kirmizi, .24, Y + .37, 1.22, g, .01);
  tup([[.44, .60, 1.60], [.46, 1.52, 1.62]], .010); kutu(.12, .16, .02, M.metal, .46, 1.56, 1.63, g, .006); tup([[.36, .60, 1.60], [.35, 1.40, 1.64]], .009); for (let i = 0; i < 9; i++) P(boru([[.25 + i * .025, 1.40, 1.64], [.25 + i * .025, 1.50, 1.65], [.25 + i * .025, 1.53, 1.60]], .003, 5, 3), M.celik); tup([[-.46, .60, 1.60], [-.47, 1.46, 1.62]], .009); tup([[-.49, 1.46, 1.62], [-.41, 1.52, 1.62]], .008);
  // kablolar
  P(boru([[-.10, Y + .20, -.86], [-.05, Y + .30, -.70], [0, .80, -.50]], .010, 6, 6), M.kablo); P(boru([[.2, Y + .26, -1.60], [.38, Y + .34, -1.62], [.46, .92, -1.55]], .008, 6, 6), M.kablo); P(boru([[-.2, Y + .26, -1.62], [-.36, Y + .36, -1.62], [-.45, 1.0, -1.53]], .008, 6, 6), M.kablo);
  // mürettebat: solda Cernan (komutan, kırmızı şerit), sağda Schmitt
  const s1 = a.surucu = new T.Group(), s2 = new T.Group(); s1.userData.ayri = s2.userData.ayri = true; s1.position.set(-.42, .92, .30); s2.position.set(.42, .92, .30); g.add(s1, s2); astronot(a, s1, { kirmizi: true }); astronot(a, s2, {});
  const v = new T.Vector3(), q = new T.Quaternion(), Yu = new T.Vector3(0, 1, 0);
  a.canli = (t, dt, arac) => { dunyaYonu(v).applyQuaternion(q.copy(arac.g.quaternion).invert()); an.quaternion.setFromUnitVectors(Yu, v); };
}
// Çinko kaplı çelik telden örülmüş tekerlek, titanyum çevronlar, içte darbe halkası
function tekerlek(a) {
  const { M } = a, m = ozel(), R = a.o.tr, w = a.o.tw / 2, kes = [[.205, -w * .72], [.30, -w * .98], [.375, -w], [R - .006, -w * .70], [R, -w * .3], [R, w * .3], [R - .006, w * .70], [.375, w], [.30, w * .98], [.205, w * .72]];
  a.parca(torna(kes, 56).rotateZ(Math.PI / 2), m.tel, 0, 0, 0);
  const cev = new T.BoxGeometry(w * 1.02, .006, .034); for (let i = 0; i < 32; i++) for (const s of [-1, 1]) { const t = i / 32 * TAU, u = new T.Group(); u.rotation.x = t; a.g.add(u); const q = a.parca(cev.clone(), M.titan, s * w * .46, R + .002, 0, u); q.rotation.y = s * .5; }
  a.parca(new T.TorusGeometry(.275, .016, 6, 36).rotateY(Math.PI / 2), M.titan, 0, 0, 0);
  a.parca(torna([[0, .035], [.06, .035], [.09, .012], [.20, -.012], [.212, -.012], [.212, -.03], [.09, -.02], [0, -.02]], 32).rotateZ(-a.yan * Math.PI / 2), M.metal, a.yan * .05, 0, 0); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; a.parca(new T.CylinderGeometry(.018, .018, .012, 10).rotateZ(Math.PI / 2), M.koyu, a.yan * .052, Math.sin(t) * .145, Math.cos(t) * .145); }
  a.parca(new T.CylinderGeometry(.045, .045, .03, 16).rotateZ(Math.PI / 2), M.altin, a.yan * .095, 0, 0);
}
// Yönlenen ama dönmeyen parçalar: göbek motoru ve çamurluk. Sağ arka çamurluğun kopan ucu, mürettebatın bantladığı haritalarla onarılmış halde.
function direksiyon(a) {
  const { M, yan: s } = a, m = ozel(), R = a.o.tr + .055, w = a.o.tw + .06; a.parca(new T.CylinderGeometry(.075, .085, .15, 18).rotateZ(Math.PI / 2), M.koyu, -s * .11, 0, 0); a.parca(pahKutu(.05, .28, .07, .01), M.metal, -s * .17, 0, 0);
  const yay = (b0, b1, mal, r = R) => { const n = Math.ceil((b1 - b0) / .12), p = [], ix = [], uv = []; for (let i = 0; i <= n; i++) { const t = b0 + (b1 - b0) * i / n; for (const [x, k] of [[-w / 2, -.035], [-w / 2 + .012, 0], [w / 2 - .012, 0], [w / 2, -.035]]) { p.push(x, Math.sin(t) * (r + k), Math.cos(t) * (r + k)); uv.push(i / n, x / w + .5); } if (i < n) for (let j = 0; j < 3; j++) { const q = i * 4 + j; ix.push(q, q + 4, q + 1, q + 1, q + 4, q + 5); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return a.parca(g, mal, 0, 0, 0); };
  const onar = a.son && s > 0; yay(onar ? .78 : a.son ? .22 : .62, a.son ? 2.45 : 2.90, m.camurluk); if (onar) yay(.20, .82, m.harita, R + .012);
  a.parca(mil([-s * .14, .10, 0], [-s * .13, R - .02, 0], .010, 8), M.metal, 0, 0, 0);
}
const kol = a => a.sil(1, 1, a.M.metal, 0, 0, 0, a.g, 10);
export const modeller = { lrv: { kur, tekerlek, direksiyon, kol } };
