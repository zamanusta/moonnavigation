// Araç: kurulum (modeller.js), süspansiyon ve sürüş fiziği (Ay yerçekimi 1,62 m/s²). Tekerlek sayısı serbest; ön ve arka tekerlekler yönlenir.
import * as T from '../lib/three.module.min.js';
import { ayMalzeme } from './arazi.js';
import { SINIR } from './veri.js';
import { ARACLAR } from './modeller.js';
import { malzemeler, birlestir } from './araclar/ortak.js';
export const G = 1.62;
const sik = (v, a, b) => Math.max(a, Math.min(b, v)), Y = new T.Vector3(0, 1, 0);
export class Gezgin {
  constructor(sahne, yuks, id) {
    this.yuks = yuks; this.sahne = sahne; this.g = new T.Group(); sahne.add(this.g);
    this.p = new T.Vector3(); this.yon = 0; this.hiz = 0; this.vy = 0; this.dum = 0; this.havada = false; this.egim = 0; this.yol = 0; this.far = false;
    this.M = malzemeler();
    this.lamba = new T.SpotLight(0xffe8cc, 0, 90, .6, .85, 1.1); this.farMal = new T.MeshBasicMaterial({ color: 0x554a40 });
    this.sec(id);
  }
  parca(geo, mal, x, y, z, u = this.g) { const m = new T.Mesh(geo, mal); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; u.add(m); return m; }
  yardimci(g) {
    const M = this.M, kutu = (w, h, d, mal, x, y, z, u = g) => this.parca(new T.BoxGeometry(w, h, d), mal, x, y, z, u), sil = (r, h, mal, x, y, z, u = g, n = 16) => this.parca(new T.CylinderGeometry(r, r, h, n), mal, x, y, z, u);
    return { M, kutu, sil, parca: (q, mal, x, y, z, u = g) => this.parca(q, mal, x, y, z, u), kure: (r, mal, x, y, z, u = g) => this.parca(new T.SphereGeometry(r, 12, 8), mal, x, y, z, u), cubuk: (a, b, r) => this.cubuk(sil(1, 1, M.beyaz, 0, 0, 0), a, b, r) };
  }
  // Aracı değiştirir; konum ve yön korunur.
  sec(id) {
    const o = this.o = ARACLAR.find(a => a.id === id) || ARACLAR[0], g = this.g, M = this.M;
    g.traverse(m => m.geometry?.dispose()); g.clear(); this.direk = new T.Group(); this.bas = new T.Group(); this.direk.add(this.bas); g.add(this.direk);
    const { kutu, sil } = this.yardimci(g); this.direk.userData.ayri = this.bas.userData.ayri = true; const yr = { ...this.yardimci(g), g, M, direk: this.direk, bas: this.bas, o }; o.kur(yr); this.canli = yr.canli; this.surucu = yr.surucu; birlestir(g);
    const [fy, fz] = o.far; this.lamba.position.set(0, fy + .3 * o.k, fz); this.lamba.target.position.set(0, fy - 1.65, fz - 13); g.add(this.lamba, this.lamba.target);
    for (const x of [-.4 * o.k, .4 * o.k]) { const f = new T.Mesh(new T.CylinderGeometry(.034 * o.k, .034 * o.k, .03, 16), this.farMal); f.rotation.x = Math.PI / 2; f.position.set(x, fy, fz); g.add(f); }
    this.tek = [];
    for (const x of [-o.tx, o.tx]) for (const z of o.tz) {
      const d = new T.Group(), t = new T.Group(), R = o.tr; d.add(t); g.add(d); t.userData.ayri = true; const ta = u => ({ ...this.yardimci(u), g: u, M, o, yan: Math.sign(x), sira: o.tz.indexOf(z), son: z === o.tz.at(-1) });
      if (o.tekerlek) o.tekerlek(ta(t)); else {
        this.parca(new T.CylinderGeometry(R, R, o.tw, 28, 1, true).rotateZ(Math.PI / 2), M.lastik, 0, 0, 0, t);
      for (let i = 0; i < o.dis; i++) { const a = i / o.dis * 6.2832; kutu(o.tw, R * .055, R * .075, M.koyu, 0, Math.sin(a) * R, Math.cos(a) * R, t).rotation.x = -a + Math.PI / 2; }
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; kutu(o.tw * .17, R * .075, R, M.metal, 0, Math.sin(a) * R / 2, Math.cos(a) * R / 2, t).rotation.x = -a; }
      sil(R * .3, o.tw * .73, M.koyu, 0, 0, 0, t, 12).rotation.z = Math.PI / 2;
      }
      o.direksiyon?.(ta(d)); birlestir(d);
      this.tek.push({ d, t, x, z, y: R, oz: z });
    }
    // salıncak kolları: her tekerlekte altlı üstlü iki kol, gövdedeki mafsaldan göbeğe uzanır
    this.kol = this.tek.flatMap(t => ['alt', 'ust'].map(tip => { const u = new T.Group(); g.add(u); o.kol({ ...this.yardimci(u), g: u, M, o }, tip); birlestir(u); return { u, t, tip }; }));
    this.hiz = this.vy = 0; this.otur(0);
  }
  cubuk(m, a, b, r) { a = new T.Vector3(...a); b = new T.Vector3(...b); const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, .5); m.scale.set(r, l, r); m.quaternion.setFromUnitVectors(Y, d.divideScalar(l)); return m; }
  yer(x, z, yon = this.yon) { this.p.set(x, this.yuks(x, z), z); this.yon = yon; this.hiz = this.vy = 0; this.otur(0); }
  ileri(v = new T.Vector3()) { return v.set(-Math.sin(this.yon), 0, -Math.cos(this.yon)); }
  // gaz ve direksiyon -1..1
  guncelle(dt, gaz, dir, hizli, fren, kayalar) {
    const o = this.o, azami = hizli ? o.hizli : o.hiz, p = this.p, f = this.ileri();
    const e = .8 * o.k, gx = (this.yuks(p.x + e, p.z) - this.yuks(p.x - e, p.z)) / (2 * e), gz = (this.yuks(p.x, p.z + e) - this.yuks(p.x, p.z - e)) / (2 * e), dik = Math.atan(Math.hypot(gx, gz)), yokus = gx * f.x + gz * f.z;
    this.egim = dik * 180 / Math.PI;
    if (!this.havada) {
      const tutus = Math.max(0, 1 - (Math.max(0, Math.atan(yokus * Math.sign(gaz || 1))) / .72) ** 3);
      if (gaz) { const hed = gaz * (gaz < 0 ? o.hiz * .55 : azami); this.hiz += sik(hed - this.hiz, -5 * dt, (hizli ? 4.2 : 3) * tutus * dt); }
      this.hiz -= G * yokus / Math.sqrt(1 + yokus * yokus) * dt * (gaz || Math.abs(yokus) > .5 ? 1 : 0);
      this.hiz *= Math.exp(-dt * (fren ? 3 : gaz ? .05 : .7)); if (!gaz && Math.abs(this.hiz) < .06) this.hiz = 0;
    }
    this.dum += sik(dir - this.dum, -3.2 * dt, 3.2 * dt);
    const aci = this.dum * .62 * (.35 + .65 * o.k) / (1 + Math.abs(this.hiz) * .11);
    if (!this.havada) this.yon -= Math.abs(this.hiz) < .5 && !gaz ? this.dum * .7 * dt : this.hiz * Math.tan(aci) / (o.tz.at(-1) - o.tz[0]) * dt;
    this.ileri(f); p.x += f.x * this.hiz * dt; p.z += f.z * this.hiz * dt;
    if (dik > .62 && !this.havada) { const k = (dik - .62) * 9 * dt, l = Math.hypot(gx, gz); p.x -= gx / l * k; p.z -= gz / l * k; }
    const carp = kayalar.it(p, o.carp, o.asar);          // kafadan çarpınca durur, sıyırınca kayanın yanından kayar
    if (carp) { const k = -(f.x * carp[0] + f.z * carp[1]) * Math.sign(this.hiz); if (k > 0) { this.hiz *= Math.exp(-dt * 12 * k * k); if (gaz) this.yon += (f.z * carp[0] - f.x * carp[1] >= 0 ? 1 : -1) * Math.sign(gaz) * k * 1.1 * dt; } }
    this.kaya = kayalar; kayalar.ayikla(p, 4);
    this.sinir = Math.abs(p.x) > SINIR - 5 || Math.abs(p.z) > SINIR - 5; p.x = sik(p.x, -SINIR, SINIR); p.z = sik(p.z, -SINIR, SINIR); if (this.sinir) this.hiz *= .9;
    this.yol += Math.abs(this.hiz) * dt; this.otur(dt, aci);
  }
  otur(dt, aci = 0) {
    const o = this.o, p = this.p, c = Math.cos(this.yon), s = Math.sin(this.yon);
    // Her tekerlek zemini ve altındaki tası ayrı izler; gövde altısının ortalamasına oturur.
    let tas = 0;
    for (const t of this.tek) {
      const X = p.x + t.x * c + t.z * s, Z = p.z - t.x * s + t.z * c, b = dt && this.kaya && !this.havada ? this.kaya.tumsek(X, Z, o.tr, o.asar) : 0;
      t.b = dt ? (t.b || 0) + (b - (t.b || 0)) * Math.min(1, dt * 25) : 0; t.h = this.yuks(X, Z) + t.b; tas += t.b;
    }
    if (tas) this.hiz *= Math.exp(-dt * .5 * tas / o.asar);        // tırmanış hızı biraz keser
    // tekerleklere oturan düzlem
    let ort = 0, sag = 0, arka = 0, xx = 0, zz = 0; const n = this.tek.length, zo = this.tek.reduce((a, t) => a + t.z, 0) / n; for (const t of this.tek) { ort += t.h / n; sag += t.h * t.x; arka += t.h * (t.z - zo); xx += t.x * t.x; zz += (t.z - zo) ** 2; } sag /= xx; arka /= zz; ort -= arka * zo;
    if (dt > 0) {
      const t = p.y + this.vy * dt - G * dt * dt / 2;
      if (t > ort + .015) { this.havada = t > ort + .12; p.y = t; this.vy -= G * dt; }
      else { this.havada = false; const v = sik((ort - p.y) / dt, -12, 12); this.vy += (v - this.vy) * Math.min(1, dt * 9); p.y = ort; }
    } else p.y = ort;
    const x = new T.Vector3(c, sag, -s).normalize(), z = new T.Vector3(s, arka, c).normalize(), y = z.clone().cross(x).normalize(); x.crossVectors(y, z);
    const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); this.g.quaternion.slerp(q, dt ? 1 - Math.exp(-dt * (this.havada ? 1.5 : 14)) : 1); this.g.position.copy(p);
    for (const t of this.tek) {
      const duz = p.y + t.x * sag + t.z * arka, hed = o.tr + sik(t.h - duz, -.32 * o.k, .4 * o.k); t.y += (hed - t.y) * (dt ? Math.min(1, dt * 22) : 1); t.d.position.set(t.x, t.y, t.z);
      t.d.rotation.y = t.oz === o.tz[0] ? -aci : aci; t.t.rotation.x -= this.hiz * dt / o.tr;
    }
    for (const { u, t, tip } of this.kol) { const sg = Math.sign(t.x), y = tip === 'alt' ? -.10 : .10; this.cubuk(u, [sg * o.ic, o.pivot + y, t.z], [t.x - sg * o.tw * .55, t.y + y * 1.1, t.z], .02); }
    if (dt) this.canli?.(this.t = (this.t || 0) + dt, dt, this);
    this.g.updateMatrixWorld(true);
  }
  farAyar(ac) { this.far = ac; this.lamba.intensity = ac ? 34 : 0; this.farMal.color.set(ac ? 0xfff2dd : 0x554a40); }
}

