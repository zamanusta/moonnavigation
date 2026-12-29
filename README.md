# Ay gezintisi

Tarayıcıda çalışan 3B Ay gezintisi: https://moon.acikbilim.com

Tasarlayan ve geliştiren [Tevfik Uyar](https://tevfikuyar.com): fikir ve kurgu, gerçek arazi verisi, sürüş ve yürüyüş, arayüz ve yayın.

Apollo 17’nin ay arabası (LRV), Taurus-Littrow Vadisi’nin yörüngeden ölçülmüş 10 × 10 km’lik arazisinde sürülür. Derleme adımı yok, bağımlılık yalnızca `lib/` içindeki three.js. Kardeş proje: [Mars gezintisi](https://mars.acikbilim.com).

## Çalıştırma

```bash
python3 -m http.server 8000   # http://localhost:8000
```

`index.html` dosyasını çift tıklayarak açmak çalışmaz (tarayıcı `file://` üzerinden veri okutmaz). Yayın `Dockerfile` ile yapılır (nginx, 80 portu); `main` dalına her gönderim Coolify üzerinden siteye çıkar.

## VR (Meta Quest)

Quest Tarayıcısında siteyi açın, **VR’da oyna**’ya basın (oyun sırasında sağ üstteki **VR** düğmesi de var). Düğmeler ve Ayarlar’daki VR bölümü yalnızca tarayıcı VR oturumu açabiliyorsa görünür. Kumanda gerekir; el izleme desteklenmez.

| Kumanda | Ne |
|---|---|
| Sol çubuk, sağ tetik | Sür, yürü (bakılan yöne); sol tetik geri |
| Kavrama | Hızlan, koş |
| A | Fren, yürürken zıpla |
| B | Araçtan in, araca bin |
| X, Y | Kamera (takip, arabanın içi, tekerlek), farlar |
| Sağ çubuk | 30° dön; basınca keşfedilmemiş en yakın noktaya ışınlan |
| Sol çubuğa bas | Durmuş aracı düzelt |

Rahatlık için ufuk hep düzdür (gövde yalnızca araçla birlikte döner, eğimi izlemez), dönüş adımlıdır, hızlanınca görüş kenarlardan kararır (Ayarlar’dan kapatılabilir). Odada yürümek de yürütür. Göstergeler aşağıda bir pano, ipuçları ve keşif kartları ufkun biraz üstünde bir panodur; ikisi de bakışı gecikmeyle izler. Gözlükte görüntü kalitesi hafif düzeye iner (son işlem yok, doğrudan göz arabelleğine çizilir), VR’dan çıkınca eski düzeye döner.

Gözlükte denemek: Quest geliştirici kipinde ve USB ile bağlıyken

```bash
python3 -m http.server 8000
adb reverse tcp:8000 tcp:8000   # gözlükteki localhost:8000 bu bilgisayara gider; localhost güvenli sayılır, WebXR açılır
```

sonra Quest Tarayıcısında `http://localhost:8000` açılır. Aynı ağdan `http://<IP>:8000` çalışmaz: WebXR HTTPS ister. Masaüstünde Chrome’un konsolu için `chrome://inspect/#devices`.

## Dosyalar

| Dosya | Ne |
|---|---|
| `js/oyun.js` | Ana döngü, girdi, kameralar, yürüyüş, göstergeler, harita, keşif |
| `js/bolgeler.js` | Bölgeler ve keşif noktaları |
| `js/modeller.js`, `js/araclar/` | Araçların ölçüleri ve ayrıntılı modelleri, astronotlar, ortak malzemeler |
| `js/nesneler.js` | İniş aracı, bayrak, deney istasyonu, duraklardaki büyük kayalar |
| `js/gezgin.js` | Süspansiyon, sürüş fiziği (1,62 m/s²), tekerlek izleri |
| `js/arazi.js` | Arazi çizimi (CDLOD), zemin gölgelendiricisi, tepe gölgeleri |
| `js/kayalar.js` | Taşlar, ayrıntı düzeyleri, çarpma |
| `js/gok.js` | Güneş, Dünya ve evresi, yıldızlar, gündüz ve Dünya ışığı |
| `js/toz.js` | Havasız ortamda parabol çizen toz |
| `js/ses.js`, `js/son.js` | Üretilmiş sesler; temas gölgesi, parıltı, renk |
| `js/vr.js` | VR (WebXR, Meta Quest): oturum, kumandalar, gövde, gösterge panoları, hız gölgesi. Oyuna bağlanışı `oyun.js` içinde (`kameraVR`, `vrTuslar`) |
| `js/veri.js` | 16 bit PNG okuyucu, yükseklik fonksiyonu |
| `veri/taurus/` | Arazi, görüntü ve mürettebatın izlediği yol (`rota.json`) |
| `araclar/bolge_uret.py` | Araziyi kaynağından yeniden üreten betik |

Koordinatlar metredir: +x doğu, +z güney, orijin bölgenin merkezi (`veri/<bölge>/meta.json`). Yükseklikler abartısızdır. `window.ay` konsoldan her şeye erişim verir (`ay.isinlan(ay.NOKTALAR[4])` gibi). İlerleme `localStorage` içinde `ay-gezinti-1` anahtarında tutulur.

## Veri kaynakları

- **Sürüş alanı:** LROC NAC 1,5 m yükseklik modeli, 50 cm görüntü mozaiği, denetim noktaları ve rota. Haase ve ark., [Coordinates and Maps of the Apollo 17 Landing Site](https://doi.org/10.1029/2018EA000408), Earth and Space Science, 2019. Yükseklik 3,3 m’ye indirgendi.
- **Çevre:** LRO LOLA ve Kaguya birleşik yükseklik modeli; LROC WAC küresel mozaiği, 100 m (USGS Astrogeology).
- **Dünya:** NASA Blue Marble. Bulutlar üretilmiştir.

Birkaç metreden küçük kraterler, taşlar, yıldızların yerleri ve sesler temsilîdir.

## Teşekkür

[Navid Mirzaaghazadeh](https://github.com/mirzaaghazadeh): VR (Meta Quest) desteğini Mars gezintisi için geliştirdi; burada da kullanılıyor.

Yüzey ve taşları çizen kodun temeli Mars gezintisi’nden uyarlandı; o kodda [Melih Karakelle](https://github.com/melihkarakelle)’nin de emeği var.
