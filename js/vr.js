// VR (WebXR, Meta Quest): oturum, kumandalar, gövde, gösterge panoları, hız gölgesi.
// Gözlük, kafanın gövdeye göre yerini ve yönünü her karede kam'a kendisi yazar; oyun yalnızca gövdeyi (kam'ın atası) taşır.
// Ufuk düz kalsın diye gövde yalnızca dikey eksende döner. VR dışında gövde yerinde durur, kam'ın yeri dünyadaki yeridir.
import * as T from '../lib/three.module.min.js';

export const sar = a => Math.atan2(Math.sin(a), Math.cos(a));

// Tuvale çizilen düz pano; en ve boy metre. Derinlik sınamasız: arazi panoyu kesmesin.
function pano(gen, yuk, en, boy) {
  const tuval = document.createElement('canvas'); tuval.width = gen; tuval.height = yuk;
  const doku = new T.CanvasTexture(tuval); doku.colorSpace = T.SRGBColorSpace; doku.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(en, boy), new T.MeshBasicMaterial({ map: doku, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
  m.renderOrder = 20; m.frustumCulled = false; return { m, x: tuval.getContext('2d'), doku, gen, yuk };
}

export class VR {
  // Gözlük VR oturumu açabiliyor mu (Quest Tarayıcısı evet; masaüstünde çoğunlukla hayır)
  static async destek() { try { return !!(await navigator.xr?.isSessionSupported('immersive-vr')); } catch { return false; } }

  constructor(cizer, sahne, kam) {
    Object.assign(this, { cizer, kam, oturum: null, gorunur: true, don: 0, boy: 0, orta: new T.Vector2(), yaw: 0, guc: 0, peceAcik: true, onceki: {} });
    this.govde = new T.Group(); this.govde.add(kam); sahne.add(this.govde);
    // Göstergeler gövdeye bağlı (araçla birlikte döner), kafanın yönünü gecikmeyle izler.
    // Tablo aşağıda, otomobil göstergesi gibi; yazı panosu ufkun biraz üstünde, yolu kapatmasın.
    this.on = new T.Group(); this.on.visible = false; this.govde.add(this.on);
    this.tablo = pano(1024, 512, .64, .32); this.tablo.m.position.set(0, -.55, -.7); this.tablo.m.rotation.x = -.67;
    this.yazi = pano(1024, 400, .96, .375); this.yazi.m.position.set(0, .18, -1.5); this.yazi.m.rotation.x = .12; this.yazi.m.visible = false;
    this.on.add(this.tablo.m, this.yazi.m);
    // Hız gölgesi: hızlanınca ve araç dönerken görüş kenarlardan kararır (mide bulantısını azaltır). Yakın düzlemin (en çok .3 m) ötesinde durur.
    this.pece = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: { uGuc: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 u;uniform float uGuc;void main(){float a=mix(.34,.13,uGuc);gl_FragColor=vec4(0.,0.,0.,smoothstep(a,a+.1,length(u))*min(uGuc*3.,1.));}' }));
    this.pece.position.z = -.35; this.pece.scale.setScalar(1.75); this.pece.renderOrder = 30; this.pece.frustumCulled = false; this.pece.visible = false; kam.add(this.pece);
    this.kafa = new T.Vector3(); this.q = new T.Quaternion(); this.e = new T.Euler(0, 0, 0, 'YXZ');
  }

  // Kullanıcının dokunuşu sürerken çağrılmalı: requestSession bunu ister.
  // 'layers' istenmez: three.js r160 o zaman klasik XRWebGLLayer'a çizer (IWER öykünücüsünde baştan sona denenen yol; sabit foveation onda da çalışır).
  iste() { return navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); }
  async basla(oturum, bitince) {
    const c = this.cizer; c.xr.enabled = true; c.xr.setReferenceSpaceType('local-floor');
    Object.assign(this, { gorunur: true, don: 0, boy: 0, guc: 0, onceki: {}, yeni: true });
    await c.xr.setSession(oturum);
    // three.js kendi 'end' dinleyicisinde çizim boyunu geri yükler; bu dinleyici ondan sonra eklendiği için ondan sonra çalışır
    oturum.addEventListener('end', () => {
      Object.assign(this, { oturum: null, gorunur: true }); this.on.visible = this.pece.visible = false;
      this.govde.position.set(0, 0, 0); this.govde.rotation.set(0, 0, 0); this.govde.updateMatrixWorld(true); bitince();
    });
    this.oturum = oturum; this.on.visible = true;
    // kam'da masaüstü kameranın dünyadaki yeri kaldı; gözlüğün ilk duruşu gelene dek kafa gövdenin kökünde sayılsın
    this.kam.position.set(0, 0, 0); this.kam.quaternion.identity();
    oturum.addEventListener('visibilitychange', () => this.gorunur = oturum.visibilityState === 'visible');   // menü açıkken oyun durur
    c.xr.getReferenceSpace()?.addEventListener('reset', () => { this.boy = 0; this.yeni = true; });          // görüş yeniden ortalandı: yeniden ölç
  }
  cik() { this.oturum?.end(); }

  // Kafanın dünyadaki yeri ve bakış yönü (bir önceki karenin duruşu, gövdenin şimdiki yeriyle)
  kafaBul() { this.kam.getWorldPosition(this.kafa); this.kam.getWorldQuaternion(this.q); this.yaw = this.e.setFromQuaternion(this.q, 'YXZ').y; return this.kafa; }
  // Göz arabelleğinin yüksekliği (piksel); toz noktalarının boyu buna göre
  gozBoyu() { return this.cizer.xr.getCamera().cameras[0]?.viewport.w || 1760; }

  // Araca binince bakış araca dönsün: sürüşteki dönüş, kafanın gövdedeki yönünü sıfırlar
  hizala() { if (this.oturum) this.don = -this.e.setFromQuaternion(this.kam.quaternion, 'YXZ').y; }

  // Oturarak da ayakta da aynı yerden bakılsın: kafanın ilk ölçülen yeri sürüşte düşülür
  olc() { const h = this.kam.position; if (!this.boy && h.y > .3) { this.boy = h.y; this.orta.set(h.x, h.z); } return this.boy; }

  // Kumandalar (xr-standard düzeni): düğme 0 tetik, 1 kavrama, 3 çubuk basma, 4 A/X, 5 B/Y; eksen 2-3 çubuk
  girdi() {
    const g = { ileri: 0, yan: 0, kos: false, fren: false, don: 0, bas: new Set() }; if (!this.oturum) return g;
    const yeni = (ad, v) => { if (v && !this.onceki[ad]) g.bas.add(ad); this.onceki[ad] = v; }, olu = v => Math.abs(v) > .15 ? v : 0;
    for (const k of this.oturum.inputSources) {
      const p = k.gamepad; if (!p || (k.handedness !== 'left' && k.handedness !== 'right')) continue;
      const b = i => p.buttons[i] || { pressed: false, value: 0 }, x = olu(p.axes[2] || 0), y = olu(p.axes[3] || 0);
      if (b(1).pressed) g.kos = true;
      if (k.handedness === 'left') { g.ileri -= y + b(0).value; g.yan += x; yeni('X', b(4).pressed); yeni('Y', b(5).pressed); yeni('solCubuk', b(3).pressed); }
      else {
        g.ileri += b(0).value; g.fren = b(4).pressed; yeni('B', b(5).pressed); yeni('sagCubuk', b(3).pressed);
        // sağ çubuk: yana itince bir kez döner, bırakılınca yeniden kurulur. Sağa itmek sağa döndürür (açı azalır).
        if (Math.abs(x) > .6) { if (!this.onceki.don) g.don = -Math.sign(x); this.onceki.don = true; } else if (Math.abs(x) < .3) this.onceki.don = false;
      }
    }
    g.ileri = Math.max(-1, Math.min(1, g.ileri)); g.yan = Math.max(-1, Math.min(1, g.yan)); return g;
  }
  titret(guc = .6, ms = 120) { for (const k of this.oturum?.inputSources || []) k.gamepad?.hapticActuators?.[0]?.pulse?.(guc, ms); }

  // Göstergeleri kafanın önünde tutar: yer hemen, yön gecikmeyle (40°'yi geçince döner)
  izle(dt) {
    const h = this.kam.position, o = this.on, y = this.e.setFromQuaternion(this.kam.quaternion, 'YXZ').y;
    if (this.yeni && this.boy) { this.yeni = false; o.rotation.y = y; o.position.copy(h); }
    const f = sar(y - o.rotation.y); if (Math.abs(f) > .7) this.donuyor = true;
    if (this.donuyor) { o.rotation.y += f * (1 - Math.exp(-dt * 5)); if (Math.abs(f) < .05) this.donuyor = false; }
    o.position.set(h.x, o.position.y + (h.y - o.position.y) * (1 - Math.exp(-dt * 3)), h.z);
  }
  // h: 0..1 istenen karartma
  peceAyar(dt, h) { this.guc += ((this.peceAcik ? h : 0) - this.guc) * (1 - Math.exp(-dt * 4)); this.pece.material.uniforms.uGuc.value = this.guc; this.pece.visible = this.guc > .01; }
}
