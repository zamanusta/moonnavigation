// Ana döngü: yükleme, girdi, kameralar, göstergeler, harita ve keşif.
import * as T from '../lib/three.module.min.js';
import { indir, png16, yuks, enlemBoylam, dunya, YAKIN, SINIR } from './veri.js';
import { Arazi } from './arazi.js';
import { Kayalar } from './kayalar.js';
import { Gok, AYGUNU, gunesYonu } from './gok.js';
import { Son } from './son.js';
import { Gezgin, Izler, G } from './gezgin.js';
import { ARACLAR } from './modeller.js';
import { Toz } from './toz.js';
import { Ses } from './ses.js';
import { bolge } from './bolgeler.js';
import { nesneKur } from './nesneler.js';
import { VR, sar } from './vr.js';

const $ = i => document.getElementById(i), sik = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;
const ANAHTAR = 'ay-gezinti-1';
let kayit = {}; try { kayit = JSON.parse(localStorage.getItem(ANAHTAR)) || {}; } catch {}
const dokunmatik = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('dokun', dokunmatik);

// Oyun aşaması için olay kanalı: olaylar.addEventListener('bulundu', e => e.detail)
export const olaylar = new EventTarget();
const duyur = (ad, detail) => olaylar.dispatchEvent(new CustomEvent(ad, { detail }));

function hata(m) { $('yukle').textContent = m; $('basla').style.cssText = 'height:auto;padding:12px 16px'; }

