"""Taurus-Littrow Vadisi'nin arazisini açık arşivlerden üretir ve oyunun okuduğu dosyalara çevirir.
Kullanım: python bolge_uret.py <indirilenler klasörü> <çıktı klasörü>
Yakın 10 km: LROC NAC 1,5 m yükseklik ve 50 cm görüntü mozaiği (Haase ve ark. 2019, USGS Astrogeology dağıtımı).
Çevre 74 km: LOLA + Kaguya ortak yükseklik haritası (512 piksel/derece) ve LROC WAC mozaiği.
Klasörde APOLLO17_DTM_150CM.TIFF ve APOLLO17_ORTHOMOSAIC_50CM.TIFF bulunmalı; adresleri:
https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Apollo17/"""
import sys,os,math,json,numpy as np,rasterio
from rasterio.windows import Window
from rasterio.enums import Resampling
from scipy.ndimage import map_coordinates as mc,gaussian_filter as gf,distance_transform_edt as edt
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY='6',GDAL_HTTP_RETRY_DELAY='1')
R=1737400;L0=30.7;MX,MY=112,612370      # izdüşüm: enine Mercator, orta boylam 30,7; pencerenin merkezi (m)
SZ=10240;N=3073;S=74000;FN=1025;TN=4096
M='/vsicurl/https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/'
def cografi(e,n):
    D=n/R;x=e/R;return np.degrees(np.arcsin(np.sin(D)/np.cosh(x))),L0+np.degrees(np.arctan2(np.sinh(x),np.cos(D)))