// Tekerlek izleri: zemine serili şeritler
export class Izler {
  constructor(sahne, yuks) {
    this.n = 2400; this.i = 0; this.dolu = 0; this.yuks = yuks; this.son = null; const g = this.geo = new T.BufferGeometry(), v = this.n * 2 * 4;
    this.pos = new T.BufferAttribute(new Float32Array(v * 3), 3).setUsage(T.DynamicDrawUsage); const uv = new Float32Array(v * 2), ix = [];
    for (let q = 0; q < this.n * 2; q++) { uv.set([0, 0, 1, 0, 0, 1, 1, 1], q * 8); const k = q * 4; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    g.setAttribute('position', this.pos); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix);
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = 'rgba(20,19,18,.34)'; x.fillRect(2, 0, 28, 32); x.fillStyle = 'rgba(8,8,7,.42)'; x.strokeStyle = 'rgba(8,8,7,.5)'; x.lineWidth = 3; for (let i = -8; i < 40; i += 8) { x.beginPath(); x.moveTo(3, i); x.lineTo(16, i + 6); x.lineTo(29, i); x.stroke(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    this.m = new T.Mesh(g, ayMalzeme(new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: T.DoubleSide }), { ad: 'iz' })); this.m.frustumCulled = false; this.m.renderOrder = 1; sahne.add(this.m);
  }
  sil() { this.pos.array.fill(0); this.pos.needsUpdate = true; this.son = this.sonKenar = null; }
  guncelle(r, isik) {
    this.m.material.opacity = .35 + .65 * isik;
    if (r.havada) { this.son = null; return; }
    const c = Math.cos(r.yon), s = Math.sin(r.yon), o = r.o, w = o.tw / 2, k = [-o.tx, o.tx].map(x => [r.p.x + x * c + o.tz.at(-1) * s, r.p.z - x * s + o.tz.at(-1) * c]);
    if (!this.son) { this.son = k; return; } const d = Math.hypot(k[0][0] - this.son[0][0], k[0][1] - this.son[0][1]); if (d < Math.max(.2, .5 * o.k)) return; if (d > 5) { this.son = k; this.sonKenar = null; return; }
    const kenar = k.map(([x, z]) => [[x - w * c, z + w * s], [x + w * c, z - w * s]]), es = this.sonKenar || kenar;
    for (let t = 0; t < 2; t++) [...es[t], ...kenar[t]].forEach(([x, z], j) => this.pos.setXYZ((this.i * 2 + t) * 4 + j, x, this.yuks(x, z) + .012 + .013 * o.k, z));
    this.i = (this.i + 1) % this.n; this.sonKenar = kenar; this.son = k; this.pos.needsUpdate = true;
  }
}
