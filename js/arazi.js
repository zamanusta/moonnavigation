// Arazi çizimi: kameraya yaklaştıkça bölünen kareler (CDLOD), yükseklik ekran kartında okunur.
import * as T from '../lib/three.module.min.js';
import { YAKIN, UZAK, YARICAP, GEC0, GEC1, dunya } from './veri.js';

export const ortak = {               // bütün malzemelerin paylaştığı değerler
  uYakin: { value: null }, uUzak: { value: null }, uGolge: { value: null },
  uGunes: { value: new T.Vector3(0, 1, 0) }, uGolgeVar: { value: 0 }, uUO: { value: new T.Vector2() }, uTepe: { value: 100 },
};
const YUKSEKLIK = `
uniform highp sampler2D uYakin,uUzak;uniform vec2 uUO;
float bs(highp sampler2D t,vec2 g){ivec2 n=textureSize(t,0)-1;vec2 c=floor(g+.5),f=g-c;
 vec3 a=vec3(.5*(.5-f.x)*(.5-f.x),.75-f.x*f.x,.5*(.5+f.x)*(.5+f.x)),b=vec3(.5*(.5-f.y)*(.5-f.y),.75-f.y*f.y,.5*(.5+f.y)*(.5+f.y));
 float s=0.;for(int j=0;j<3;j++)for(int i=0;i<3;i++)s+=a[i]*b[j]*texelFetch(t,clamp(ivec2(c)+ivec2(i-1,j-1),ivec2(0),n),0).r;return s;}
float yakinMi(vec2 p){return 1.-smoothstep(${GEC0}.,${GEC1}.,max(abs(p.x),abs(p.y)));}
float yuks(vec2 p){float w=yakinMi(p),h=0.;
 if(w>0.)h+=w*bs(uYakin,(p/${YAKIN}.+.5)*float(textureSize(uYakin,0).x-1));
 if(w<1.)h+=(1.-w)*bs(uUzak,((p-uUO)/${UZAK}.+.5)*float(textureSize(uUzak,0).x-1));return h;}`;