async function kur() {
  const tuval = $('sahne');
  let cizer; try { cizer = new T.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' }); } catch { return hata('Bu tarayıcıda 3B çizim (WebGL 2) kapalı'); }
  if (!window.DecompressionStream) return hata('Tarayıcınızı güncellemeniz gerekiyor');
  cizer.toneMapping = T.ACESFilmicToneMapping; cizer.toneMappingExposure = 1.3; cizer.shadowMap.enabled = true; cizer.shadowMap.type = T.PCFSoftShadowMap;

  const sahne = new T.Scene(), kam = new T.PerspectiveCamera(62, 1, .3, 90000), arazi = new Arazi(sahne, cizer), kayalar = new Kayalar(sahne, yuks), gok = new Gok(sahne, cizer), son = new Son(cizer, sahne, kam);
  const vr = new VR(cizer, sahne, kam); vr.peceAcik = kayit.pece !== false;      // kam, VR gövdesine bağlanır; VR dışında gövde yerinde durur
  let ry, rota = [], NOKTALAR = [], istek = 0;
  // yükleme: bölgenin dört dosyası iner, açılır ve sahneye takılır
  const resim = b => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => no(new Error('Doku açılamadı')); i.src = u; });
  const doku = i => { const t = new T.Texture(i); t.format = T.RedFormat; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  async function bolgeYukle(id, yaz) {
    const no = ++istek, b = bolge(id), kok = `veri/${b.id}/`, cevap = await fetch(kok + 'meta.json'); if (!cevap.ok) throw new Error('Bölge bilgisi alınamadı');
    const meta = await cevap.json(); let inen = 0; const ilerle = n => { inen += n; if (no === istek) yaz(`${b.ad} yükleniyor`, Math.min(1, inen / meta.bayt)); };
    const [hy, hu, dy, du] = await Promise.all(['yukseklik-yakin.png', 'yukseklik-uzak.png', 'doku-yakin.jpg', 'doku-uzak.jpg'].map(f => indir(kok + f, ilerle))); if (no !== istek) return false;
    yaz('Arazi hazırlanıyor', 1);
    const [yakin, uzak, ri, ru] = await Promise.all([png16(hy, meta.yakin.min, meta.yakin.adim, b.taban), png16(hu, meta.uzak.min, meta.uzak.adim, b.taban), resim(dy), resim(du)]); if (no !== istek) return false;
    rota = await fetch(kok + 'rota.json').then(c => c.json()).catch(() => []); await arazi.on; if (no !== istek) return false;
    Object.assign(dunya, { id: b.id, taban: b.taban, ox: meta.uzak.dogu, oz: meta.uzak.guney || 0, la: meta.konum.enlem, lo: meta.konum.boylam, yakin, uzak });
    arazi.yukle(yakin, uzak, doku(ri), doku(ru)); ry = ri; NOKTALAR = b.noktalar; kayalar.yogun = b.kaya; kayalar.sabit = nesneKur(b.id, sahne, yuks); kayalar.hx = null; return true;
  }
  const baslaYaz = (m, o) => { $('basla').disabled = $('bVR').disabled = true; $('basla').style.setProperty('--oran', o); $('yukle').textContent = o < 1 ? `${m}, %${Math.round(o * 100)}` : m; };
  const ilkArac = ARACLAR.find(a => a.id === kayit.arac) || ARACLAR[0];
  const yerler = kayit.yerler || {};
  await bolgeYukle(kayit.bolge || ilkArac.bolge, baslaYaz);
  const arac = new Gezgin(sahne, yuks, ilkArac.id), izler = new Izler(sahne, yuks), toz = new Toz(sahne, yuks), ses = new Ses();

  const d = { saat: 7.55, akis: 24 / AYGUNU / 3600, mod: 'giris', kamera: 0, hedef: null, bulunan: new Set(kayit.bulunan || []), t: 0 };
  if (Number.isFinite(kayit.saat)) d.saat = kayit.saat;
  // Aracı bölgedeki son yerine, ilk gelişte iniş aracının yanına koyar.
  function yerles(basa) {
    const b = bolge(dunya.id), n = b.noktalar[0], q = b.noktalar.find(q => q.id === b.bak), y = !basa && yerler[b.id];
    if (y && Number.isFinite(y.x) && Number.isFinite(y.z)) arac.yer(sik(y.x, -SINIR, SINIR), sik(y.z, -SINIR, SINIR), y.yon || 0);
    else arac.yer(n.x + 9, n.z - 9, Math.atan2(n.x + 9 - q.x, n.z - 9 - q.z));
  }
  yerles();
  const kaydet = () => { yerler[dunya.id] = { x: arac.p.x, z: arac.p.z, yon: arac.yon }; try { localStorage.setItem(ANAHTAR, JSON.stringify({ yerler, bolge: dunya.id, saat: d.saat, arac: arac.o.id, bulunan: [...d.bulunan], pece: vr.peceAcik })); } catch {} };
  setInterval(() => d.mod !== 'giris' && $('gecis').hidden && kaydet(), 5000);

  // kalite ve boyut
  // Herkes orta kalitede (telefonda hafif) başlar; kare hızı yüksekse masaüstünde tam kaliteye çıkılır.
  let kalite = 1, duzey = -1, kIstek = 0;                        // görüntü düzeyi: 0 hafif (telefon), 1 orta, 2 tam
  const duzeyi = k => k < 1 || dokunmatik && k === 1 ? 0 : k === 1 ? 1 : 2;
  const boy = () => { if (cizer.xr.isPresenting) return; const u = duzeyi(kalite); if (u !== duzey) { duzey = u; arazi.kaliteAyar(u); son.kalite(u); }
    const w = innerWidth, h = innerHeight; cizer.setPixelRatio(kalite === .7 ? .7 : Math.min(devicePixelRatio, kalite)); cizer.setSize(w, h, false); kam.aspect = w / h; kam.fov = w < h ? 76 : 62; kam.updateProjectionMatrix(); };
  // Yeni düzeyin gölgelendiricileri arka planda derlenir, sonra geçilir
  async function kaliteKoy(k) { const no = ++kIstek; if (duzeyi(k) !== duzey) await son.hazirla(duzeyi(k), arazi); if (no !== kIstek) return; kalite = k; $('aKalite').value = String(k); boy(); topl = say = 0; }
  addEventListener('resize', boy); boy(); $('aKalite').value = String(kalite); $('aKalite').onchange = e => { otomatik = false; kaliteKoy(+e.target.value); };

  // girdi
  const tus = new Set(), bak = { yaw: 0, pitch: .2, uz: 8.5, son: -9 }, kol = { x: 0, y: 0 }; let hizliD = false;
  const HAR = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1, ShiftLeft: 1, ShiftRight: 1 };
  const panelAcik = () => !$('harita').hidden || !$('ayar').hidden || !$('garaj').hidden || !$('kunye').hidden || !$('gecis').hidden;
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { kapat(); return; }
    if (d.mod === 'giris' || !$('gecis').hidden || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return;
    if (e.code === 'Space' && e.target.tagName === 'BUTTON') return;
    if (HAR[e.code]) { e.preventDefault(); if (!panelAcik()) tus.add(e.code); return; } if (e.repeat) return;
    ({ KeyC: kameraDegis, KeyG: () => $('garaj').hidden ? garajAc() : kapat(), KeyE: inBin, KeyL: farlar, KeyM: () => $('harita').hidden ? haritaAc() : kapat(), KeyR: () => { if (d.mod === 'surus') arac.yer(arac.p.x, arac.p.z); } })[e.code]?.();
  });
  addEventListener('keyup', e => tus.delete(e.code)); addEventListener('blur', () => { tus.clear(); kol.x = kol.y = 0; hizliD = false; });
  let sur = new Map(), kistir = 0;
  tuval.addEventListener('pointerdown', e => { sur.set(e.pointerId, [e.clientX, e.clientY]); tuval.setPointerCapture(e.pointerId); tuval.focus({ preventScroll: true }); });
  tuval.addEventListener('pointermove', e => {
    const s = sur.get(e.pointerId); if (!s) return; const k = kam.fov / innerHeight * RAD * (sur.size > 1 ? 0 : 1.5);
    bak.yaw -= (e.clientX - s[0]) * k; bak.pitch = sik(bak.pitch + (e.clientY - s[1]) * k, -1.2, 1.35); bak.son = d.t; sur.set(e.pointerId, [e.clientX, e.clientY]);
    if (sur.size === 2) { const [a, b] = [...sur.values()], u = Math.hypot(a[0] - b[0], a[1] - b[1]); if (kistir) bak.uz = sik(bak.uz * kistir / u, 4.5, 45); kistir = u; }
  });
  const birak = e => { sur.delete(e.pointerId); kistir = 0; }; tuval.addEventListener('pointerup', birak); tuval.addEventListener('pointercancel', birak);
  tuval.addEventListener('wheel', e => { e.preventDefault(); bak.uz = sik(bak.uz * Math.exp(e.deltaY * .001), 4.5, 45); }, { passive: false });
  const kEl = $('kol'), kTop = kEl.firstElementChild; kEl.style.pointerEvents = 'auto'; kEl.style.touchAction = 'none';
  const kolHar = e => { const r = kEl.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); kol.x = x / l; kol.y = y / l; kTop.style.transform = `translate(${kol.x * 33}px,${kol.y * 33}px)`; };
  kEl.addEventListener('pointerdown', e => { kEl.setPointerCapture(e.pointerId); kolHar(e); }); kEl.addEventListener('pointermove', e => kEl.hasPointerCapture(e.pointerId) && kolHar(e));
  const kolB = () => { kol.x = kol.y = 0; kTop.style.transform = ''; }; kEl.addEventListener('pointerup', kolB); kEl.addEventListener('pointercancel', kolB);
  $('bHizli').onclick = () => { hizliD = !hizliD; $('bHizli').setAttribute('aria-pressed', hizliD); }; $('bZipla').onpointerdown = () => zipla();

  // araçtan inme, yürüme
  const yaya = { p: new T.Vector3(), vy: 0, yerde: true, v: new T.Vector2(), adim: 0 };
  let ipT; const ipucu = (m, sn = 5) => { $('ipucu').textContent = m; clearTimeout(ipT); ipT = setTimeout(() => $('ipucu').textContent = '', sn * 1000); };
  const KAMERA = ['Takip kamerası', 'Arabanın içinden', 'Tekerlek kamerası'];
  function kameraDegis() { if (d.mod !== 'surus') return ipucu('Kamera seçenekleri araçtayken çalışır'); d.kamera = (d.kamera + 1) % 3; bak.yaw = 0; bak.pitch = d.kamera ? 0 : .2; ipucu(KAMERA[d.kamera], 2); }
  function inBin() {
    if (d.mod === 'surus') {
      if (Math.abs(arac.hiz) > 1.5 || arac.havada) return ipucu('Önce aracı durdurun');
      arac.hiz = 0; const c = Math.cos(arac.yon), s = Math.sin(arac.yon); const yn = arac.o.tx + 1.4; yaya.p.set(arac.p.x - yn * c, 0, arac.p.z + yn * s); yaya.p.y = yuks(yaya.p.x, yaya.p.z); yaya.vy = 0; yaya.v.set(0, 0); d.mod = 'yaya'; bak.yaw = arac.yon; bak.pitch = 0;
      ipucu(vr.oturum ? 'Yürüyorsunuz. A ile zıplayın, yerçekimi Dünya’nın altıda biri' : dokunmatik ? 'Yürüyorsunuz. Yerçekimi Dünya’nın altıda biri, zıplamayı deneyin. Araca dönmek için menüyü açın' : 'Yürüyorsunuz. Boşluk tuşuyla zıplayın, yerçekimi Dünya’nın altıda biri', 6);
    } else if (d.mod === 'yaya') { if (yaya.p.distanceTo(arac.p) > 6) return ipucu(`Araç ${Math.round(yaya.p.distanceTo(arac.p))} metre uzakta, yanına gidin`); d.mod = 'surus'; bak.yaw = 0; bak.pitch = .2; vr.hizala(); }
    $('bIn').textContent = d.mod === 'yaya' ? 'Araca bin' : 'Araçtan in'; $('bZipla').hidden = d.mod !== 'yaya';
  }
  function zipla() { if (d.mod === 'yaya' && yaya.yerde) { yaya.vy = 2.3; toz.ayak(yaya.p.x, yaya.p.z, 1); yaya.yerde = false; } }
  function farlar() { arac.farAyar(!arac.far); d.farEl = true; $('bFar').setAttribute('aria-pressed', arac.far); }
  function yuru(dt, ileri, yan, kos) {
    const p = yaya.p, c = Math.cos(bak.yaw), s = Math.sin(bak.yaw), h = kos ? 3.4 : 1.7, l = Math.max(1, Math.hypot(ileri, yan)), k = 1 - Math.exp(-dt * (yaya.yerde ? 5 : .35));
    yaya.v.x += ((-s * ileri + c * yan) / l * h - yaya.v.x) * k; yaya.v.y += ((-c * ileri - s * yan) / l * h - yaya.v.y) * k;
    const e = .5, gx = yuks(p.x + e, p.z) - yuks(p.x - e, p.z), gz = yuks(p.x, p.z + e) - yuks(p.x, p.z - e), dik = Math.hypot(gx, gz); if (dik > .9 && yaya.yerde) { yaya.v.x -= gx / dik * (dik - .9) * 14 * dt; yaya.v.y -= gz / dik * (dik - .9) * 14 * dt; }
    p.x = sik(p.x + yaya.v.x * dt, -SINIR, SINIR); p.z = sik(p.z + yaya.v.y * dt, -SINIR, SINIR); kayalar.it(p, .3, .3);
    const ax = p.x - arac.p.x, az = p.z - arac.p.z, a = Math.hypot(ax, az); const yr = arac.o.carp + .6; if (a < yr && p.y < arac.p.y + 1.5 * arac.o.k) { p.x = arac.p.x + ax / (a || 1) * yr; p.z = arac.p.z + az / (a || 1) * yr; }
    const y = yuks(p.x, p.z); if (yaya.yerde && p.y - y > .35) yaya.yerde = false; if (!yaya.yerde) { yaya.vy -= G * dt; p.y += yaya.vy * dt; if (p.y <= y) { p.y = y; yaya.yerde = true; toz.ayak(p.x, p.z, Math.min(1.4, -yaya.vy * .6)); yaya.vy = 0; } } else p.y = y;
    if (yaya.yerde) { const a = Math.floor(yaya.adim * .9); yaya.adim += yaya.v.length() * dt; if (Math.floor(yaya.adim * .9) !== a) toz.ayak(p.x, p.z, .35 + yaya.v.length() * .12); }
  }

  // kameralar
  const kp = new T.Vector3(), hd = new T.Vector3(), tmp = new T.Vector3(), eul = new T.Euler(0, 0, 0, 'YXZ'); let izYaw = arac.yon, sarsinti = 0;
  const azalt = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function kamera(dt) {
    if (vr.oturum) return kameraVR(dt);
    const p = arac.p, o = arac.o, k = o.k;
    const yk = Math.max(.08, .3 * k); if (kam.near !== yk) { kam.near = yk; kam.updateProjectionMatrix(); }      // küçük araca yaklaşınca kesilmesin
    if (d.mod === 'giris') { const a = arac.yon + .75 + (azalt ? 0 : Math.sin(d.t * .06) * .35); kam.position.set(p.x + Math.sin(a) * 7.5 * k, 0, p.z + Math.cos(a) * 7.5 * k); kam.position.y = Math.max(yuks(kam.position.x, kam.position.z) + .9 * k, p.y + 1.5 * k); hd.set(p.x, p.y + 1.55 * k, p.z); kam.up.set(0, 1, 0); kam.lookAt(hd); return; }
    if (d.mod === 'yaya') { eul.set(-bak.pitch, bak.yaw, 0); kam.quaternion.setFromEuler(eul); kam.position.copy(yaya.p); kam.position.y += 1.72 + (yaya.yerde && !azalt ? Math.abs(Math.sin(yaya.adim * .9 * Math.PI)) * (.03 + yaya.v.length() * .035) : 0); return; }
    if (d.kamera === 0) {
      if (d.t - bak.son > 3 && Math.abs(arac.hiz) > 1 && !sur.size) { bak.yaw = Math.atan2(Math.sin(bak.yaw), Math.cos(bak.yaw)) * Math.exp(-dt * 1.2); bak.pitch += (.2 - bak.pitch) * (1 - Math.exp(-dt)); }
      izYaw += Math.atan2(Math.sin(arac.yon - izYaw), Math.cos(arac.yon - izYaw)) * (1 - Math.exp(-dt * 3.5)); const a = izYaw + bak.yaw, r = bak.uz * k + Math.abs(arac.hiz) * .12, b = sik(bak.pitch, -.12, 1.35);
      kp.set(p.x + Math.sin(a) * Math.cos(b) * r, p.y + 1.3 * k + Math.sin(b) * r, p.z + Math.cos(a) * Math.cos(b) * r); kp.y = Math.max(kp.y, yuks(kp.x, kp.z) + .7 * k); kam.position.copy(kp); hd.set(p.x, p.y + 1.5 * k, p.z); kam.lookAt(hd); if (bak.pitch < -.12) kam.rotateX(-.12 - bak.pitch);   // kamera yere inince bakış göğe kalkar
    } else {
      const tek = d.kamera === 2; tmp.set(...(tek ? [-1.95 * k, k, 1.5 * k] : o.goz)); kam.position.copy(arac.g.localToWorld(tmp)); kam.position.y = Math.max(kam.position.y, yuks(kam.position.x, kam.position.z) + .4 * k);
      eul.set(-bak.pitch * (tek ? 1 : 1) - (tek ? .12 : .02), bak.yaw - (tek ? .1 : 0), 0); kam.quaternion.copy(arac.g.quaternion).multiply(new T.Quaternion().setFromEuler(eul));
    }
    sarsinti = azalt ? 0 : Math.min(Math.abs(arac.hiz) / 20, 1) * .012 * k * (arac.havada ? 0 : 1); kam.position.y += Math.sin(d.t * 41) * sarsinti; kam.position.x += Math.sin(d.t * 33) * sarsinti * .6;
  }

  // harita
  const taban = document.createElement('canvas'); const HN = 2048, H1 = YAKIN / HN; taban.width = taban.height = HN; function haritaBoya() { const x = taban.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.drawImage(ry, 0, 0, HN, HN); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#d9d6cf'; x.fillRect(0, 0, HN, HN); x.globalCompositeOperation = 'screen'; x.fillStyle = '#141414'; x.fillRect(0, 0, HN, HN); } haritaBoya();
  const tuvalBoy = c => { const o = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * o), h = Math.round(c.clientHeight * o); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const x = c.getContext('2d'); x.setTransform(o, 0, 0, o, 0, 0); x.clearRect(0, 0, c.clientWidth, c.clientHeight); return [x, c.clientWidth, c.clientHeight]; };
  const MAVI = '#f0c45c', YAZI = '#f1f0ec', KOYU = '#111214', ROTA = ['#7fd1c0', '#f0c45c', '#e58fb0'], font = (n, a = 600) => `${a} ${n}px "Saira Semi Condensed","Arial Narrow",sans-serif`;
  const nokta = (x, X, Y, r, dolu, hedef) => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = hedef ? '#fff' : dolu ? MAVI : KOYU; x.fill(); x.lineWidth = 2.5; x.strokeStyle = hedef ? KOYU : dolu ? KOYU : YAZI; x.stroke(); };
  const ok = (x, X, Y, a, b) => { x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.moveTo(0, -b); x.lineTo(b * .7, b * .8); x.lineTo(0, b * .4); x.lineTo(-b * .7, b * .8); x.closePath(); x.fillStyle = '#fff'; x.strokeStyle = KOYU; x.lineWidth = 2; x.stroke(); x.fill(); x.restore(); };
  const ben = () => d.mod === 'yaya' ? yaya.p : arac.p, yonum = () => -(d.mod === 'yaya' ? bak.yaw : arac.yon);
  // Apollo 17 mürettebatının gerçekte izlediği yol, üç gezi üç renk
  const rotaCiz = (x, P, kal) => { x.save(); x.lineWidth = kal; x.lineJoin = 'round'; x.setLineDash([kal * 3, kal * 2.2]); rota.forEach((y, i) => { x.strokeStyle = ROTA[i]; x.beginPath(); y.forEach((q, j) => { const [X, Y] = P(q); j ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); }); x.restore(); };
  function mini(hx, hw) {
    const [x, w] = hx ? [hx, hw] : tuvalBoy($('miniT')), p = ben(), AL = 900, k = w / AL, kx = (p.x + YAKIN / 2 - AL / 2) / H1, kz = (p.z + YAKIN / 2 - AL / 2) / H1; x.fillStyle = KOYU; x.fillRect(0, 0, w, w); x.drawImage(taban, kx, kz, AL / H1, AL / H1, 0, 0, w, w); rotaCiz(x, q => [w / 2 + (q[0] - p.x) * k, w / 2 + (q[1] - p.z) * k], 1.5);
    const ciz = (n, h) => { let X = (n.x - p.x) * k, Y = (n.z - p.z) * k; const l = Math.hypot(X, Y), m = w / 2 - 12; if (l > m) { X *= m / l; Y *= m / l; } nokta(x, w / 2 + X, w / 2 + Y, l > m ? 4 : 6, d.bulunan.has(n.id), h); };
    NOKTALAR.forEach(n => ciz(n)); if (d.hedef) ciz(d.hedef, true); if (d.mod === 'yaya') nokta(x, w / 2 + (arac.p.x - p.x) * k, w / 2 + (arac.p.z - p.z) * k, 5, true); ok(x, w / 2, w / 2, yonum(), 9);
  }
  function buyuk() {
    const [x, w] = tuvalBoy($('buyuk')), k = w / YAKIN, P = q => [(q.x + YAKIN / 2) * k, (q.z + YAKIN / 2) * k]; x.imageSmoothingQuality = 'high'; x.drawImage(taban, 0, 0, w, w); rotaCiz(x, q => P({ x: q[0], z: q[1] }), 2.2); x.font = font(w < 420 ? 13 : 15); x.lineJoin = 'round';
    const dolu = [], kisa = n => n.ad.split(',')[0]; for (const n of NOKTALAR) { const [X, Y] = P(n); dolu.push([X - 9, Y - 9, X + 9, Y + 9]); }
    for (const n of NOKTALAR) {          // ad, çakışmayan ilk yana yazılır; yer yoksa yalnızca nokta kalır
      const [X, Y] = P(n), g = x.measureText(kisa(n)).width, yan = [[X + 13, Y + 5], [X - g - 13, Y + 5], [X - g / 2, Y - 13], [X - g / 2, Y + 24]].find(([a, b]) => a > 4 && a + g < w - 4 && b > 16 && b < w - 6 && dolu.every(q => a > q[2] || a + g < q[0] || b - 13 > q[3] || b + 3 < q[1]));
      nokta(x, X, Y, 7, d.bulunan.has(n.id)); if (!yan) continue; const [a, b] = yan; dolu.push([a, b - 13, a + g, b + 3]); x.lineWidth = 4; x.strokeStyle = KOYU; x.fillStyle = YAZI; x.strokeText(kisa(n), a, b); x.fillText(kisa(n), a, b);
    }
    if (d.hedef) { const [X, Y] = P(d.hedef), [a, b] = P(ben()); x.setLineDash([6, 5]); x.lineWidth = 2; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(a, b); x.lineTo(X, Y); x.stroke(); x.setLineDash([]); nokta(x, X, Y, 7, 0, 1); } ok(x, ...P(ben()), yonum(), 12);
  }
  const uzMetin = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
  function liste() {
    const p = ben(); $('liste').replaceChildren(...NOKTALAR.map(n => {
      const li = document.createElement('li'), a = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'), t = document.createElement('button'); b.textContent = n.ad; const bul = d.bulunan.has(n.id); s.textContent = uzMetin(Math.hypot(n.x - p.x, n.z - p.z)) + (bul ? ', keşfedildi' : ', keşfedilmedi'); s.className = bul ? 'ok' : ''; a.append(b, s); t.textContent = 'Işınlan'; t.setAttribute('aria-label', n.ad + ' yakınına ışınlan'); t.onclick = () => isinlan(n); li.append(a, t); return li;
    }));
  }
  function isinlan(n) {                  // noktanın çevresindeki en düz yere, noktaya bakarak
    let en = 1e9, X = n.x, Z = n.z; const R = n.r + 60; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, x = n.x + Math.sin(a) * R, z = n.z + Math.cos(a) * R; if (Math.abs(x) > SINIR - 40 || Math.abs(z) > SINIR - 40) continue; const e = Math.hypot(yuks(x + 3, z) - yuks(x - 3, z), yuks(x, z + 3) - yuks(x, z - 3)); if (e < en) { en = e; X = x; Z = z; } }
    if (d.mod === 'yaya') { d.mod = 'surus'; $('bIn').textContent = 'Araçtan in'; $('bZipla').hidden = true; } arac.yer(X, Z, Math.atan2(X - n.x, Z - n.z)); izYaw = arac.yon; izler.son = izler.sonKenar = null; bak.yaw = 0; bak.pitch = .2; kapat();
  }
  function haritaAc() { kapat(); tus.clear(); $('harita').hidden = false; liste(); buyuk(); $('harita').querySelector('[data-kapat]').focus(); }
  function kapat() { $('harita').hidden = $('ayar').hidden = $('garaj').hidden = $('kunye').hidden = true; tuval.focus({ preventScroll: true }); }
  document.querySelectorAll('[data-kapat]').forEach(b => b.onclick = kapat);
  $('buyuk').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); d.hedef = { id: 'hedef', ad: 'Hedef', x: sik(((e.clientX - r.left) / r.width - .5) * YAKIN, -SINIR + 10, SINIR - 10), z: sik(((e.clientY - r.top) / r.height - .5) * YAKIN, -SINIR + 10, SINIR - 10) }; buyuk(); };
  // Telefonda düğmeler menüde durur, ayrıntılı değerler hıza dokununca açılır
  const menu = a => { $('dugmeler').classList.toggle('acik', a); $('bMenu').setAttribute('aria-expanded', a); if (a && dokunmatik) { $('gosterge').classList.remove('acik'); $('gosterge').setAttribute('aria-expanded', false); } };
  $('bMenu').onclick = () => menu(!$('dugmeler').classList.contains('acik')); $('dugmeler').addEventListener('click', () => menu(false));
  addEventListener('pointerdown', e => { if (!e.target.closest?.('#dugmeler,#bMenu')) menu(false); });
  if (dokunmatik) { const g = $('gosterge'), ac = () => g.setAttribute('aria-expanded', g.classList.toggle('acik')); g.setAttribute('role', 'button'); g.setAttribute('aria-expanded', false); g.setAttribute('aria-label', 'Sürüş değerleri'); g.tabIndex = 0; g.onclick = ac; g.onkeydown = e => { if (e.key === 'Enter') ac(); }; }
  $('mini').onclick = $('bHarita').onclick = haritaAc; $('bKamera').onclick = kameraDegis; $('bIn').onclick = inBin; $('bFar').onclick = farlar;
  const gunesM = () => { gunesYonu(d.saat, tmp); const y = Math.asin(tmp.y) / RAD; return y > -.3 ? Math.max(0, Math.round(y)) + '°' + (d.saat < 12 ? ' doğuda' : ' batıda') : 'battı'; };
  $('bAyar').onclick = () => { kapat(); tus.clear(); $('ayar').hidden = false; $('aSaat').value = d.saat; $('aSaatY').textContent = gunesM(); }; $('aSaat').oninput = e => { d.saat = +e.target.value % 24; $('aSaatY').textContent = gunesM(); }; $('aAkis').onchange = e => d.akis = +e.target.value; $('aSes').onchange = e => ses.ayar(e.target.checked);
  $('dugmeler').addEventListener('click', () => { if (!panelAcik()) tuval.focus({ preventScroll: true }); });

  // araç seçimi
  async function aracSec(id, kendi = true) {
    const o = ARACLAR.find(a => a.id === id); if (!o) return; const uzak = kendi && o.bolge !== dunya.id;
    if (!uzak && d.mod === 'yaya' && yaya.p.distanceTo(arac.p) > 6) return ipucu('Araç değiştirmek için aracın yanına gidin');
    if (d.mod !== 'giris') kaydet(); arac.sec(id); izler.son = izler.sonKenar = null; garajCiz(); duyur('arac', o);
    if (uzak) return bolgeGit(o.bolge); istek++; if (d.mod === 'giris') basHazir(); arac.yer(arac.p.x, arac.p.z); if (d.mod !== 'giris') kaydet();
  }
  const gecisYaz = (m, o) => { $('gecisYazi').textContent = m; $('gecis').style.setProperty('--oran', o); };
  async function bolgeGit(id) {
    const giris = d.mod === 'giris'; if (!giris) { kaydet(); kapat(); tus.clear(); $('gecis').hidden = false; gecisYaz('Hazırlanıyor', 0); }
    try { if (!await bolgeYukle(id, giris ? baslaYaz : gecisYaz)) return; } catch (e) { console.error(e); if (giris) hata('Yüklenemedi: ' + e.message); else { $('gecis').hidden = true; ipucu('Bölge yüklenemedi, bağlantınızı denetleyin'); } return; }
    haritaBoya(); izler.sil(); d.hedef = null; $('kart').hidden = true; if (d.mod === 'yaya') { d.mod = 'surus'; $('bIn').textContent = 'Araçtan in'; $('bZipla').hidden = true; }
    yerles(); izYaw = arac.yon; bak.yaw = 0; bak.pitch = .2; $('gecis').hidden = true; if (giris) basHazir(); else { kaydet(); ipucu(bolge(id).ad, 4); } duyur('bolge', bolge(id));
  }
  function basHazir() { $('basla').disabled = $('bVR').disabled = false; $('yukle').textContent = yerler[dunya.id] ? 'Kaldığım yerden devam et' : 'Sürmeye başla';  }
  for (const ad of ['kunye']) document.querySelectorAll(`[data-${ad}]`).forEach(b => b.onclick = () => { kapat(); tus.clear(); $(ad).hidden = false; $(ad).scrollTop = 0; $(ad).querySelector('[data-kapat]').focus(); });
  function garajCiz() {
    document.querySelectorAll('#secim button,#aracListe button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === arac.o.id)); $('secimBilgi').textContent = `${arac.o.kunye}, ${bolge(arac.o.bolge).ad}. ${arac.o.olcu}. ${arac.o.bilgi}`;
  }
  const dugme = (o, m) => { const b = document.createElement('button'); b.dataset.id = o.id; b.textContent = m; b.onclick = () => { const k = d.mod === 'giris' || $('aKendi').checked; if (d.mod !== 'giris') kapat(); aracSec(o.id, k); }; return b; };
  $('secim').append(...ARACLAR.map(o => dugme(o, o.ad)));
  $('aracListe').append(...ARACLAR.map(o => { const li = document.createElement('li'), a = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'), t = document.createElement('p'), q = dugme(o, 'Seç'); q.setAttribute('aria-label', o.ad + ' aracını seç'); b.textContent = o.ad; s.textContent = `${o.kunye}, ${o.olcu}, ${bolge(o.bolge).ad}`; t.textContent = o.bilgi; a.append(b, s); li.append(a, q, t); return li; }));
  const tekArac = ARACLAR.length < 2; $('bArac').hidden = $('secim').hidden = $('secimBilgi').hidden = tekArac;
  function garajAc() { if (tekArac) return; kapat(); tus.clear(); $('garaj').hidden = false; garajCiz(); } $('bArac').onclick = garajAc; garajCiz();

  function pusula(hx, hw) {
    const [x, w] = hx ? [hx, hw] : tuvalBoy($('serit')), p = ben(), y = d.mod === 'yaya' ? -bak.yaw : -(arac.yon + (d.kamera ? bak.yaw : izYaw - arac.yon + bak.yaw)), fark = a => Math.atan2(Math.sin(a - y), Math.cos(a - y)), A = 1.15, X = f => w / 2 + f / A * w / 2; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.9)'; x.shadowBlur = 5;
    for (let i = 0; i < 24; i++) { const f = fark(i * Math.PI / 12); if (Math.abs(f) > A) continue; const b = i % 3 === 0; x.fillStyle = YAZI; if (b) { x.font = font(i % 6 ? 15 : 19); x.fillText(['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'][i / 3], X(f), 19); } else x.fillRect(X(f) - 1, 8, 2, 9); }
    x.font = font(14); let son = []; { const f = fark(Math.atan2(gok.dunyaY.x, -gok.dunyaY.z)); if (Math.abs(f) < A) { const q = X(f); x.fillStyle = '#8fc1ee'; x.beginPath(); x.arc(q, 32, 4.5, 0, 7); x.fill(); x.fillText('Dünya', q, 53); son.push(q); } }
    for (const n of [...(d.hedef ? [d.hedef] : []), ...NOKTALAR.map(n => ({ ...n, u: Math.hypot(n.x - p.x, n.z - p.z) })).sort((a, b) => a.u - b.u)]) { const f = fark(Math.atan2(n.x - p.x, -(n.z - p.z))); if (Math.abs(f) > A) continue; const q = X(f), m = uzMetin(Math.hypot(n.x - p.x, n.z - p.z)); nokta(x, q, 32, 4.5, d.bulunan.has(n.id), n.id === 'hedef'); if (son.every(s => Math.abs(s - q) > 58)) { x.fillStyle = n.id === 'hedef' ? '#fff' : MAVI; x.fillText(m, q, 53); son.push(q); } }
    x.shadowBlur = 0;
  }
  let kartT; function bul(n) { d.bulunan.add(n.id); kaydet(); ses.bul(); vr.titret(.8, 180); $('kartUst').textContent = `Keşfedildi, ${NOKTALAR.filter(q => d.bulunan.has(q.id)).length}/${NOKTALAR.length}`; $('kart').querySelector('h2').textContent = n.ad; $('kartBilgi').textContent = n.bilgi; $('kart').hidden = false; clearTimeout(kartT); kartT = setTimeout(() => $('kart').hidden = true, 16000); duyur('bulundu', n); }
  $('kartKapat').onclick = () => { $('kart').hidden = true; tuval.focus({ preventScroll: true }); };

  // VR (Meta Quest): Quest Tarayıcısında "VR’da oyna". Sol çubuk sür, yürü; sağ tetik gaz, sol tetik geri; kavrama hızlı; A fren, zıpla; B in, bin;
  // X kamera; Y far; sağ çubuk 30° döndürür, ona basmak en yakın keşfedilmemiş noktaya ışınlar; sol çubuğa basmak durmuş aracı düzeltir.
  const DON = Math.PI / 6, goz = new T.Vector3(); let vrMod = '', vrYon = 0, vrY = null, vrOnce = null, vrMetin = '';
  function vrKur() {
    document.querySelectorAll('[data-vr]').forEach(b => b.onclick = vrGir);
    VR.destek().then(v => { if (!v) return; document.querySelectorAll('.vr').forEach(e => e.hidden = false);
      Promise.all([500, 600].map(a => document.fonts.load(font(40, a)))).then(() => vrMetin = '', () => {}); });   // panolar ilk çizimde yedek yazı tipine düşmesin
    $('aPece').checked = vr.peceAcik; $('aPece').onchange = e => { vr.peceAcik = e.target.checked; if (d.mod !== 'giris') kaydet(); };
  }
  async function vrGir() {
    if (vr.oturum || vrOnce !== null || !navigator.xr || d.mod === 'giris' && $('basla').disabled) return;
    const istek = vr.iste(); if (d.mod === 'giris') basla();        // oturum, dokunuş sürerken istenmeli; ses de bu dokunuşla açılır
    let oturum; try { oturum = await istek; } catch (e) { console.error(e); return ipucu('VR başlatılamadı', 6); }
    kapat(); tus.clear(); kol.x = kol.y = 0; hizliD = false; vrOnce = kalite;
    await kaliteKoy(.7);                                             // gözlükte hafif düzey: son işlem yok, doğrudan göz arabelleğine çizilir
    try { await vr.basla(oturum, vrCik); } catch (e) { console.error(e); oturum.end().catch(() => {}); vrCik(); return ipucu('VR başlatılamadı', 6); }
    izYaw = arac.yon; vrY = null; vrMod = '';
    ipucu(d.mod === 'yaya' ? 'Sol çubukla yürüyün, A ile zıplayın, B ile araca binin. Sağ çubuk döndürür.' : 'Sol çubuk ya da sağ tetikle sürün, A fren. B araçtan iner, X kamerayı, Y farları değiştirir. Sağ çubuk döndürür, ona basınca en yakın keşfe ışınlanırsınız.', 12);
  }
  function vrCik() { if (d.mod !== 'yaya') bak.yaw = 0; bak.pitch = d.mod === 'yaya' ? 0 : .2; topl = say = 0; vrMod = ''; boy(); if (vrOnce !== null) kaliteKoy(vrOnce); vrOnce = null; tuval.focus({ preventScroll: true }); }
  function vrTuslar(g) {
    const b = g.bas;
    if (b.has('B')) inBin(); if (b.has('X')) kameraDegis(); if (b.has('Y')) farlar();
    if (b.has('solCubuk') && d.mod === 'surus' && Math.abs(arac.hiz) < 1.5) { arac.yer(arac.p.x, arac.p.z); ipucu('Araç düzeltildi', 2); }
    if (b.has('sagCubuk')) { const p = ben(), u = n => Math.hypot(n.x - p.x, n.z - p.z), n = NOKTALAR.filter(q => !d.bulunan.has(q.id)).sort((a, c) => u(a) - u(c))[0]; if (n) { isinlan(n); ipucu(`${n.ad} yakınına ışınlandınız`, 4); } else ipucu('Bu bölgedeki bütün noktalar keşfedildi', 4); }
    if (g.don) { if (d.mod === 'yaya') vr.govde.rotation.y += g.don * DON; else vr.don += g.don * DON; }
  }
  // Bakışı gözlük verir, oyun gövdeyi taşır. Sürüşte göz, kafanın ilk ölçülen yeri düşülerek hedefe oturur (oturan da ayakta duran da aynı yerden bakar).
  function kameraVR(dt) {
    const p = arac.p, o = arac.o, k = o.k, g = vr.govde, h = kam.position, boy = vr.olc() || 1.6;   // h: kafanın gövdedeki yeri (bir önceki kare)
    const yk = Math.max(.08, .3 * k); if (kam.near !== yk) { kam.near = yk; kam.updateProjectionMatrix(); }
    let hiz, don = 0;
    if (d.mod === 'yaya') {        // ayaklar yerde: gövdenin kökü zeminde, kafa yayanın tam üstünde
      const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); g.position.set(yaya.p.x - h.x * c - h.z * s, yaya.p.y, yaya.p.z + h.x * s - h.z * c); hiz = yaya.v.length();
    } else {
      let yaw;
      if (d.kamera === 0) {        // takip: aracın arkasında ve üstünde. Dönüş yumuşatılır; yükseklik süzülür ki taşlarda sarsılmasın. Sağ çubuk aracın çevresinde döndürür.
        const once = izYaw; izYaw += sar(arac.yon - izYaw) * (1 - Math.exp(-dt * 2.5)); don = (izYaw - once) / dt; yaw = izYaw + vr.don;
        const r = 6.5 * k + Math.abs(arac.hiz) * .08; goz.set(p.x + Math.sin(yaw) * r, 0, p.z + Math.cos(yaw) * r);
        const y = Math.max(p.y + 2.3 * k, yuks(goz.x, goz.z) + k); vrY = vrY === null || Math.abs(y - vrY) > 5 * k ? y : vrY + (y - vrY) * (1 - Math.exp(-dt * 4)); goz.y = vrY;
      } else {                     // direk ya da tekerlek: aracın üstünde oturur gibi; aracın yönü izlenir, eğimi değil
        don = sar(arac.yon - vrYon) / dt; tmp.set(...(d.kamera === 2 ? [-1.95 * k, k, 1.5 * k] : o.goz)); goz.copy(arac.g.localToWorld(tmp)); yaw = arac.yon + vr.don; vrY = null;
      }
      vrYon = arac.yon; const c = Math.cos(yaw), s = Math.sin(yaw), ox = vr.orta.x, oz = vr.orta.y;
      g.rotation.set(0, yaw, 0); g.position.set(goz.x - ox * c - oz * s, goz.y - boy, goz.z + ox * s - oz * c);
      bak.yaw = sar(vr.yaw - arac.yon); hiz = Math.abs(arac.hiz);   // direğin başı bakılan yöne döner
    }
    g.updateMatrixWorld(true); vr.izle(dt); vr.peceAyar(dt, Math.min(1, Math.max(0, (hiz - 1.5) / 12) + Math.abs(don) * .3)); vrMod = d.mod;
  }
  // VR göstergesi: ekrandaki harita, pusula ve değerlerin kopyası, altında kumanda özeti
  function vrTablo() {
    const { x, gen: W, yuk: H } = vr.tablo, bulunan = NOKTALAR.filter(n => d.bulunan.has(n.id)).length, SOLUK = '#b9bcc2';
    x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(17,18,20,.88)'; x.beginPath(); x.roundRect(0, 0, W, H, 28); x.fill();
    x.save(); x.beginPath(); x.roundRect(24, 24, 300, 300, 20); x.clip(); x.translate(24, 24); mini(x, 300); x.restore();
    x.save(); x.translate(350, 12); x.scale(1.5, 1.5); pusula(x, 650 / 1.5); x.restore();
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = YAZI; x.font = font(104); const hz = $('hiz').textContent, hw = x.measureText(hz).width; x.fillText(hz, 350, 212);
    x.font = font(34, 500); x.fillText('km/sa', 362 + hw, 212); x.fillStyle = MAVI; x.fillText(d.mod === 'yaya' ? 'Yürüyüş' : KAMERA[d.kamera], 690, 212);
    x.font = font(32, 500); [['Güneş', $('saat').textContent], ['Yükselti', $('yukselti').textContent], ['Eğim', $('egim').textContent], ['Keşif', `${bulunan}/${NOKTALAR.length}`]].forEach(([a, b], i) => {
      const X = 350 + (i % 2) * 330, Y = 266 + (i >> 1) * 48; x.fillStyle = SOLUK; x.fillText(a, X, Y); x.fillStyle = YAZI; x.fillText(b, X + 130, Y); });
    x.font = font(27, 500); x.fillStyle = SOLUK;
    (d.mod === 'yaya' ? ['Sol çubuk yürü · Kavrama koş · A zıpla · B araca bin', 'Sağ çubuk dön · Sağ çubuğa bas: en yakın keşfe ışınlan', bolge(dunya.id).ad]
      : ['Sol çubuk ya da sağ tetik sür · Sol tetik geri · Kavrama hızlı · A fren', 'B araçtan in · X kamera · Y far · Sağ çubuk dön, bas: keşfe ışınlan', `${bolge(dunya.id).ad} · Sol çubuğa bas: durmuş aracı düzelt`]).forEach((l, i) => x.fillText(l, 24, 386 + i * 42));
    vr.tablo.doku.needsUpdate = true;
  }
  // Yazı panosu: bölge yükleniyor > ipucu > keşif kartı (ipucu kısa sürer, kart sonra yine görünür). Ekrandakinin aynısı; değişince yeniden çizilir.
  const satirlar = (x, t, en) => { const s = []; let l = ''; for (const k of t.split(' ')) { const a = l ? l + ' ' + k : k; if (l && x.measureText(a).width > en) { s.push(l); l = k; } else l = a; } if (l) s.push(l); return s; };
  function vrYazi() {
    const ip = $('ipucu').textContent, m = !$('gecis').hidden ? ['', $('gecisYazi').textContent, ''] : ip ? ['', '', ip] : !$('kart').hidden ? [$('kartUst').textContent, $('kart').querySelector('h2').textContent, $('kartBilgi').textContent] : null;
    const s = JSON.stringify(m); if (s === vrMetin) return; vrMetin = s; vr.yazi.m.visible = !!m; if (!m) return;
    // zemin yazının boyunca: panonun kalanı saydam kalır
    const { x, gen: W, yuk: H } = vr.yazi, ust = 34 + (m[0] ? 46 : 0) + (m[1] ? 78 : 0), sy = m[1] ? 46 : 54; x.font = font(m[1] ? 34 : 40, 500);
    const sat = satirlar(x, m[2], W - 80).slice(0, Math.floor((H - ust - 24) / sy)); let y = 34;
    x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(17,18,20,.9)'; x.beginPath(); x.roundRect(0, 0, W, Math.min(H, ust + sat.length * sy + 24), 28); x.fill(); x.textAlign = 'left'; x.textBaseline = 'top';
    if (m[0]) { x.font = font(32); x.fillStyle = MAVI; x.fillText(m[0], 40, y); y += 46; }
    if (m[1]) { x.font = font(56); x.fillStyle = YAZI; x.fillText(m[1], 40, y); y += 78; }
    x.font = font(m[1] ? 34 : 40, 500); x.fillStyle = YAZI; for (const l of sat) { x.fillText(l, 40, y); y += sy; }
    vr.yazi.doku.needsUpdate = true;
  }

  // döngü
  let kare = 0, topl = 0, say = 0, otomatik = true, kenarU = -99;
  // Gökteki Dünya'nın yanında hafif bir yazı; tepenin ardında ya da görüş dışındayken görünmez
  const dv = new T.Vector3(), dunyaE = $('dunyaYazi');
  function dunyaYaz() {
    let g = d.mod === 'giris' ? 0 : 1; const y = gok.dunyaY, k = kam.position;
    if (g > .05) { for (let u = 40; u < 30000 && y.y < .6; u *= 1.25) if (yuks(k.x + y.x * u, k.z + y.z * u) > k.y + y.y * u) { g = 0; break; } }
    if (g > .05) { dv.copy(k).addScaledVector(y, 1000).project(kam); if (dv.z > 1 || Math.abs(dv.x) > .97 || Math.abs(dv.y) > .95) g = 0; }
    const ad = gok.evre < .02 ? 'Dünya (gece yüzü)' : 'Dünya'; if (dunyaE.textContent !== ad) dunyaE.textContent = ad;     // Güneş'e yakınken karanlıktır
    dunyaE.style.opacity = g > .05 ? g * .75 : 0; if (g > .05) dunyaE.style.transform = `translate(${((dv.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - dv.y) / 2 * innerHeight).toFixed(1)}px)`;
  }
  function adim(dt) {
    d.t += dt; d.saat = (d.saat + dt * d.akis) % 24;     // akis: saniyede Ay saati
    const vg = vr.oturum ? vr.girdi() : null; if (vg) vrTuslar(vg);
    const e = (a, b) => (tus.has(a) || tus.has(b) ? 1 : 0), ileri = sik(e('KeyW', 'ArrowUp') - e('KeyS', 'ArrowDown') - (Math.abs(kol.y) > .15 ? kol.y : 0) + (vg ? vg.ileri : 0), -1, 1), yan = sik(e('KeyD', 'ArrowRight') - e('KeyA', 'ArrowLeft') + (Math.abs(kol.x) > .15 ? kol.x : 0) + (vg ? vg.yan : 0), -1, 1), kos = tus.has('ShiftLeft') || tus.has('ShiftRight') || hizliD || !!vg?.kos, bos = tus.has('Space') || !!vg?.fren;
    const sf = d.mod === 'surus'; const n = Math.max(1, Math.ceil(dt / .02)); for (let i = 0; i < n; i++) arac.guncelle(dt / n, sf ? ileri : 0, sf ? yan : 0, kos, !sf || bos, kayalar);
    if (d.mod === 'yaya') {
      // VR'da odada atılan adımlar da yürür: yaya kafanın altındadır, çubuk bakılan yöne yürütür
      if (vr.oturum && vrMod === 'yaya') { const q = vr.kafaBul(); yaya.p.x = q.x; yaya.p.z = q.z; bak.yaw = vr.yaw; }
      if (bos) zipla(); yuru(dt, ileri, yan, kos);
    }
    izler.guncelle(arac, gok.gunduz);
    if (!arac.havada && Math.abs(arac.hiz) > .8) { const f = arac.ileri(tmp), h = Math.abs(arac.hiz), c = Math.cos(arac.yon), s = Math.sin(arac.yon); for (const t of arac.tek) for (let q = dt * Math.min(h, 11) * 3.2; q > 0; q--) if (Math.random() < q) toz.cikar(arac.p.x + t.x * c + t.z * s, arac.p.z - t.x * s + t.z * c, f.x * arac.hiz, f.z * arac.hiz, Math.min(1, h / 9)); }
    if (!d.farEl) { const g = gok.gunduz < .22; if (g !== arac.far) { arac.farAyar(g); $('bFar').setAttribute('aria-pressed', g); } }
    if (arac.sinir && d.t - kenarU > 8) { kenarU = d.t; ipucu('Ayrıntılı ölçülmüş alanın sınırındasınız'); }
    if (d.mod !== 'giris') { const p = ben(); for (const q of NOKTALAR) if (!d.bulunan.has(q.id) && Math.hypot(q.x - p.x, q.z - p.z) < q.r) bul(q); if (d.hedef && Math.hypot(d.hedef.x - p.x, d.hedef.z - p.z) < 20) { d.hedef = null; ipucu('Hedefe ulaştınız'); } }
    arac.bas.rotation.y = d.mod === 'surus' ? sik(Math.atan2(Math.sin(bak.yaw), Math.cos(bak.yaw)), -1.6, 1.6) : Math.sin(d.t * .3) * .8; 
    ses.guncelle(d.t, arac.hiz, sf ? ileri : 0, !arac.havada, !sf); if (arac.surucu) arac.surucu.visible = sf || d.mod === 'giris';
  }
  function ciz(dt) {
    kamera(dt); kam.updateMatrixWorld(); const p = vr.oturum ? vr.kafaBul() : kam.position; kayalar.guncelle(p.x, p.z); gok.guncelle(d.saat, d.mod === 'yaya' ? yaya.p : arac.p); toz.guncelle(dt, d.t, gok, vr.oturum ? vr.gozBoyu() : cizer.domElement.height); arazi.guncelle(kam, yuks(p.x, p.z), p, vr.oturum ? 1.3 : 1); dunyaYaz(); son.ciz(dt);
    if (d.mod !== 'giris' && kare++ % 4 === 0) {
      const q = ben(), [la, lo] = enlemBoylam(q.x, q.z); $('hiz').textContent = Math.round((d.mod === 'yaya' ? yaya.v.length() : Math.abs(arac.hiz)) * 3.6); $('saat').textContent = gunesM(); $('modul').textContent = uzMetin(Math.hypot(q.x - NOKTALAR[0].x, q.z - NOKTALAR[0].z)); $('yukselti').textContent = Math.round(q.y + dunya.taban).toLocaleString('tr-TR').replace('-', '−') + ' m'; $('egim').textContent = Math.round(d.mod === 'yaya' ? Math.atan(Math.hypot(yuks(q.x + .5, q.z) - yuks(q.x - .5, q.z), yuks(q.x, q.z + .5) - yuks(q.x, q.z - .5))) / RAD : arac.egim) + '°'; $('konum').textContent = `${Math.abs(la).toFixed(4).replace('.', ',')}°${la < 0 ? 'G' : 'K'} ${lo.toFixed(4).replace('.', ',')}°D`; pusula(); mini(); if (vr.oturum) { if (kare % 8 === 1) vrTablo(); vrYazi(); }   // VR panosu yarı sıklıkta: her çizim bir doku yüklemesi
    }
  }
  let once = performance.now(), dur = false, bekle = false, cikti = false;
  const dongu = z => {
    const ham = (z - once) / 1000; once = z; if (dur) return; const dt = sik(ham, .001, .1); if (!panelAcik() && vr.gorunur) adim(dt); ciz(dt);
    // 90 karede ya da (çok yavaşsa) 3 saniyede bir karar: yavaşsa düşür, akıcıysa bir kez yükselt. VR'a geçerken ve VR'dayken kalite sabit.
    if (otomatik && !bekle && vrOnce === null) { topl += Math.min(ham, 1); if (++say === 90 || topl > 3 && say > 5) { const o = topl / say; topl = say = 0;
      const k = o > 1 / 40 ? (kalite === 2 ? 1 : .7) : o < 1 / 52 && kalite === 1 && !dokunmatik && !cikti ? 2 : kalite;
      if (k !== kalite) { cikti = true; bekle = true; kaliteKoy(k).finally(() => { bekle = false; }); } } }
  };
  addEventListener('resize', () => { if (!$('harita').hidden) buyuk(); });
  // Gizli duran her şeyi (toz, yıldız) bir kez çiz: gölgelendiriciler yüklemede derlensin, sürerken takılmasın
  gok.guncelle(d.saat, arac.p); toz.guncelle(.016, 0, gok, 720); arazi.guncelle(kam, 0);
  $('yukle').textContent = 'Görüntü hazırlanıyor'; await son.hazirla(duzey, arazi); const gizli = []; sahne.traverse(o => { if (!o.visible) { gizli.push(o); o.visible = true; } }); son.ciz(.016); gizli.forEach(o => o.visible = false);
  // Tek kare ölçümü (readPixels ekran kartını bekletir): çok yavaş makine baştan hafif düzeyde açılsın
  const bitir = () => { const g = cizer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); };
  ciz(.016); bitir(); const t0 = performance.now(); ciz(.016); bitir(); if (performance.now() - t0 > 120 && duzey > 0) { cikti = true; await kaliteKoy(.7); ciz(.016); }
  basHazir(); once = performance.now(); cizer.setAnimationLoop(dongu);   // VR'da kareleri gözlük verir, window.requestAnimationFrame değil
  function basla() { kapat(); $('giris').hidden = true; $('arayuz').hidden = false; d.mod = 'surus'; izYaw = arac.yon; ses.baslat(); tuval.focus({ preventScroll: true }); ipucu(dokunmatik ? 'Soldaki kolla sürün, ekranı sürükleyerek bakın' : 'W A S D ile sürün, Shift ile hızlanın, fareyle bakın', 8); duyur('basladi'); }
  $('basla').onclick = basla;
  vrKur();
  // Oyun aşaması ve denemeler için dış kapı
  window.ay = { d, arac, yaya, yuks, kam, bak, cizer, vr, arazi, gok, kayalar, toz, son, aracSec, olaylar, get NOKTALAR() { return NOKTALAR; }, dunya, bolgeGit, yerler, isinlan, inBin, adim, ciz, durdur: v => dur = v };
}
kur().catch(e => { console.error(e); hata('Yüklenemedi: ' + e.message); });
