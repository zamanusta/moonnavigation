// Gökyüzü ve ışık. Ay'da hava yok: gök gündüz de siyah, gölgeler keskin, ufukta pus yok.
// Dünya gökte neredeyse kıpırdamaz; evresi güneşin yönünden kendiliğinden çıkar. Güneş batınca yüzeyi Dünya ışığı aydınlatır.
import * as T from '../lib/three.module.min.js';
import { ortak } from './arazi.js';
import { yumusak, zar, dunya } from './veri.js';
const RAD = Math.PI / 180;
export const AYGUNU = 29.530589 * 24;     // bir Ay günü, Dünya saati
// saat: Ay'ın yerel güneş saati, 0-24. 6 doğuş, 12 en yüksek, 18 batış. Eksen eğikliği 1,5 derece, sayılmaz.
export function gunesYonu(saat, v = new T.Vector3()) {
  const E = dunya.la * RAD, H = (saat - 12) / 12 * Math.PI; return v.set(-Math.sin(H), Math.cos(E) * Math.cos(H), Math.sin(E) * Math.cos(H));
}
// Dünya, Ay'ın 0 boylamının tepesindedir. Ay'ın yörüngesi eğik olduğundan Güneş çoğu ay Dünya'nın önünden değil yanından geçer;
// Aralık 1972'deki yeni ayda aralık yaklaşık 3 dereceydi (düğüm boylamından hesap). O kadar kuzeyde, sabit tutulur.
const DENLEM = 3 * RAD;
export function dunyaYonu(v = new T.Vector3()) { const a = dunya.la * RAD, o = dunya.lo * RAD; const b = DENLEM, c = Math.cos(b), s = Math.sin(b); return v.set(-c * Math.sin(o), Math.cos(a) * c * Math.cos(o) + Math.sin(a) * s, Math.sin(a) * c * Math.cos(o) - Math.cos(a) * s); }
const R = (r, g, b) => new T.Color().setRGB(r, g, b);
const DYARI = .0166;                       // Dünya'nın görünen yarıçapı, radyan (0,95 derece)

Object.assign(ortak, { uGunIsik: { value: new T.Color() }, uGokIsik: { value: new T.Color() }, uGH: { value: null }, uGM: { value: new T.Matrix4() }, uGHVar: { value: 0 }, uGurultu: { value: null } });
// Ortam yansıması olan malzemeler yaygın ışığı ondan alır; yarım küre ışığı iki kez sayılmasın.
T.ShaderChunk.lights_fragment_begin = T.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_HEMI_LIGHTS > 0 )', '#if ( NUM_HEMI_LIGHTS > 0 ) && !( defined( STANDARD ) && defined( USE_ENVMAP ) )');
// Gölge kutusunun kenarı birden kesilmesin
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace('return shadow;', 'vec2 gk=abs(shadowCoord.xy-.5)*2.;return mix(shadow,1.,smoothstep(.86,1.,max(gk.x,gk.y)));');