// Hava yok, bu yüzden sis de yok; tepe gölgeleri her malzemeye buradan girer.
export function ayMalzeme(m, ek) {
  m.defines = { ...m.defines, AY: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, ortak, ek?.uniforms);
    s.vertexShader = 'varying vec3 vDunya;\n' + s.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
     vec4 dp=vec4(transformed,1.);
     #ifdef USE_INSTANCING
     dp=instanceMatrix*dp;
     #endif
     vDunya=(modelMatrix*dp).xyz;`);
    s.fragmentShader = `varying vec3 vDunya;uniform vec3 uGunes;uniform sampler2D uGolge;uniform float uGolgeVar;
     float tepeGolge(){vec2 u=vDunya.xz/${YAKIN}.+.5;vec2 k=smoothstep(vec2(0.),vec2(.03),u)*smoothstep(vec2(0.),vec2(.03),1.-u);return mix(1.,texture2D(uGolge,u).r,uGolgeVar*k.x*k.y);}\n` +
      s.fragmentShader.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace(
        'getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=tepeGolge();'));
    ek?.derle?.(s);
  };
  m.customProgramCacheKey = () => 'ay' + (ek?.ad || '');
  return m;
}

const floatDoku = m => { const t = new T.DataTexture(m.d, m.n, m.n, T.RedFormat, T.FloatType); t.needsUpdate = true; return t; };

// ---- Ekran kartında üretilen dokular ----
const gk = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), TEPE = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const gecis = (uniforms, fragmentShader, defines = {}) => { const s = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms, defines, vertexShader: TEPE, fragmentShader: 'precision highp float;precision highp int;varying vec2 u;' + fragmentShader, depthTest: false, depthWrite: false })); q.frustumCulled = false; s.add(q); return s; };
// VR'da render() kamerayı gözlüğünkiyle değiştirir: ekran dışı geçişlerde XR bir anlığına kapatılır
function ciz(cizer, sahne, hedef, kat = 0) { const e = cizer.getRenderTarget(), xr = cizer.xr.enabled; cizer.xr.enabled = false; cizer.setRenderTarget(hedef, kat); cizer.render(sahne, gk); cizer.setRenderTarget(e); cizer.xr.enabled = xr; }
// Gölgelendiricileri sayfayı kilitlemeden derler (KHR_parallel_shader_compile). hedef: çizimin yapılacağı yer, null ise ekran; program buna göre değişir.
export async function derle(cizer, sahne, kam, hedef = null, isikli = null) {
  const e = cizer.getRenderTarget(); cizer.setRenderTarget(hedef); const m = cizer.compile(sahne, kam, isikli); cizer.setRenderTarget(e);
  const p = new Set([...m].map(x => cizer.properties.get(x).currentProgram).filter(Boolean));
  for (;;) { for (const x of p) if (x.isReady()) p.delete(x); if (!p.size) return; await new Promise(r => setTimeout(r, 15)); }
}
const NOKTA = `float H(vec2 p){ivec2 n=textureSize(uYakin,0)-1;vec2 g=(p/${YAKIN}.+.5)*float(n.x);ivec2 c=ivec2(floor(g));vec2 f=fract(g);
 #define E(a,b) texelFetch(uYakin,clamp(c+ivec2(a,b),ivec2(0),n),0).r
 return mix(mix(E(0,0),E(1,0),f.x),mix(E(0,1),E(1,1),f.x),f.y);}`;

// dh/dx, dh/dz: yumuşak ışıklandırma için. Kart yarım duyarlıklı hedefe çizemiyorsa işlemcide hesaplanır.
function egimDokusu(cizer, yuk, m, boy) {
  const n = m.n - 1, c = boy / n, ayar = { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: 4 };
  if (cizer.extensions.has('EXT_color_buffer_float') || cizer.extensions.has('EXT_color_buffer_half_float')) {
    const h = new T.WebGLRenderTarget(n, n, { ...ayar, format: T.RGFormat, type: T.HalfFloatType, depthBuffer: false });
    const s = GEC.egim; s.children[0].material.uniforms.uH.value = yuk; s.children[0].material.uniforms.uC.value = c;
    ciz(cizer, s, h); h.texture.dispose = () => h.dispose(); return h.texture;
  }
  const a = new Uint16Array(n * n * 2), hf = T.DataUtils.toHalfFloat, d = m.d, w = m.n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * w + x, k = (y * n + x) * 2;
    a[k] = hf((d[i + 1] - d[i] + d[i + w + 1] - d[i + w]) / 2 / c); a[k + 1] = hf((d[i + w] - d[i] + d[i + w + 1] - d[i + 1]) / 2 / c);
  }
  return Object.assign(new T.DataTexture(a, n, n, T.RGFormat, T.HalfFloatType), ayar, { needsUpdate: true });
}
// Yerin biçimi: r küçük çukurluk (12 m), g geniş çukurluk (45 m), b göğün açıklığı. .5 = düz.
const YERN = globalThis.matchMedia?.('(pointer: coarse)').matches ? 1024 : 2048;
function yerDokusu(cizer) {
  const h = new T.WebGLRenderTarget(YERN, YERN, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  ciz(cizer, GEC.yer, h); h.texture.dispose = () => h.dispose(); return h.texture;
}
// Yakın plan malzemeleri: döşenebilir 6 katman. rg: eğim (±2), b: ton, a: yükseklik.
// 0 ince toprak, 1 çakıl, 2 küçük kraterler, 3 boş, 4 geniş gürültü (4 ayrı alan), 5 iri taneler
const KATMAN = `uint kar(uint h){h^=h>>16;h*=0x7feb352du;h^=h>>15;h*=0x846ca68bu;return h^(h>>16);}
vec4 z4(vec2 p,float s){uint h=kar(uint(int(p.x))+kar(uint(int(p.y))+kar(uint(int(s*8.)))));vec4 r;for(int i=0;i<4;i++){h=kar(h+0x9e3779b9u);r[i]=float(h>>8)/16777216.;}return r;}
float gur(vec2 p,vec2 F,float s){p*=F;vec2 c=floor(p),f=p-c;f=f*f*f*(f*(f*6.-15.)+10.);
 #define Z(a,b) z4(mod(c+vec2(a,b),F),s).x
 return mix(mix(Z(0,0),Z(1,0),f.x),mix(Z(0,1),Z(1,1),f.x),f.y)-.5;}
float fg(vec2 p,vec2 F,int n,float s){float t=0.,g=.5;for(int i=0;i<n;i++){t+=gur(p,F,s+float(i))*g;F*=2.;g*=.5;}return t;}
// Köşeli taşlar: her hücrede en çok bir taş, yüzleri rastgele düzlemler
void tas(vec2 p,float F,float olas,float R0,float s,inout float h,inout float ton){vec2 g=p*F,c=floor(g);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 k=c+vec2(i,j),id=mod(k,F);vec4 r=z4(id,s);if(r.x>olas)continue;vec4 q=z4(id,s+50.);
  float R=R0*(.35+.65*q.x*q.x);vec2 d=g-k-.5-(r.yz-.5)*(1.-2.*R);float e=1e3;
  for(int m=0;m<6;m++){float a=6.2832*(float(m)+.8*fract(q.y*float(m*7+3)+q.z))/6.;e=min(e,R*(.72+.4*fract(q.w*float(m*5+2)))-dot(d,vec2(cos(a),sin(a))));}
  if(e<=0.)continue;float y=min(e*1.25,R*(.42+.3*r.w)+dot(d,q.zw-.5)*.35);y=max(y-.02*R,0.)/F;if(y>h){h=y;ton=.5+(q.z-.5)*.9;}}}
