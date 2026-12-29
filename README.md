# Ay gezintisi

Tarayıcıda çalışan 3B Ay gezintisi: https://moon.acikbilim.com

Tasarlayan ve geliştiren [Tevfik Uyar](https://tevfikuyar.com): fikir ve kurgu, gerçek arazi verisi, sürüş ve yürüyüş, arayüz ve yayın.

Apollo 17’nin ay arabası (LRV), Taurus-Littrow Vadisi’nin yörüngeden ölçülmüş 10 × 10 km’lik arazisinde sürülür. Derleme adımı yok, bağımlılık yalnızca `lib/` içindeki three.js. Kardeş proje: [Mars gezintisi](https://mars.acikbilim.com).

## Çalıştırma

```bash
python3 -m http.server 8000   # http://localhost:8000
```

`index.html` dosyasını çift tıklayarak açmak çalışmaz (tarayıcı `file://` üzerinden veri okutmaz). Yayın `Dockerfile` ile yapılır (nginx, 80 portu); `main` dalına her gönderim Coolify üzerinden siteye çıkar.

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

[Melih Karakelle](https://github.com/melihkarakelle): Mars gezintisi için hazırladığı zemin dokusu, taş düzeni, malzemeler, temas gölgesi ve renk işleme burada da kullanılıyor.
