// Apollo A7LB giysili astronot. kirmizi: komutan şeritleri. Oturan duruşta kalça orijindedir, ayakta duruşta ayak tabanı.
import * as T from '../../lib/three.module.min.js';
import { mil, pahKutu, torna, tozlu, normalDoku } from './ortak.js';
import { zar } from '../veri.js';
let oz;
const mal = M => oz ??= {
  bez: tozlu(new T.MeshStandardMaterial({ color: 0xdcdad3, roughness: .95, normalMap: normalDoku(128, (u, v) => { let s = 0; for (const [f, g] of [[5, .6], [11, .4]]) { const X = u * f, Y = v * f, a = X | 0, b = Y | 0, p = X - a, q = Y - b, z = (i, j) => zar((a + i) % f, (b + j) % f, f); s += g * ((z(0, 0) * (1 - p) + z(1, 0) * p) * (1 - q) + (z(0, 1) * (1 - p) + z(1, 1) * p) * q); } return s; }, 1.2) }), .3, 'h'),
  kirli: tozlu(new T.MeshStandardMaterial({ color: 0x9c9a94, roughness: 1 }), .8),
  vizor: tozlu(new T.MeshStandardMaterial({ color: 0xd9a441, roughness: .08, metalness: 1 }), .02), kirmizi: M.kirmizi, gri: M.koyu, mavi: tozlu(new T.MeshStandardMaterial({ color: 0x3f5f93, roughness: .6 }), .2),
};
export function astronot(a, u, { kirmizi = false, oturan = true } = {}) {
  const m = mal(a.M), P = (g, q, x = 0, y = 0, z = 0) => a.parca(g, q, x, y, z, u), uzuv = (n, r, q = m.bez) => { for (let i = 0; i < n.length - 1; i++) { P(mil(n[i], n[i + 1], r[i], 12, r[i + 1]), q); P(new T.SphereGeometry(r[i + 1], 12, 8), q, ...n[i + 1]); } };
  const y0 = oturan ? 0 : .92;
  // gövde
  P(torna([[0, -.10], [.17, -.09], [.205, 0], [.195, .12], [.215, .28], [.225, .40], [.19, .50], [.11, .56], [0, .57]], 20).scale(1.06, 1, .84), m.bez, 0, y0, 0);
  // başlık: dış kabuk, altın kaplı güneşlik, boyun halkası
  P(new T.TorusGeometry(.145, .02, 8, 24).rotateX(Math.PI / 2), a.M.metal, 0, y0 + .575, -.01);
  P(new T.SphereGeometry(.172, 24, 16).scale(1, 1.06, 1.06), m.bez, 0, y0 + .72, .012);
  P(new T.SphereGeometry(.180, 24, 14, Math.PI * 1.17, Math.PI * .66, Math.PI * .28, Math.PI * .40).scale(1, 1.04, 1.08), m.vizor, 0, y0 + .725, -.006);
  if (kirmizi) P(new T.CylinderGeometry(.176, .176, .035, 24, 1, true, -.9, 1.8 + Math.PI).rotateZ(Math.PI / 2), m.kirmizi, 0, y0 + .73, .014);
  // sırt çantası ve göğüsteki kumanda kutusu
  P(pahKutu(.50, .66, .25, .035), m.bez, 0, y0 + .27, .29); P(pahKutu(.48, .20, .23, .03), m.bez, 0, y0 + .73, .29); P(mil([.17, y0 + .82, .32], [.17, y0 + 1.14, .32], .004, 6), a.M.metal);
  P(pahKutu(.27, .17, .11, .02), m.bez, 0, y0 + .30, -.215); P(pahKutu(.06, .03, .03, .008), m.kirmizi, .06, y0 + .40, -.22);
  for (const s of [-1, 1]) {
    P(new T.CylinderGeometry(.021, .021, .02, 10).rotateX(Math.PI / 2), s < 0 ? m.mavi : m.kirmizi, s * .085, y0 + .17, -.19);
    uzuv([[s * .10, y0 + .15, -.19], [s * .22, y0 + .05, -.14], [s * .25, y0 + .10, .16]], [.017, .017, .017], a.M.koyu);
    // kollar
    const kol = oturan ? [[s * .235, .44, 0], [s * .335, .20, -.11], [s * (s > 0 && kirmizi ? .30 : .24), .17, -.37]] : [[s * .235, y0 + .44, 0], [s * .36, y0 + .19, .03], [s * .34, y0 + .02, -.16]];
    uzuv(kol, [.085, .070, .055]); P(new T.SphereGeometry(.092, 12, 8), m.bez, ...kol[0]); P(new T.SphereGeometry(.062, 10, 8).scale(1, .75, 1.2), m.gri, kol[2][0], kol[2][1], kol[2][2] - .06);
    if (kirmizi) P(mil(kol[0].map((v, i) => v * .55 + kol[1][i] * .45), kol[0].map((v, i) => v * .35 + kol[1][i] * .65), .083, 12, .081), m.kirmizi);
    // bacaklar ve ay botları
    const bac = oturan ? [[s * .11, 0, 0], [s * .15, .10, -.42], [s * .14, -.28, -.60]] : [[s * .11, y0 - .02, 0], [s * .125, .50, -.03], [s * .13, .12, .02]];
    uzuv(bac, [.112, .092, .080]); if (kirmizi) P(mil(bac[1].map((v, i) => v * .85 + bac[2][i] * .15), bac[1].map((v, i) => v * .65 + bac[2][i] * .35), .094, 12, .091), m.kirmizi);
    P(pahKutu(.15, .13, .34, .045), m.kirli, bac[2][0], bac[2][1] - .06, bac[2][2] - .06);
  }
}