// Küçük çarpma kraterleri: her hücrede en çok bir tane; taze olanın kenarı keskin, eskisi yayvan
void krater(vec2 p,float F,float olas,float s,inout float h,inout float t){vec2 g=p*F,c=floor(g);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 k=c+vec2(i,j),id=mod(k,F);vec4 r=z4(id,s);if(r.x>olas)continue;vec4 q=z4(id,s+50.);
  float R=.12+.36*q.x*q.x,taze=q.y*q.y;vec2 d=g-k-.5-(r.yz-.5)*(1.-2.*R)*.9;float a=length(d)/R*(1.+.10*sin(atan(d.y,d.x)*3.+q.z*6.)*q.w);if(a>2.4)continue;
  float der=mix(.16,.34,taze)*R/F,ken=mix(.10,.26,taze),y=a<1.?mix(a*a*(1.+ken)-1.,ken,smoothstep(.82,1.,a)):ken*exp(-(a-1.)*mix(2.2,4.2,taze))*(1.-smoothstep(1.8,2.4,a));
  h+=y*der;t+=(a<1.?-.10:.16*exp(-(a-1.)*3.))*taze;}}
// x: yükseklik (doku boyu birimi), y: ton
vec2 kat(vec2 p){float h=0.,t=.5;
 if(uK==0){float a=fg(p,vec2(6.),7,1.),b=fg(p,vec2(23.),4,9.);h=a*.022+max(b,0.)*.007;t=.5+a*.75+b*.35;float g=0.,k=.5;tas(p,97.,.16,.4,3.,g,k);if(g>0.){h+=g*.8;t=mix(t,k,.6);}}
 else if(uK==1){float a=fg(p,vec2(5.),7,20.);float g=0.,k=.5;tas(p,9.,.34,.3,21.,g,k);tas(p,19.,.5,.4,22.,g,k);tas(p,43.,.62,.45,23.,g,k);tas(p,89.,.7,.46,24.,g,k);
  float dol=.0035+a*.012;h=a*.012+max(g-dol,0.);t=g>dol?k+a*.35:.42+a*.6;}
 else if(uK==2){float a=fg(p,vec2(5.),7,30.);h=a*.016;t=.5+a*.3;krater(p,3.,.55,31.,h,t);krater(p,7.,.6,32.,h,t);krater(p,17.,.6,33.,h,t);krater(p,41.,.55,34.,h,t);}
 else{float g=0.,k=.5;float a=fg(p,vec2(9.),5,60.);tas(p,31.,.55,.42,61.,g,k);tas(p,67.,.8,.46,62.,g,k);h=a*.006+g*.7;t=g>0.?k:.5+a;}
 return vec2(h,t);}