def yerel(yol,xs,ys,adim,bos):
    """GeoTIFF'in, izdüşüm düzleminde xs doğu / ys kuzey noktalarındaki değeri"""
    d=rasterio.open(yol);t=d.transform;f=max(1,int(adim/t.a+.01));c0=int((xs.min()-t.c)/t.a)-3*f;r0=int((t.f-ys.max())/t.a)-3*f;w=int((xs.max()-xs.min())/t.a)+6*f;h=int((ys.max()-ys.min())/t.a)+6*f
    a=d.read(1,window=Window(c0,r0,w//f*f,h//f*f),boundless=True,fill_value=bos,out_shape=(h//f,w//f),resampling=Resampling.average).astype('float32');b=a<-1e30 if bos<0 else a<=1;a[b]=np.nan
    r=((t.f-ys)/t.a-r0)/f-.5;c=((xs-t.c)/t.a-c0)/f-.5;C,Rr=np.meshgrid(c,r);return mc(a,[Rr,C],order=1,cval=np.nan)
def uzaktan(yol,xs,ys,adim):
    c=sys.argv[1]+'/onbellek-'+os.path.basename(yol)+'.npy'      # ağdan bir kez okunur
    if os.path.exists(c):return np.load(c)
    a=uzaktan_oku(yol,xs,ys,adim);np.save(c,a);return a
def uzaktan_oku(yol,xs,ys,adim):
    X,Y=np.meshgrid(xs,ys);la,lo=cografi(X,Y);d=rasterio.open(M+yol);t=d.transform;K=math.radians(1)*R
    print(yol,d.shape,'ölçek',d.scales[0],flush=True);l0=d.crs.to_dict().get('lon_0',0) or 0;x=((lo-l0+180)%360-180)*K;y=la*K
    c=(x-t.c)/t.a;r=(y-t.f)/t.e;c0,r0=int(c.min())-4,int(r.min())-4;w,h=int(c.max())+4-c0,int(r.max())+4-r0;f=max(1,int(adim/t.a))
    a=d.read(1,window=Window(c0,r0,w,h),out_shape=(h//f,w//f),resampling=Resampling.average).astype('float32')*d.scales[0]+d.offsets[0];return mc(a,[(r-r0)/h*(h//f)-.5,(c-c0)/w*(w//f)-.5],order=1,mode='nearest')
def doldur(a):
    b=np.isnan(a);return a[tuple(edt(b,return_distances=False,return_indices=True))] if b.any() else a
def kaydet(a,p,q):
    lo=float(np.floor(a.min()));Image.fromarray(np.round((a-lo)/q).astype('uint16')).save(p,optimize=True);return dict(min=lo,adim=q)
def ton(a,mu,sd,k):return np.clip(128+(a-mu)/sd*k,2,253).astype('uint8')
def renk(lo,yuk,c,k,gen):
    """Eğimle açıklanan parlaklık (çekim anındaki güneş) çıkarılır, kalan yüzeyin kendi rengidir."""
    gy,gx=np.gradient(gf(yuk,2),c);K2=np.meshgrid(k,k,indexing='ij');gx,gy=(mc(a,K2,order=1) for a in(gx,gy))
    gx,gy=np.clip(gx,-.5,.5),np.clip(gy,-.5,.5);A=np.stack([gx,gy,np.ones_like(gx)],-1).reshape(-1,3);y=lo.reshape(-1);ok=y>np.median(y)-1;kt=np.linalg.lstsq(A[ok][::53],y[ok][::53],rcond=None)[0]
    r=lo-(A@kt).reshape(lo.shape);print('eğim katsayıları',kt.round(2),'sapma',lo.std(),'->',r.std(),flush=True);r=np.clip(r-np.median(r),-.6,.9);r-=gf(r,gen)*.3;return r-r.mean()
if __name__=='__main__':
    G,O=sys.argv[1:3];os.makedirs(O,exist_ok=True)
    g=(np.arange(N)/(N-1)-.5)*SZ;gt=((np.arange(TN)+.5)/TN-.5)*SZ;fx=(np.arange(FN)/(FN-1)-.5)*S;ft=((np.arange(1024)+.5)/1024-.5)*S
    near=yerel(G+'/APOLLO17_DTM_150CM.TIFF',MX+g,MY-g,3,-1e32);print('yakın',near.shape,'boş',np.isnan(near).mean(),np.nanmin(near),np.nanmax(near),flush=True);near=doldur(near)
    # Kaynak haritada iki model çiftinin birleştiği dikey şerit gürültülü: yalnızca orada küçük titreşim süzülür
    hp=near-gf(near,1.2);sut=gf(np.median(np.abs(hp),0),4);w=np.clip(sut/np.median(sut)-1.5,0,1);w=gf(w,3)[None,:];print('gürültülü sütun',(w>.5).sum(),'x',g[(w[0]>.5)][[0,-1]] if (w>.5).any() else '',sut.max()/np.median(sut));near=near*(1-w)+gf(near,2.4)*w
    far=uzaktan('LolaKaguya_Topo/Lunar_LRO_LOLAKaguya_DEMmerge_60N60S_512ppd.tif',MX+fx,MY-fx,59)
    i=g/S*(FN-1)+(FN-1)/2;q=mc(far,np.meshgrid(i,i,indexing='ij'),order=1);fark=near-q;df=float(np.median(fark));far+=df;print('LOLA farkı %.1f, sapma %.1f'%(df,fark.std()),'uzak',far.min(),far.max(),flush=True)
    # Yakın pencerenin dışında kalan fark, uzaklaştıkça sönerek çevreye yayılır; geçişte basamak kalmaz
    fk=fark-df;Y,X=np.meshgrid(fx,fx,indexing='ij');u=np.hypot(np.maximum(abs(X)-SZ/2,0),np.maximum(abs(Y)-SZ/2,0));j=lambda a:np.clip(a/SZ+.5,0,1)*(N-1)
    far+=gf(mc(gf(fk,8),[j(Y),j(X)],order=1)*np.exp(-u/1500),.6)
    o=yerel(G+'/APOLLO17_ORTHOMOSAIC_50CM.TIFF',MX+gt,MY-gt,2.5,0);print('görüntü boş',np.isnan(o).mean(),flush=True);o=doldur(o)
    # Görüntüdeki tepe gölgeleri ve yamaç parlaklığı günün saatine bağlıdır; oyunda ışığı güneş verir. Geniş ölçekli parlaklık bu yüzden kısılır.
    t=renk(np.log(o+8),near,SZ/(N-1),(gt/SZ+.5)*(N-1),45);sd=t.std()
    w=uzaktan('Lunar_LRO_LROC-WAC_Mosaic_global_100m_June2013.tif',MX+ft,MY-ft,70);tw=renk(np.log(w+8),far,S/(FN-1),(ft/S+.5)*(FN-1),60)
    la,lo_=cografi(MX,MY)
    m=dict(yakin=dict(boy=SZ,n=N,**kaydet(near,O+'/yukseklik-yakin.png',.05)),uzak=dict(boy=S,n=FN,dogu=0,guney=0,**kaydet(far,O+'/yukseklik-uzak.png',.1)),konum=dict(enlem=float(la),boylam=float(lo_)))
    Image.fromarray(ton(t,0,sd,30)).save(O+'/doku-yakin.jpg',quality=80);Image.fromarray(ton(tw,tw.mean(),tw.std(),22)).save(O+'/doku-uzak.jpg',quality=84)
    m['bayt']=sum(os.path.getsize(f'{O}/{x}') for x in os.listdir(O) if x[-3:] in('png','jpg'));json.dump(m,open(O+'/meta.json','w'),indent=1);print(m)
    if len(sys.argv)>3:
        gy,gx=np.gradient(near,SZ/(N-1));s=np.clip(130+(gx-gy*.3)*250,0,255);gy,gx=np.gradient(far,72);s2=np.clip(130+(gx-gy*.3)*300,0,255)
        k=lambda a:np.asarray(Image.fromarray(a.astype('uint8')).resize((1024,1024)));Image.fromarray(np.vstack([np.hstack([k(s),k(ton(t,0,sd,30))]),np.hstack([k(s2),k(ton(tw,tw.mean(),tw.std(),22))])])).save(sys.argv[3])
