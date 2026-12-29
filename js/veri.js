// Arazi verisi: 16 bit PNG yükseklik haritalarını okur ve her noktanın yüksekliğini verir.
// Koordinatlar metre: +x doğu, +z güney, y yukarı. Orijin, bölgenin merkezi (dunya.la, dunya.lo).
export const dunya = { taban: 0, ox: 0, oz: 0, la: 0, lo: 0, yakin: null, uzak: null };   // yüklü bölge
export const YARICAP = 1737400;
export const YAKIN = 10240, UZAK = 74000;
// Yakın haritadan uzağa geçiş (merkezden m) ve sürülebilir alanın sınırı
export const GEC0 = 5062, GEC1 = 5112, SINIR = 5055;

export async function indir(url, ilerle) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' yüklenemedi (' + r.status + ')');
  if (!r.body) { const b = await r.arrayBuffer(); ilerle(b.byteLength); return new Uint8Array(b); }
  const oku = r.body.getReader(), parca = []; let n = 0;
  for (;;) { const { done, value } = await oku.read(); if (done) break; parca.push(value); n += value.length; ilerle(value.length); }
  const t = new Uint8Array(n); let o = 0;
  for (const p of parca) { t.set(p, o); o += p.length; }
  return t;
}

// Canvas 16 biti 8 bite indirdiği için PNG'yi kendimiz açıyoruz.
export async function png16(b, min, adim, taban) {
  const dv = new DataView(b.buffer, b.byteOffset, b.length), idat = []; let w = 0, h = 0, o = 8;
  while (o < b.length) {
    const n = dv.getUint32(o), tip = String.fromCharCode(...b.subarray(o + 4, o + 8));
    if (tip === 'IHDR') { w = dv.getUint32(o + 8); h = dv.getUint32(o + 12); }
    if (tip === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + n));
    o += n + 12;
  }
  const ham = new Uint8Array(await new Response(new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const s = w * 2, out = new Float32Array(w * h); let once = new Uint8Array(s), sat = new Uint8Array(s);
  for (let y = 0; y < h; y++) {
    const p = y * (s + 1), f = ham[p];
    for (let i = 0; i < s; i++) {
      const a = i > 1 ? sat[i - 2] : 0, u = once[i], c = i > 1 ? once[i - 2] : 0; let k = 0;
      if (f === 1) k = a; else if (f === 2) k = u; else if (f === 3) k = (a + u) >> 1;
      else if (f === 4) { const q = a + u - c, da = Math.abs(q - a), du = Math.abs(q - u), dc = Math.abs(q - c); k = da <= du && da <= dc ? a : du <= dc ? u : c; }
      sat[i] = ham[p + 1 + i] + k;
    }
    for (let x = 0; x < w; x++) out[y * w + x] = min + adim * (sat[x * 2] * 256 + sat[x * 2 + 1]) - taban;
    [once, sat] = [sat, once];
  }
  return { d: out, n: w };
}

const sik = (v, a, b) => v < a ? a : v > b ? b : v;
export const yumusak = (a, b, v) => { v = sik((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

// Karesel B-spline: ekran kartındaki GLSL sürümüyle birebir aynı, tekerlekler zemine tam oturur.
function ornek(m, gx, gz) {
  const cx = Math.floor(gx + .5), cz = Math.floor(gz + .5), fx = gx - cx, fz = gz - cz, n = m.n;
  const wx = [.5 * (.5 - fx) ** 2, .75 - fx * fx, .5 * (.5 + fx) ** 2], wz = [.5 * (.5 - fz) ** 2, .75 - fz * fz, .5 * (.5 + fz) ** 2];
  let t = 0;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) t += wx[i] * wz[j] * m.d[sik(cz + j - 1, 0, n - 1) * n + sik(cx + i - 1, 0, n - 1)];
  return t;
}
export function yuks(x, z) {
    const { yakin, uzak, ox, oz } = dunya;
    const w = 1 - yumusak(GEC0, GEC1, Math.max(Math.abs(x), Math.abs(z)));
    let h = 0;
    if (w > 0) h += w * ornek(yakin, (x + YAKIN / 2) / YAKIN * (yakin.n - 1), (z + YAKIN / 2) / YAKIN * (yakin.n - 1));
    if (w < 1) h += (1 - w) * ornek(uzak, (x - ox + UZAK / 2) / UZAK * (uzak.n - 1), (z - oz + UZAK / 2) / UZAK * (uzak.n - 1));
    return h;
}
export const enlemBoylam = (x, z) => {
  const k = YARICAP * Math.PI / 180;
  return [dunya.la - z / k, dunya.lo + x / (k * Math.cos(dunya.la * Math.PI / 180))];
};
// Tekrarlanabilir rastgele sayı
export const zar = (a, b, c = 0) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