`;
// Her katman ayrı küçük program: önce yükseklik (rgb, 24 bit) ve ton (a), sonra eğim. Tek büyük program Windows'ta (Direct3D) dakikalarca derlenip sayfayı kilitleyebiliyordu.
const GEC = {
  egim: gecis({ uH: { value: null }, uC: { value: 1 } }, `uniform highp sampler2D uH;uniform float uC;
     #define E(a,b) texelFetch(uH,c+ivec2(a,b),0).r
     void main(){ivec2 c=ivec2(gl_FragCoord.xy);float k=E(0,0),l=E(1,0),m=E(0,1),n=E(1,1);gl_FragColor=vec4(l-k+n-m,m-k+n-l,0.,0.)*.5/uC;}`),
  yer: gecis({ uYakin: ortak.uYakin }, `uniform highp sampler2D uYakin;${NOKTA}
   void main(){vec2 p=(u-.5)*${YAKIN}.;float h=H(p),a=0.,b=0.,o=0.;
    for(int i=0;i<8;i++){float t=float(i)*.7854+.3;vec2 d=vec2(cos(t),sin(t));float k=H(p+d*12.)-h,l=H(p+d*45.)-h,m=H(p+d*24.)-h;a+=k;b+=l;o+=clamp(max(max(k/12.,m/24.),l/45.),0.,1.5);}
    gl_FragColor=vec4(.5+a/8./2.4,.5+b/8./14.,1.-o/8.*.75,1.);}`),
  kat: [0, 1, 2, 5].map(k => gecis({}, KATMAN + 'void main(){vec2 a=kat(u);float h=clamp((a.x+.2)/.6,0.,.999999);vec3 e=fract(h*vec3(1.,255.,65025.));e-=e.yzz*vec3(1./255.,1./255.,0.);gl_FragColor=vec4(e,a.y);}', { uK: k })),
  bulut: gecis({}, KATMAN + 'void main(){gl_FragColor=.5+1.05*vec4(fg(u,vec2(5.),6,70.),fg(u,vec2(5.),6,80.),fg(u,vec2(8.),5,90.),fg(u,vec2(3.),7,95.));}', { uK: 5 }),
  paket: gecis({ uT: { value: null }, uYam: { value: 0 } }, `uniform highp sampler2D uT;uniform float uYam;ivec2 n;float Y(ivec2 c){return dot(texelFetch(uT,(c+n)%n,0).rgb,vec3(1.,1./255.,1./65025.))*.6-.2;}
   void main(){n=textureSize(uT,0);ivec2 c=ivec2(gl_FragCoord.xy);float h=Y(c),x=Y(c+ivec2(1,0))-Y(c-ivec2(1,0)),y=Y(c+ivec2(0,1))-Y(c-ivec2(0,1));
    gl_FragColor=vec4(.5+vec2(x,y)*.125*float(n.x),texelFetch(uT,c,0).a,mix(.25+h*18.,.75+h*9.,uYam));}`),
};
function katmanDokusu(cizer, n) {
  const h = new T.WebGLArrayRenderTarget(n, n, 6, { depthBuffer: false }), t = h.texture; Object.assign(t, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, anisotropy: 8 });
  const ara = new T.WebGLRenderTarget(n, n, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), u = GEC.paket.children[0].material.uniforms; u.uT.value = ara.texture;
  [0, 1, 2, 5].forEach((k, i) => { ciz(cizer, GEC.kat[i], ara); u.uYam.value = k === 2 ? 1 : 0; ciz(cizer, GEC.paket, h, k); }); ciz(cizer, GEC.bulut, h, 4); ara.dispose();
  const g = cizer.getContext(); cizer.state.bindTexture(g.TEXTURE_2D_ARRAY, cizer.properties.get(t).__webglTexture); g.generateMipmap(g.TEXTURE_2D_ARRAY); cizer.state.unbindTexture(); return h;
}

// Bölgelerin zemini. Renkler doğrusal: toz (ince üst örtü), zemin (çakıllı toprak), kaya (yamaçlardaki açık malzeme).
// cakil: taşlı toprağın payı; ton: yörünge görüntüsündeki renk farkının gücü; turuncu: Shorty kraterinin kenarındaki volkanik cam (x, z, yarıçap)
const ZEMIN = {
  taurus: { toz: [.205, .198, .186], zemin: [.158, .152, .143], kaya: [.285, .277, .262], cakil: .42, ton: 1.5, turuncu: [-2262, -634, 5] },
};

// Zemin gölgelendirmesi: ince toprak örtüsü, üstünde çakıllı yerler ve üç ölçekte küçük krater.
// Tekrarı kırmak için her örnek iki ayrı kaydırmayla alınıp karıştırılır (I. Quilez'in "texture repetition" fikri, kod özgün).
const ZEMIN_GLSL = `precision highp sampler2DArray;
uniform sampler2D uDY,uDU,uEY,uEU,uYer;uniform sampler2DArray uKat;uniform vec2 uUO,uOran;uniform vec3 uKam,uToz,uZemin,uKaya,uTur;
float ozGolge=1.,ozAO=1.;
float yakinMi(vec2 p){return 1.-smoothstep(${GEC0}.,${GEC1}.,max(abs(p.x),abs(p.y)));}
vec2 kay(float i){return fract(sin(vec2(127.1,311.7)*(i+1.3))*43.7);}
vec4 orn(float k,vec2 q,vec2 dx,vec2 dy,float n){
#if KALITE>0
 float i=floor(n),f=n-i;vec4 a=textureGrad(uKat,vec3(q+kay(i),k),dx,dy),b=textureGrad(uKat,vec3(q+kay(i+1.),k),dx,dy);return mix(a,b,smoothstep(.3,.7,f+(b.a-a.a)*.35));
#else
 return textureGrad(uKat,vec3(q,k),dx,dy);
#endif
}
#if KALITE>1
// Kabartma: bakış yönünde kaydırma ve güneşe doğru kısa ışın (taşların kendi gölgesi). d: kabartmanın doku birimindeki boyu
vec2 kabart(float k,vec2 q,vec2 dx,vec2 dy,float n,vec2 v,float d){float i=floor(n+.5);vec2 o=kay(i),p=q;for(int j=0;j<3;j++){float h=textureGrad(uKat,vec3(p+o,k),dx,dy).a;p=mix(p,q+v*(h-.25)*d,.6);}return p;}
float ozg(float k,vec2 q,vec2 dx,vec2 dy,float n,vec2 g,float d,float h){float i=floor(n+.5);vec2 o=kay(i);float s=0.;for(int j=1;j<=4;j++){float t=float(j)*.11;s=max(s,textureGrad(uKat,vec3(q+o+g*t*d,k),dx,dy).a-h-t);}return 1.-smoothstep(.02,.12,s);}
#endif
`;
const ZEMIN_ANA = `vec2 w=vDunya.xz,uy=w/${YAKIN}.+.5,uu=(w-uUO)/${UZAK}.+.5;float yk=yakinMi(w),uzk=distance(vDunya,cameraPosition);
 vec2 dx=dFdx(w),dy=dFdy(w);float iz=sqrt(max(dot(dx,dx),dot(dy,dy)));
 mat2 r1=mat2(.8,.6,-.6,.8);
 vec2 q2=r1*w/131.+.45*sin(w.yx/203.+vec2(0.,2.)),q1=w/23.+.9*sin(w.yx/83.+vec2(1.,4.))+.22*sin(w.yx/31.+vec2(3.,0.));  // yumuşak bükme döşemenin ızgarasını saklar
 vec4 g2=texture(uKat,vec3(q2,4.)),g1=texture(uKat,vec3(q1,4.)),g3=texture(uKat,vec3(w/4.3,4.));
 vec2 uk=uy+(g3.rg-.5)*.9/${YAKIN}.;                        // görüntünün 1 m'lik lekelerini kır
 vec2 eg=mix(texture2D(uEU,uu).rg,texture2D(uEY,uy).rg,yk);float ton=mix(texture2D(uDU,uu).r,texture2D(uDY,uk).r,yk);
 vec3 yer=mix(vec3(.5,.5,1.),texture2D(uYer,uy).rgb,yk);float cuk=(yer.r-.5)*2.,gen=(yer.g-.5)*2.,egm=length(eg),yuk=vDunya.y+dot(w-uKam.xz,w-uKam.xz)/${2 * YARICAP}.;
 float ya=exp(-uzk/320.),n1=(g1.r-.5)*mix(.35,1.,ya),n2=(g1.g-.5)*mix(.35,1.,ya),n3=g2.b-.5,n4=g3.b-.5,ny=clamp((g1.b*.65+g3.a*.35-.2)*9.,0.,8.),f0=exp(-uzk*uzk/9e4);
 // nerede ne var
 float dik=smoothstep(.30,.60,egm+n4*.10),acik=smoothstep(-.1,.7,(ton-.5)*1.6+dik*.5+n1*.3);
 float cakil=smoothstep(-.1,.25,n2*.9+n3*.5-cuk*.35+dik*.2+uOran.x-.55);
 float ortu=smoothstep(-.3,.4,n1*.7+n4*.5+cuk*.3);
 float H=.25,ao=1.;
 vec4 to=orn(0.,w/1.7,dx/1.7,dy/1.7,ny);vec2 e2=(to.rg-.5)*2.6;float tn=to.b;H=to.a;vec3 rk=mix(mix(uZemin,uToz,.25+.6*ortu),uKaya,acik*.55);