// Döşenebilir gürültü (r, g: iki ayrı bulut, b: çizgili, a: ince)
export function gurultuDoku() {
  if (ortak.uGurultu.value) return ortak.uGurultu.value; const n = 256, a = new Uint8Array(n * n * 4);
  const kat = (f, k) => { const z = new Float32Array(f * f); for (let i = 0; i < f * f; i++) z[i] = zar(i % f, i / f | 0, k); return (x, y) => { x *= f / n; y *= f / n; const X = x | 0, Y = y | 0; let u = x - X, v = y - Y; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const A = (X + 1) % f, B = (Y + 1) % f; return (z[Y * f + X] * (1 - u) + z[Y * f + A] * u) * (1 - v) + (z[B * f + X] * (1 - u) + z[B * f + A] * u) * v; }; };
  const K = [0, 1, 2].map(k => [4, 8, 16, 32, 64].map(f => kat(f, 70 + k * 9 + f))), G = [.42, .27, .16, .1, .05], in_ = kat(128, 5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const s = [0, 0, 0]; for (let i = 0; i < 5; i++) { s[0] += K[0][i](x, y) * G[i]; s[1] += K[1][i](x, y) * G[i]; s[2] += (1 - Math.abs(K[2][i](x, y) * 2 - 1)) * G[i]; } a.set([s[0] * 255, s[1] * 255, s[2] * 255, in_(x, y) * 255], (y * n + x) * 4); }
  const t = new T.DataTexture(a, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return ortak.uGurultu.value = t;
}

export class Gok {
  constructor(sahne, cizer) {
    this.sahne = sahne; this.cizer = cizer; gurultuDoku();
    const eks = new T.Vector3(1, 0, .4).normalize(), kusak = new T.Vector3(0, 1, 0).applyAxisAngle(eks, .9);
    const yer = new T.TextureLoader().load('gorsel/dunya.jpg'); yer.colorSpace = T.SRGBColorSpace; yer.wrapS = T.RepeatWrapping; yer.anisotropy = 4;
    this.gunesY = new T.Vector3(); this.dunyaY = new T.Vector3();
    this.u = { uGunesY: { value: this.gunesY }, uDunyaY: { value: this.dunyaY }, uYerD: { value: yer }, uDonus: { value: 0 }, uGurultu: ortak.uGurultu, uGece: { value: 0 }, uDisk: { value: 1 }, uParlak: { value: 1 }, uYM: { value: new T.Matrix3() }, uKusak: { value: kusak }, uKuzey: { value: new T.Vector3() } };
    this.kubbe = new T.Mesh(new T.SphereGeometry(1000, 48, 32), new T.ShaderMaterial({
      uniforms: this.u, side: T.BackSide, depthWrite: false, depthTest: false,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 uGunesY,uDunyaY,uKusak,uKuzey;uniform float uGece,uDonus,uDisk,uParlak;uniform sampler2D uGurultu,uYerD;uniform mat3 uYM;
       void main(){vec3 v=normalize(d),k=vec3(0.);float c=dot(v,uGunesY);
        if(uGece>.01){vec3 w=v*uYM;float e=dot(w,uKusak);vec3 x=normalize(cross(uKusak,vec3(.3,.1,1.))),z=cross(uKusak,x);float b=atan(dot(w,z),dot(w,x))/6.28318;
         float n=textureLod(uGurultu,vec2(b*3.,e*.9),0.).r,m=textureLod(uGurultu,vec2(b*7.,e*2.3+.4),0.).g,s=exp(-e*e*22.)*(.35+1.3*n)*(1.-.75*exp(-e*e*260.)*smoothstep(.35,.65,m));
         k+=vec3(.0135,.0125,.0140)*s*uGece;}
        // Dünya: gerçek boyunda, kuzeyi Ay'ın kuzeyine yakın
        float dc=dot(v,uDunyaY);if(dc>.995){vec3 sag=normalize(cross(uDunyaY,uKuzey)),ust=cross(sag,uDunyaY);vec2 p=vec2(dot(v,sag),dot(v,ust))/${DYARI};float q=length(p),pz=max(fwidth(q),1e-4);
         vec3 g=vec3(dot(uGunesY,sag),dot(uGunesY,ust),-dot(uGunesY,uDunyaY));
         if(q<1.+pz){vec2 o=p/max(1.,q*1.0001);vec3 n=vec3(o,sqrt(max(0.,1.-dot(o,o))));float eg=.35;vec3 m=vec3(n.x*cos(eg)-n.y*sin(eg),n.x*sin(eg)+n.y*cos(eg),n.z);
          vec2 t=vec2(atan(m.x,m.z)/6.28318+uDonus,asin(clamp(m.y,-1.,1.))/3.14159+.5);vec3 y=textureLod(uYerD,t,1.).rgb;
          float bu=textureLod(uGurultu,t*vec2(3.,2.)+vec2(uDonus*.1,0.),0.).r*.6+textureLod(uGurultu,t*vec2(9.,5.)+.3,0.).b*.5;bu=smoothstep(.52,.80,bu+.10*cos(m.y*9.));
          float l=dot(n,g),i=smoothstep(-.06,.25,l)*(.25+.75*max(l,0.));y=mix(y*1.15+vec3(.004,.010,.022),vec3(.80),bu*.85);y=mix(y,vec3(.25,.45,.85),.55*pow(1.-n.z,2.5));
          k=mix(k,y*i*uParlak,smoothstep(1.+pz,1.-pz,q));}
         else{float l=dot(normalize(vec3(p,.0)),g);k+=vec3(.05,.11,.25)*exp(-(q-1.)*22.)*smoothstep(-.2,.5,l)*uParlak*.4;}}
        // Güneş: hava olmadığından disk keskin; çevresindeki ince parıltı göz ve mercek içindir
        float ac=acos(clamp(c,-1.,1.));k+=uDisk*vec3(1.,.985,.96)*(60.*(1.-smoothstep(.0044,.0050,ac))+.35*exp(-ac*60.)+.035*exp(-ac*13.));
        gl_FragColor=vec4(max(k,0.),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
       }` }));
    this.kubbe.renderOrder = -10; this.kubbe.frustumCulled = false; sahne.add(this.kubbe);
    const n = 5200, p = new Float32Array(n * 3), b = new Float32Array(n), v = new T.Vector3();
    for (let i = 0; i < n; i++) { do v.set(zar(i, 1) * 2 - 1, zar(i, 2 + i * 7) * 2 - 1, zar(i, 3) * 2 - 1); while (0); if (i > n * .55) v.y *= .22; v.applyAxisAngle(eks, .9).normalize().multiplyScalar(900); v.toArray(p, i * 3); b[i] = .5 + 2.6 * zar(i, 4) ** 9; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('b', new T.BufferAttribute(b, 1));
    this.yildiz = new T.Points(g, new T.ShaderMaterial({ uniforms: { uGece: this.u.uGece, uDunyaY: this.u.uDunyaY }, transparent: false, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
      vertexShader: `attribute float b;varying float a;varying vec3 r;uniform vec3 uDunyaY;void main(){vec3 w=mat3(modelMatrix)*position;a=b*step(dot(normalize(w),uDunyaY),${Math.cos(DYARI * 1.05).toFixed(6)});float t=fract(b*37.);r=mix(vec3(1.,.82,.66),vec3(.78,.87,1.),t);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*w,1.);gl_PointSize=1.2+b*.8;}`,
      fragmentShader: 'varying float a;varying vec3 r;uniform float uGece;void main(){float q=length(gl_PointCoord-.5);gl_FragColor=vec4(r,a*uGece*.55*(1.-smoothstep(.15,.5,q)));}' }));
    this.yildiz.renderOrder = -9; this.yildiz.frustumCulled = false; sahne.add(this.yildiz);
    // Güneş gölgesi: kutu ışık ekseninde tam örnek adımlarıyla kayar, güneş yönü küçük adımlarla değişir. Sürerken titremez.
    this.kucuk = matchMedia('(pointer:coarse)').matches; const G = this.golge = { boy: this.kucuk ? 30 : 42, n: this.kucuk ? 2048 : 4096, yon: new T.Vector3(), sag: new T.Vector3(), ust: new T.Vector3() };
    this.gunes = new T.DirectionalLight(0xffffff, 3); const s = this.gunes.shadow; s.mapSize.set(G.n, G.n); s.bias = -.0003; s.normalBias = this.kucuk ? .025 : .018; s.radius = .7;
    Object.assign(s.camera, { left: -G.boy, right: G.boy, top: G.boy, bottom: -G.boy, near: 1, far: 400 }); this.gunes.castShadow = true;
    this.yari = new T.HemisphereLight(0xffffff, 0x333333, 1); sahne.add(this.gunes, this.gunes.target, this.yari); this.gunduz = 1;
    // ortam yansıması: siyah gök, aydınlık yer
    this.kure = new T.WebGLRenderTarget(256, 128, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); this.kure.texture.mapping = T.EquirectangularReflectionMapping;
    this.kk = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.yer = { value: R(0, 0, 0) }; this.dol = { value: R(0, 0, 0) };
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { uYer: this.yer, uDol: this.dol, uGunes: ortak.uGunes }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', depthTest: false, depthWrite: false,
      fragmentShader: `uniform vec3 uYer,uDol,uGunes;void main(){vec2 u=gl_FragCoord.xy/vec2(256.,128.);float f=(u.x-.5)*6.28318,e=(u.y-.5)*3.14159;vec3 v=vec3(cos(e)*cos(f),sin(e),cos(e)*sin(f));
       float dag=.10+.05*sin(f*2.+1.)+.03*sin(f*5.);gl_FragColor=vec4(mix(uYer*(.85+.35*max(dot(v.xz,-uGunes.xz),0.)),uDol,smoothstep(dag-.04,dag+.04,v.y)),1.);}` }));
    m.frustumCulled = false; this.oS = new T.Scene(); this.oS.add(m); this.sonO = new T.Vector3();
  }
  ortamKur() {
    const c = this.cizer, g = ortak.uGunes.value; if (this.sonO.lengthSq() && this.sonO.angleTo(g) < .02) return; const eski = c.getRenderTarget(), xr = c.xr.enabled; c.xr.enabled = false;   // VR'da render() kamerayı gözlüğünkiyle değiştirmesin
    this.sonO.copy(g); this.pm ??= new T.PMREMGenerator(c); c.setRenderTarget(this.kure); c.render(this.oS, this.kk); c.setRenderTarget(eski);
    this.ortam = this.pm.fromEquirectangular(this.kure.texture, this.ortam || null); this.sahne.environment = this.ortam.texture; c.xr.enabled = xr;
  }
  guncelle(saat, odak) {
    const gs = gunesYonu(saat, this.gunesY), dy = dunyaYonu(this.dunyaY), y = gs.y, gun = yumusak(-.004, .006, y), gece = 1 - gun, evre = (1 - gs.dot(dy)) / 2;   // evre: Dünya'nın aydınlık payı
    this.gunduz = gun; this.evre = evre;
    // Ana ışık: gündüz güneş, gece Dünya. Göz karanlığa alıştığından gece ışığı gerçeğinden çok parlak çizilir.
    const g = ortak.uGunes.value.copy(gun > 0 ? gs : dy), poz = 1 + .55 * Math.exp(-((Math.max(y, 0) / .22) ** 2)), dIsik = .5 + 1.1 * evre;
    const I = ortak.uGunIsik.value; if (gun > 0) I.setRGB(1, .975, .94).multiplyScalar(4.6 * (.82 + .18 * Math.exp(-y * 2)) * poz * gun); else I.setRGB(.74, .87, 1.08).multiplyScalar(dIsik);
    this.gunes.color.copy(I); this.gunes.intensity = 1; this.isikVar = Math.max(I.r, I.b) > .004;
    // Yansıyan ışık: hava olmadığından gölgeyi yalnızca çevredeki aydınlık yüzey (ve gündüz de Dünya) doldurur
    const S = ortak.uGokIsik.value, yy = Math.max(g.y, 0), pay = gun > 0 ? .040 + .022 * yy : .10; S.copy(I).multiplyScalar(pay); S.r += .006 * dIsik + .030 * gece; S.g += .007 * dIsik + .034 * gece; S.b += .009 * dIsik + .046 * gece;
    const m = Math.max(S.r, S.g, S.b); this.yari.intensity = m; this.yari.color.copy(S).multiplyScalar(1 / m);
    const y1 = ['r', 'g', 'b'].map((k, i) => [.19, .185, .175][i] * (I[k] * (yy * .8 + .05) + S[k])); this.yari.groundColor.setRGB(...y1.map(q => q / m)); this.yer.value.setRGB(...y1.map(q => q / Math.PI * 1.1)); this.dol.value.copy(S).multiplyScalar(.18);
    this.u.uGece.value = gece; this.u.uDisk.value = yumusak(-.03, .0, y); this.u.uParlak.value = gun > 0 ? .8 : 1.5; this.u.uDonus.value = saat / 24 * 29.53 + .1; const E = dunya.la * RAD; this.u.uKuzey.value.set(0, Math.sin(E), -Math.cos(E));
    // gölge
    const G = this.golge, tt = this.gunes.target.position; if (G.yon.angleTo(g) > .001) { G.yon.copy(g); G.sag.set(g.z, 0, -g.x).normalize(); G.ust.crossVectors(G.yon, G.sag); }
    const a = 2 * G.boy / G.n, s = Math.round(odak.dot(G.sag) / a) * a, u = Math.round(odak.dot(G.ust) / a) * a, w = Math.round(odak.dot(G.yon));
    tt.set(0, 0, 0).addScaledVector(G.sag, s).addScaledVector(G.ust, u).addScaledVector(G.yon, w); this.gunes.position.copy(tt).addScaledVector(G.yon, 180); this.gunes.target.updateMatrixWorld();
    const sh = this.gunes.shadow; sh.autoUpdate = this.isikVar; ortak.uGH.value = sh.map?.texture || null; ortak.uGM.value.copy(sh.matrix); ortak.uGHVar.value = sh.map && this.isikVar ? 1 : 0;
    this.yildiz.rotation.x = .3; this.yildiz.rotation.z = saat / 24 * 6.283; this.yildiz.visible = gece > .01; this.yildiz.updateMatrixWorld(); this.u.uYM.value.setFromMatrix4(this.yildiz.matrixWorld);
    this.ortamKur();
  }
}
