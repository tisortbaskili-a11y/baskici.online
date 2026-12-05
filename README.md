# Baskılı Tshirt — Premium V3

## Paket içeriği
- `index.html` — ana sayfa ve içerikler
- `style.css` — responsive premium arayüz
- `app.js` — Three.js 3D editör, dinamik kumaş tepkisi, logo mockup yerleşimi
- `assets/` — Baskılı Tshirt logosu ve kullanıcının WhatsApp katalog ekran görüntülerinden kırpılmış ürün görselleri

## WhatsApp hatları
- Ana sipariş hattı: +90 501 021 53 32 (`wa.me/905010215332`)
- İkinci iletişim hattı: +90 552 266 54 45 (`wa.me/905522665545`)
- Katalogdaki tüm “Sipariş ver” butonları birinci hatta ürünün adıyla hazır mesaj açar.
- Instagram yalnızca alternatif iletişim olarak kullanılır: `@baskici06`

## 3D tişört
Kumaş dokulu gerçekçi beyaz crew-neck tişört GLB modeli kullanılır:
https://mint.gg/free-3d-models/white-crew-neck-t-shirt
Kaynak sayfa modelin 19.440 üçgen, tek mesh, üç texture içeren statik GLB olduğunu ve CC0 1.0 lisansıyla ticari kullanım için açıklandığını belirtir.

3D editörde:
- Kamera sürüklenerek 360 derece döndürülür.
- Dönüş açısal hızına göre mesh üzerinde shader tabanlı hafif kumaş dalgalanma tepkisi oluşur.
- PNG/JPG/WEBP logo veya tasarım decal/mockup olarak tişört yüzeyine yerleştirilir.
- “Logoyu Taşı” modu açılınca tasarım, modelin görünen yüzeyi üzerinde parmak/fare ile sürüklenebilir.
- Ön/arka/sol kol/sağ kol kamera görünümleri bulunur.
- Renk seçimi, yazı ekleme, baskı genişliği ve örnek fiyat kademesi bulunur.

Önemli teknik açıklama: Kaynak GLB statik mesh ve iskelet/animasyon klipleri içermez. Kumaşın dönüş hızına verdiği hareket, gerçek kumaş fiziği değil, shader tabanlı görsel yüzey deformasyonu/tepkisidir. Daha ileri fiziksel kumaş simülasyonu ve baskı üretim çıktısı için rigged garment/cloth solver ve baskı UV workflow'u gerekir.

## GitHub yükleme
ZIP'i açın ve içeriğin tamamını (index.html, style.css, app.js ve `assets` klasörü) deponun köküne yükleyin. `assets` klasörünü kendi klasör adıyla koruyun. `Commit changes` sonrası Vercel otomatik dağıtım başlatır.

## Dış bağımlılıklar
Three.js ve eklentileri import map ile jsDelivr CDN'den, GLB modeli Mint CDN'den ve fontlar Google Fonts'tan yüklenir. İlk açılışta internet bağlantısı gerekir.


## Telefonda kolay yükleme
Ürün katalogları ve logo `index.html` dosyasına gömülüdür. GitHub'a yüklerken `assets` klasörünü ayrıca seçmeniz gerekmez. Yalnızca `index.html`, `style.css`, `app.js` ve README dosyaları yeterlidir.


## Çoklu mockup katmanları
Her yeni PNG/JPG/WEBP yüklemesi ayrı bir baskı katmanı oluşturur. Böylece göğüste bir logo, sırtta başka bir görsel ve farklı bir yüzeyde ek tasarım kullanılabilir. “Logoyu Taşı” modunda seçili katmanı kumaş yüzeyinde sürükleyin; kamera görünümünü Ön/Arka/Sol kol/Sağ kol düğmeleriyle değiştirin. “Sil” yalnızca seçili son katmanı kaldırır.