#if KALITE>1
 vec3 bv=normalize(cameraPosition-vDunya);vec2 pv=bv.xz/max(bv.y,.4)*smoothstep(16.,5.,uzk);vec2 gy=uGunes.xz/max(uGunes.y,.12);
#endif
 // çakıllı toprak
 if(cakil>.01){vec2 q=r1*w/1.9,qx=r1*dx/1.9,qy=r1*dy/1.9;
#if KALITE>1
  if(uzk<22.)q=kabart(1.,q,qx,qy,ny,r1*pv,.035);
#endif
  vec4 a=orn(1.,q,qx,qy,ny);float m=smoothstep(.0,.22,cakil+(a.a-.30)*1.5-.12)*smoothstep(-.06,.12,a.a-.16-.22*ortu);
#if KALITE>1
  if(uzk<30.&&uGunes.y>0.)ozGolge*=mix(1.,ozg(1.,q,qx,qy,ny,r1*gy,.055,a.a),m*smoothstep(30.,16.,uzk));
#endif
  e2=mix(e2,(a.rg-.5)*4.*r1,m);tn=mix(tn,a.b,m);H=mix(H,a.a,m);rk=mix(rk,mix(uZemin*.9,uKaya*.9,a.b),m*.8);}
 // kraterler: 1 cm'den birkaç metreye kadar üç ölçek; daha büyükleri zaten arazinin kendisinde
 {vec2 q=w/5.7;vec4 a=orn(2.,q,dx/5.7,dy/5.7,ny);vec2 q3=r1*w/31.;vec4 b=orn(2.,q3,r1*dx/31.,r1*dy/31.,floor(n2*8.+4.)+smoothstep(.3,.7,fract(n2*8.)));
  float k1=.52*exp(-uzk/260.)*(1.-.5*dik),k2=.50*(1.-.4*dik);
#if KALITE>1
  if(uzk<60.&&uGunes.y>0.)ozGolge*=ozg(2.,q,dx/5.7,dy/5.7,ny,gy,.11,a.a)*.6+.4;
#endif
  e2+=(a.rg-.5)*4.*k1+(b.rg-.5)*4.*r1*k2;rk*=exp2((a.b-.5)*1.1*k1+(b.b-.5)*1.0*k2);H+=(b.a-.75)*.12;
  if(uzk>45.){vec2 q4=w/117.;vec4 c=texture(uKat,vec3(q4+.37,2.));e2+=(c.rg-.5)*4.*.42*smoothstep(45.,300.,uzk)*(1.-.5*dik);}}
 // iri taneler
 float fk=exp(-uzk*uzk/70.);
 if(fk>.02){vec2 q=w/.47;vec4 a=orn(5.,q,dx/.47,dy/.47,ny);e2+=(a.rg-.5)*1.5*fk;tn=mix(tn,a.b,.22*fk);}
 // orta ve uzak ölçek: iri kabarıklıklar, renk lekeleri, yörünge tonu
 vec4 o1=texture(uKat,vec3(r1*w/12.7,0.)),o2=texture(uKat,vec3(w/73.,0.));
 e2+=(o1.rg-.5)*.9*exp(-uzk/160.)+(o2.rg-.5)*.9*exp(-uzk/900.);
 rk*=exp2((ton-.5)*uOran.y+(o1.b-.5)*.25*f0+n3*.18+n1*.16*f0)*(.78+.44*tn);
 {vec2 t=w-uTur.xy;float u=length(t*vec2(.55,1.)+vec2(n4,n1)*3.)/uTur.z;rk=mix(rk,vec3(.235,.140,.078)*(.7+.6*tn),(1.-smoothstep(.45,1.,u))*smoothstep(-.25,.25,n4+n2+.12)*.85);}
 ao=mix(.66,1.,smoothstep(.10,.38,H));ozAO=yer.b*ao;rk*=mix(.88,1.,ao);
 diffuseColor.rgb=min(rk,vec3(.6));eg+=e2;`;
// Gevşek, kaba yüzeyin yansıtması: Lambert ile Lommel-Seeliger karışımı ve güneş arkadayken parlama (Hapke'nin karşı konum terimi)
const ISIK = T.ShaderChunk.lights_lambert_pars_fragment
  .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `float mv=max(dot(geometryNormal,geometryViewDir),.10),cg=clamp(dot(directLight.direction,geometryViewDir),-.999,1.),tg=sqrt((1.-cg)/(1.+cg));
   irradiance=directLight.color*mix(dotNL,1.55*dotNL/(dotNL+mv),.62)*(.92+.08*cg)*(1.+.55/(1.+tg*8.));reflectedLight.directDiffuse+=irradiance*BRDF_Lambert(material.diffuseColor);`)
  .replace('reflectedLight.indirectDiffuse += irradiance *', 'reflectedLight.indirectDiffuse += ozAO*irradiance *');

const BOL = 32, K = 2.6, EN_KUCUK = 32, KOK = 131072, AZAMI = 1400;
export class Arazi {
  // 0 telefon (hafif), 1 orta, 2 tam: kabartma ve taş gölgeleri. Oyun içinde kaliteAyar(k) ile değişir.
  static kalite = globalThis.matchMedia?.('(pointer: coarse)').matches ? 0 : 1;
  constructor(sahne, cizer) {
    const g = new T.InstancedBufferGeometry(), p = new T.PlaneGeometry(1, 1, BOL, BOL).rotateX(-Math.PI / 2).translate(.5, 0, .5);
    g.index = p.index; g.setAttribute('position', p.attributes.position);
    this.kare = new T.InstancedBufferAttribute(new Float32Array(AZAMI * 3), 3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('kare', this.kare); this.g = g;
    this.u = { uDY: { value: null }, uDU: { value: null }, uEY: { value: null }, uEU: { value: null }, uYer: { value: null }, uKat: { value: null }, uKam: { value: new T.Vector3() },
      uToz: { value: new T.Color() }, uZemin: { value: new T.Color() }, uKaya: { value: new T.Color() }, uTur: { value: new T.Vector3() }, uOran: { value: new T.Vector2() } };
    this.malz = {}; const malz = this.malzeme = k => this.malz[k] ??= ayMalzeme(Object.assign(new T.MeshLambertMaterial(), { defines: { KALITE: k } }), {
      ad: 'arazi', uniforms: this.u, derle: s => {
        s.vertexShader = YUKSEKLIK + 'attribute vec3 kare;uniform vec3 uKam;' + s.vertexShader
          .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
          .replace('#include <begin_vertex>', `vec2 hc=position.xz*${BOL}.,p=kare.xy+position.xz*kare.z;
           float uz=length(vec3(p-uKam.xz,uKam.y)),mo=smoothstep(4.1,5.2,uz/kare.z);
           hc-=fract(hc*.5+.001)*2.*mo;hc=mix(hc,floor(hc+.5),step(abs(hc-floor(hc+.5)),vec2(.01)));p=kare.xy+hc/${BOL}.*kare.z;
           float dd=dot(p-uKam.xz,p-uKam.xz);vec3 transformed=vec3(p.x,yuks(p)-dd/${2 * YARICAP}.,p.y);`);
        s.fragmentShader = ZEMIN_GLSL + s.fragmentShader
          .replace('#include <lights_lambert_pars_fragment>', ISIK).replace('*=tepeGolge();', '*=tepeGolge()*ozGolge;')
          .replace('#include <map_fragment>', ZEMIN_ANA)
          .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize((viewMatrix*vec4(normalize(vec3(-eg.x,1.,-eg.y)),0.)).xyz);vec3 nonPerturbedNormal=normal;');
      },
    });
    this.mesh = new T.Mesh(g, malz(Arazi.kalite)); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; sahne.add(this.mesh);
    this.frustum = new T.Frustum(); this.mat = new T.Matrix4(); this.kutu = new T.Box3();
    this.cizer = cizer; this.golgeKur();
    // Doku üreten geçişler; ilk yukle() öncesinde beklenir
    const bir = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }); this.on = Promise.all([GEC.egim, GEC.yer, ...GEC.kat, GEC.bulut, GEC.paket, this.gs].map(s => derle(cizer, s, gk, bir))).then(() => { bir.dispose(); this.dokuKur(); });
  }
  dokuKur() { const n = Arazi.kalite > 1 ? 1024 : 512; if (this.kat?.width === n) return; this.kat?.dispose(); this.kat = katmanDokusu(this.cizer, n); this.u.uKat.value = this.kat.texture; }
  kaliteAyar(k) { if (k === Arazi.kalite) return; Arazi.kalite = k; this.mesh.material = this.malzeme(k); this.dokuKur(); this.golgeBoy(); }
  // Yeni bölgenin haritalarını takar, eskilerini bellekten siler.
  yukle(yakin, uzak, dokuYakin, dokuUzak) {
    const tak = (u, d) => { u.value?.dispose(); u.value = d; };
    for (const d of [dokuYakin, dokuUzak]) { d.flipY = false; d.anisotropy = 8; }
    tak(ortak.uYakin, floatDoku(yakin)); tak(ortak.uUzak, floatDoku(uzak)); tak(this.u.uDY, dokuYakin); tak(this.u.uDU, dokuUzak); tak(this.u.uEY, egimDokusu(this.cizer, ortak.uYakin.value, yakin, YAKIN)); tak(this.u.uEU, egimDokusu(this.cizer, ortak.uUzak.value, uzak, UZAK));
    ortak.uUO.value.set(dunya.ox, dunya.oz); let a = 1e9, b = -1e9, c = -1e9; for (const h of uzak.d) { if (h < a) a = h; if (h > b) b = h; } for (const h of yakin.d) { if (h > c) c = h; if (h < a) a = h; }
    ortak.uTepe.value = c + 1; this.alt = a - 700; this.ust = b + 50; this.sonGunes.set(0, 0, 0); this.bant = -1;
    tak(this.u.uYer, yerDokusu(this.cizer)); const z = ZEMIN[dunya.id] || ZEMIN.taurus;
    for (const [u, k] of [['uToz', 'toz'], ['uZemin', 'zemin'], ['uKaya', 'kaya']]) this.u[u].value.setRGB(...z[k]);
    this.u.uTur.value.set(...z.turuncu); this.u.uOran.value.set(z.cakil, z.ton);
  }
  // Tepelerin araziye düşen gölgesi: güneşe doğru ışın yürütme, yakın alandan sonra uzak haritada sürer.
  // Güneş yavaş ilerlerken harita bant bant arka hedefe çizilir, bitince öndekiyle yer değiştirir; tek karede takılma olmaz.
  golgeKur() {
    this.sonGunes = new T.Vector3(); this.bant = -1; this.gu = { uYakin: ortak.uYakin, uUzak: ortak.uUzak, uUO: ortak.uUO, uG: { value: new T.Vector3() }, uUst: { value: 0 } };
    this.gs = gecis(this.gu, `uniform highp sampler2D uYakin,uUzak;uniform vec2 uUO;uniform vec3 uG;uniform float uUst;${NOKTA}
     float U(vec2 p){ivec2 n=textureSize(uUzak,0)-1;vec2 g=((p-uUO)/${UZAK}.+.5)*float(n.x);ivec2 c=ivec2(floor(g));vec2 f=fract(g);
      #define F(a,b) texelFetch(uUzak,clamp(c+ivec2(a,b),ivec2(0),n),0).r
      return mix(mix(F(0,0),F(1,0),f.x),mix(F(0,1),F(1,1),f.x),f.y);}
     void main(){vec2 p=(u-.5)*${YAKIN}.;float y=H(p)+.25,t=4.,s=1.;bool ic=true;
      for(int i=0;i<130;i++){vec3 q=vec3(p.x,y,p.y)+uG*t;if(ic&&max(abs(q.x),abs(q.z))>${YAKIN / 2}.)ic=false;if(q.y>uUst||t>36000.)break;
       float h=ic?H(q.xz):U(q.xz)-20.;s=min(s,.5+(q.y-h)/(t*.0095+.35));if(s<0.)break;t+=max(1.6,t*(ic?.05:.10));}
      s=clamp(s,0.,1.);gl_FragColor=vec4(vec3(s*s*(3.-2.*s)),1.);}`); this.golgeBoy();
  }
  golgeBoy() {
    const n = Arazi.kalite > 0 ? 2048 : 1024; if (this.hedef?.width === n) return; this.hedef?.dispose(); this.arka?.dispose();
    [this.hedef, this.arka] = [0, 1].map(() => new T.WebGLRenderTarget(n, n, { depthBuffer: false, anisotropy: 4 })); ortak.uGolge.value = this.hedef.texture; this.sonGunes.set(0, 0, 0); this.bant = -1;
  }
  golgeGuncelle() {
    const g = ortak.uGunes.value, B = 16, c = this.cizer; ortak.uGolgeVar.value = g.y > 0 ? 1 : 0; if (g.y <= 0) return;
    const fark = this.sonGunes.lengthSq() ? this.sonGunes.angleTo(g) : 9, hemen = fark > .03;
    if (this.bant < 0 || hemen) { if (fark < .002) return; this.sonGunes.copy(g); this.gu.uG.value.copy(g); this.gu.uUst.value = Math.max(this.ust, ortak.uTepe.value); this.bant = 0; }
    const h = this.arka, y = h.width / B; h.scissorTest = !hemen; if (!hemen) h.scissor.set(0, this.bant * y, h.width, y);
    const oto = c.autoClear; c.autoClear = false; ciz(c, this.gs, h); c.autoClear = oto;
    if (!hemen && ++this.bant < B) return; this.bant = -1; [this.hedef, this.arka] = [h, this.hedef]; ortak.uGolge.value = h.texture;
  }
  // p: kameranın dünyadaki yeri (VR'da kam gövdeye bağlıdır, kendi yeri yereldir). genis: görüş konisini genişletir; VR'da koni bir önceki karenindir, kafa arada döner.
  guncelle(kam, zemin, p = kam.position, genis = 1) {
    const yuk = Math.max(0, p.y - zemin), kx = p.x, kz = p.z; this.u.uKam.value.set(kx, yuk, kz);
    this.mat.copy(kam.projectionMatrix); if (genis !== 1) { const e = this.mat.elements; e[0] /= genis; e[5] /= genis; }
    this.frustum.setFromProjectionMatrix(this.mat.multiply(kam.matrixWorldInverse));
    const a = this.kare.array; let n = 0;
    const gez = (x, z, s) => {
      if (x > dunya.ox + UZAK / 2 || x + s < dunya.ox - UZAK / 2 || z > dunya.oz + UZAK / 2 || z + s < dunya.oz - UZAK / 2) return;
      this.kutu.min.set(x, this.alt, z); this.kutu.max.set(x + s, this.ust, z + s);
      if (!this.frustum.intersectsBox(this.kutu)) return;
      const dx = Math.max(x - kx, 0, kx - x - s), dz = Math.max(z - kz, 0, kz - z - s);
      if (s > EN_KUCUK && Math.hypot(dx, dz, yuk) < K * s) { const y = s / 2; gez(x, z, y); gez(x + y, z, y); gez(x, z + y, y); gez(x + y, z + y, y); return; }
      if (n < AZAMI) { a[n * 3] = x; a[n * 3 + 1] = z; a[n * 3 + 2] = s; n++; }
    };
    gez(-KOK / 2, -KOK / 2, KOK); this.g.instanceCount = n; this.kare.needsUpdate = true; this.golgeGuncelle();
  }
}

