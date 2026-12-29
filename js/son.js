// Son işlem: HDR hedef + MSAA, yarım çözünürlükte ortam kapatması (GTAO) ve değme gölgesi, ışık taşması, ton eşleme, hafif renk ayarı, titreklik.
// kalite 0: hiçbiri (doğrudan ekrana, telefon), 1: HDR + ışık taşması + ton eşleme, 2: hepsi.
// Kaynak fikirler: Jimenez 2016 (GTAO yayını; XeGTAO MIT ile karşılaştırıldı), Jimenez 2014 (13 örnekli küçültme). Kod özgündür; ACES eğrisi three.js'in kendisidir (MIT).
import * as T from '../lib/three.module.min.js';
import { ortak, derle } from './arazi.js';
const KOSE = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const IGN = 'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
const DERIN = 'uniform highp sampler2D uDerin;uniform vec2 uYF;float uz(vec2 p){float d=textureLod(uDerin,p,0.).r;return uYF.x*uYF.y/(uYF.y-(uYF.y-uYF.x)*d);}';

export class Son {
  constructor(cizer, sahne, kam) {
    Object.assign(this, { cizer, sahne, kam, k: 2, w: 0, h: 0 }); this.destek = cizer.extensions.has('EXT_color_buffer_float') || cizer.extensions.has('EXT_color_buffer_half_float');
    this.o = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.dort = new T.Mesh(new T.PlaneGeometry(2, 2)); this.dort.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.dort);
    const U = this.U = { uRenk: { value: null }, uDerin: { value: null }, uYF: { value: new T.Vector2() }, uPI: { value: new T.Vector2() }, uPx: { value: new T.Vector2() }, uOlc: { value: 1 }, uGG: { value: new T.Vector3() } };
    const M = (f, u = {}, d = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...u }, defines: d, vertexShader: KOSE, fragmentShader: 'varying vec2 u;' + f, depthTest: false, depthWrite: false });

    // GTAO: 2 dilim, yönde 4 örnek. r: görünürlük, g: doğrusal derinlik, b: güneşe doğru kısa değme gölgesi
    this.mAO = M(`${DERIN}${IGN}uniform vec2 uPI,uPx;uniform float uOlc;uniform vec3 uGG;
      vec3 yer(vec2 p){float z=uz(p);return vec3((p*2.-1.)*uPI*z,-z);}
      void main(){vec3 P=yer(u);float z=-P.z;if(z>160.){gl_FragColor=vec4(1.,min(z,1000.),1.,1.);return;}   // yarım duyarlık 65504'te taşar, ufukta siyah şerit yapardı
       vec3 a=yer(u+vec2(uPx.x,0.))-P,b=P-yer(u-vec2(uPx.x,0.)),c=yer(u+vec2(0.,uPx.y))-P,d=P-yer(u-vec2(0.,uPx.y));
       vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)),V=normalize(-P);
       float R=.55+.035*z,rp=R*uOlc/z,g=0.,n0=ign(gl_FragCoord.xy),n1=fract(n0*7.13+.37);rp=min(rp,.16/uPx.y);
       if(rp<2.5)g=1.;else for(int s=0;s<2;s++){float f=(float(s)+n0)*1.5708;vec2 w=vec2(cos(f),sin(f));vec3 D=vec3(w,0.),o=normalize(D-dot(D,V)*V),x=normalize(cross(o,V)),pn=N-x*dot(N,x);float l=length(pn),cn=clamp(dot(pn,V)/max(l,1e-4),0.,1.),n=sign(dot(o,pn))*acos(cn);
        vec2 h=vec2(cos(n+1.5708),cos(n-1.5708));
        for(int i=0;i<4;i++){float t=(float(i)+n1)/4.;vec2 q=w*max(t*t*rp,1.2+float(i))*uPx;vec3 A=yer(u+q)-P,B=yer(u-q)-P;float la=length(A),lb=length(B);
         h.x=max(h.x,mix(-1.,dot(A,V)/la,clamp(1.6-1.6*la/R,0.,1.)));h.y=max(h.y,mix(-1.,dot(B,V)/lb,clamp(1.6-1.6*lb/R,0.,1.)));}
        float h1=-acos(clamp(h.y,-1.,1.)),h2=acos(clamp(h.x,-1.,1.));h1=n+max(h1-n,-1.5708);h2=n+min(h2-n,1.5708);
        g+=.5*l*.25*((cn+2.*h1*sin(n)-cos(2.*h1-n))+(cn+2.*h2*sin(n)-cos(2.*h2-n)));}
       float k=1.;if(uGG.z<8.&&z<30.&&dot(N,uGG)>.02){float L=.10+.022*z;vec3 S=P+N*(.006+.0016*z);
        for(int i=0;i<7;i++){vec3 q=S+uGG*L*(float(i)+n1)/7.;vec2 e=q.xy/(-q.z*uPI)*.5+.5;if(e.x<0.||e.y<0.||e.x>1.||e.y>1.)break;float f=-q.z-uz(e);if(f>.004+.0012*z&&f<.12+.02*z){k=smoothstep(0.,1.,float(i)/7.)*.6;break;}}k=mix(k,1.,smoothstep(14.,30.,z));}
       gl_FragColor=vec4(clamp(g,0.,1.),z,k,1.);}`);
    // derinliğe bağlı iki geçişli bulanıklık
    this.mBul = M(`uniform sampler2D uAO;uniform vec2 uYon;void main(){vec4 m=textureLod(uAO,u,0.);float z=m.g,W=1.;vec2 s=m.rb;for(int i=-3;i<=3;i++){if(i==0)continue;vec4 q=textureLod(uAO,u+uYon*float(i),0.);float w=exp(-float(i*i)*.14)*max(0.,1.-abs(q.g-z)/(.03+.012*z+.0022*z*z*abs(float(i))));s+=q.rb*w;W+=w;}s/=W;gl_FragColor=vec4(s.x,z,s.y,1.);}`, { uAO: { value: null }, uYon: { value: new T.Vector2() } });

    // ışık taşması: 13 örnekli küçültme, çadır süzgeçli büyütme
    this.mKuc = M(`uniform sampler2D uK;uniform vec2 uKP;vec3 o(vec2 d){return min(textureLod(uK,u+d*uKP,0.).rgb,vec3(60.));}
      vec4 k(vec3 a,vec3 b,vec3 c,vec3 d,float w){vec3 s=(a+b+c+d)*.25;
      #ifdef ILK
      w/=1.+max(s.r,max(s.g,s.b))*.35;
      #endif
      return vec4(s*w,w);}
      void main(){vec3 a=o(vec2(-2,2)),b=o(vec2(0,2)),c=o(vec2(2,2)),d=o(vec2(-2,0)),e=o(vec2(0)),f=o(vec2(2,0)),g=o(vec2(-2,-2)),h=o(vec2(0,-2)),i=o(vec2(2,-2));
      vec4 r=k(o(vec2(-1,1)),o(vec2(1,1)),o(vec2(-1,-1)),o(vec2(1,-1)),.5)+k(a,b,d,e,.125)+k(b,c,e,f,.125)+k(d,e,g,h,.125)+k(e,f,h,i,.125);gl_FragColor=vec4(max(r.rgb/r.a,0.),1.);}`, { uK: { value: null }, uKP: { value: new T.Vector2() } });
    this.mKucIlk = this.mKuc.clone(); this.mKucIlk.defines = { ILK: 1 }; this.mKucIlk.uniforms = this.mKuc.uniforms;
    this.mBuy = M(`uniform sampler2D uK;uniform vec2 uKP;void main(){vec3 s=textureLod(uK,u,0.).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;s+=textureLod(uK,u+d*uKP,0.).rgb;s+=2.*textureLod(uK,u+(i<2?vec2(d.x,0.):vec2(0.,d.x))*uKP,0.).rgb;}gl_FragColor=vec4(s/16.,.62);}`, { uK: { value: null }, uKP: { value: new T.Vector2() } }); this.mBuy.transparent = true;

    const sonM = KAL => new T.ShaderMaterial({ uniforms: { ...U, uAO: { value: null }, uTas: { value: null }, uAP: { value: new T.Vector2() }, uTasG: { value: .05 } }, defines: { KAL }, vertexShader: KOSE, depthTest: false, depthWrite: false,
      fragmentShader: `varying vec2 u;uniform sampler2D uRenk,uTas,uAO;uniform vec2 uAP;uniform float uTasG;${DERIN}${IGN}
      void main(){vec3 c=max(textureLod(uRenk,u,0.).rgb,0.);
       #if KAL>1
       float z=uz(u);if(z<160.){vec2 g=u/uAP-.5,f=fract(g);vec2 t=(floor(g)+.5)*uAP;vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 e=vec2(i&1,i>>1);vec4 q=textureLod(uAO,t+e*uAP,0.);vec2 b=mix(1.-f,f,e);float w=(b.x*b.y+.002)/(.01+.004*z+abs(q.g-z));s+=vec3(q.rb,1.)*w;}s/=s.z;
        float l=dot(c,vec3(.3,.6,.1)),ao=mix(pow(s.x,1.35),1.,smoothstep(60.,160.,z));ao=mix(ao,1.,.35*smoothstep(.25,1.4,l));vec3 r=vec3(.72);
        c*=pow(vec3(ao),mix(vec3(1.),1./(.6+r),.5))*mix(.62,1.,s.y);}
       #endif
       c=mix(c,textureLod(uTas,u,0.).rgb,uTasG);
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       vec3 r=gl_FragColor.rgb;float l=dot(r,vec3(.2126,.7152,.0722));r=mix(vec3(l),r,1.06);r=mix(r,r*r*(3.-2.*r),.16);
       vec2 q=u-.5;r*=1.-.22*dot(q,q);r+=(ign(gl_FragCoord.xy)+ign(gl_FragCoord.yx+17.3)-1.)/255.;gl_FragColor=vec4(r,1.);}` });
    this.sonM = { 1: sonM(1), 2: sonM(2) }; this.mSon = this.sonM[2];
    this.v = new T.Vector3(); this.boyut = new T.Vector2();
  }
  // 0: telefon, 1: orta, 2: hepsi
  kalite(k) { k = this.destek ? k : 0; if (k !== this.k) { this.k = k; this.sil(); } }
  // k düzeyinin bütün programlarını (sahne dahil) arka planda derler; bitmeden kalite(k) çağrılırsa sayfa takılır.
  async hazirla(k, arazi) {
    if (!this.destek) k = 0; const { cizer: c, sahne, kam } = this, rt = this.bir ??= new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType }), eski = arazi.mesh.material;
    arazi.mesh.material = arazi.malzeme(k); const is = [derle(c, sahne, kam, k ? rt : null)]; arazi.mesh.material = eski;
    const tek = (m, h) => { const s = new T.Scene(); s.add(new T.Mesh(this.dort.geometry, m)); is.push(derle(c, s, this.o, h)); };
    if (k) { [this.mKuc, this.mKucIlk, this.mBuy, ...(k > 1 ? [this.mAO, this.mBul] : [])].forEach(m => tek(m, rt)); tek(this.sonM[k], null); }
    await Promise.all(is);
  }
  // w, h: CSS boyu; oran: piksel oranı. Çağrılmasa da ciz() boyu kendisi izler.
  boy(w, h, oran = 1) { w = Math.floor(w * oran); h = Math.floor(h * oran); if (w === this.w && h === this.h && this.hdr) return; this.sil(); this.w = w; this.h = h; if (this.k) this.kur(); }
  sil() { this.hdr?.depthTexture?.dispose(); for (const r of [this.hdr, this.ao, this.ao2, ...(this.zin || [])]) r?.dispose(); this.hdr = this.ao = this.ao2 = null; this.zin = []; }
  kur() {
    const { w, h, k } = this, rt = (w, h, o) => new T.WebGLRenderTarget(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)), { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, ...o });
    this.hdr = rt(w, h, { depthBuffer: true, samples: 4 }); if (k > 1) { const d = this.hdr.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); d.minFilter = d.magFilter = T.NearestFilter; }
    this.zin = Array.from({ length: k > 1 ? 6 : 5 }, (_, i) => rt(w / 2 ** (i + 1), h / 2 ** (i + 1)));
    if (k > 1) { this.ao = rt(w / 2, h / 2); this.ao2 = rt(w / 2, h / 2); }
    this.mSon = this.sonM[k];
  }
  gec(m, hedef) { this.dort.material = m; this.cizer.setRenderTarget(hedef); this.cizer.render(this.s, this.o); }
  ciz() {
    const { cizer: c, sahne, kam, U } = this;
    // VR'da son işlem yok; hedef gözlüğün arabelleğidir, three.js onu her karenin başında bağlar (null ekrana çizerdi)
    if (!this.k || c.xr.isPresenting) { if (!c.xr.isPresenting) c.setRenderTarget(null); c.render(sahne, kam); return; }
    c.getDrawingBufferSize(this.boyut); if (!this.hdr || this.boyut.x !== this.w || this.boyut.y !== this.h) this.boy(this.boyut.x, this.boyut.y, 1);
    const { hdr, zin, w, h } = this, oto = c.info.autoReset, sil = c.autoClear; c.info.autoReset = false; c.info.reset();
    c.setRenderTarget(hdr); c.render(sahne, kam); c.autoClear = false;
    const P = kam.projectionMatrix.elements; U.uRenk.value = hdr.texture; U.uDerin.value = hdr.depthTexture; U.uYF.value.set(kam.near, kam.far); U.uPI.value.set(1 / P[0], 1 / P[5]);
    // küçültme
    const kp = (m, t) => { m.uniforms.uK.value = t.texture; m.uniforms.uKP.value.set(1 / t.width, 1 / t.height); };
    zin.forEach((z, i) => { const m = i ? this.mKuc : this.mKucIlk; kp(m, i ? zin[i - 1] : hdr); this.gec(m, z); });
    const g = ortak.uGunes.value, v = this.v;
    if (this.k > 1) {
      const { ao, ao2, mBul, mSon } = this; U.uPx.value.set(1 / ao.width, 1 / ao.height); U.uOlc.value = P[5] * ao.height / 2;
      v.copy(g).transformDirection(kam.matrixWorldInverse); U.uGG.value.copy(v); if (g.y < .03) U.uGG.value.z = 9;     // güneş yokken değme gölgesi de yok
      this.gec(this.mAO, ao); mBul.uniforms.uAO.value = ao.texture; mBul.uniforms.uYon.value.set(1 / ao.width, 0); this.gec(mBul, ao2); mBul.uniforms.uAO.value = ao2.texture; mBul.uniforms.uYon.value.set(0, 1 / ao.height); this.gec(mBul, ao);
      mSon.uniforms.uAO.value = ao.texture; mSon.uniforms.uAP.value.set(1 / ao.width, 1 / ao.height);
    }
    for (let i = zin.length - 1; i > 0; i--) { kp(this.mBuy, zin[i]); this.gec(this.mBuy, zin[i - 1]); }   // alt basamak üsttekine harmanlanır
    this.mSon.uniforms.uTas.value = zin[0].texture; this.gec(this.mSon, null); c.autoClear = sil; c.info.autoReset = oto;
  }
}
