// Ay'da hava yok, dışarıdan ses gelmez. Duyulanlar giysinin içinden: havalandırma, koltuktan geçen motor titreşimi ve telsiz. Hepsi dosyasız üretilir.
export class Ses {
  baslat() {
    if (this.c) return; try { this.c = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const c = this.c, b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let k = 0; for (let i = 0; i < d.length; i++) { k = k * .97 + (Math.random() * 2 - 1) * .12; d[i] = k; }
    this.ana = c.createGain(); this.ana.gain.value = this.kapali ? 0 : .5; this.ana.connect(c.destination);
    const kat = (f, tip, Q) => { const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; q.type = tip; q.frequency.value = f; q.Q.value = Q; g.gain.value = 0; s.connect(q).connect(g).connect(this.ana); s.start(); return { q, g }; };
    this.fan = kat(620, 'bandpass', .6); this.nefes = kat(900, 'bandpass', 1.4); this.tek = kat(70, 'lowpass', .7);
    this.mg = c.createGain(); this.mg.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; this.mg.connect(lp).connect(this.ana); this.mot = [1, 2.01].map(() => { const o = c.createOscillator(); o.type = 'triangle'; o.connect(this.mg); o.start(); return o; });
  }
  ayar(ac) { this.kapali = !ac; if (this.c) this.ana.gain.setTargetAtTime(ac ? .5 : 0, this.c.currentTime, .1); }
  guncelle(t, hiz, gaz, yerde, yaya) {
    if (!this.c) return; const n = this.c.currentTime, v = Math.abs(hiz);
    this.fan.g.gain.setTargetAtTime(.10, n, .5); const f = (t * (yaya ? .36 : .24)) % 1, ne = f < .38 ? Math.sin(f / .38 * Math.PI) : f > .48 && f < .95 ? .7 * Math.sin((f - .48) / .47 * Math.PI) : 0; this.nefes.g.gain.setTargetAtTime(ne * (yaya ? .16 : .08), n, .06); this.nefes.q.frequency.setTargetAtTime(f < .43 ? 1150 : 760, n, .05);
    this.tek.g.gain.setTargetAtTime(yerde && !yaya ? Math.min(v / 8, 1) * .9 : 0, n, .08); this.tek.q.frequency.setTargetAtTime(50 + v * 6, n, .1);
    this.mg.gain.setTargetAtTime(!yaya && (v > .1 || gaz) ? .05 + .05 * Math.abs(gaz) : 0, n, .1); this.mot.forEach((o, i) => o.frequency.setTargetAtTime((48 + v * 13) * (i ? 2.01 : 1), n, .08));
  }
  // Apollo telsizinin bip sesleri: konuşma başında 2525 Hz, sonunda 2475 Hz, çeyrek saniye
  bul() { if (!this.c) return; [2525, 2475].forEach((f, i) => { const o = this.c.createOscillator(), g = this.c.createGain(), t = this.c.currentTime + i * .55; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .008); g.gain.setValueAtTime(.045, t + .24); g.gain.linearRampToValueAtTime(0, t + .25); o.connect(g).connect(this.ana); o.start(t); o.stop(t + .3); }); }
}
