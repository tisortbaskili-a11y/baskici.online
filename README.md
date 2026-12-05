# Baskılı Tshirt — Premium V4

## Paket dosyaları
- `index.html` — ana sayfa, ürün katalog galerileri, logo ve katalog fotoğrafları (gömülü)
- `style.css` — antrasit premium tasarım ve mobil uyumluluk
- `app.js` — Three.js prosedürel 3D tişört modeli ve tasarım stüdyosu
- `README.md` — bu kurulum dosyası

## GitHub'a telefondan yükleme
1. ZIP dosyasını telefonunuzda çıkartın.
2. GitHub deposu `baskici.online` içindeki kök klasörde **Upload files** seçin.
3. `index.html`, `style.css` ve `app.js` dosyalarını seçin. Mevcut dosyaların üzerine yazın.
4. `README.md` dosyasını da isterseniz ekleyin.
5. **Commit changes** ile kaydedin. Vercel bağlı depodan otomatik dağıtım başlatacaktır.

Ürün görselleri ve logo `index.html` dosyasına gömülüdür. `assets` klasörünü ayrıca yüklemek gerekmez.

## WhatsApp ve sosyal medya
- Birincil sipariş hattı: **+90 501 021 53 32** — `https://wa.me/905010215332`
- İkinci hat: **+90 552 266 54 45** — `https://wa.me/905522665545`
- Katalogdaki bütün **Sipariş ver** butonları birinci hatta ürün adı ve hazır mesajla yönlenir.
- Instagram: **@baskici06**

## Adres ve harita
**Zübeyde Hanım, Kazım Karabekir Cd., 06070 Altındağ / Ankara, Türkiye**

Google Maps bağlantısı: https://maps.app.goo.gl/hc2qJz2JVY9k9vz46

## Ürün katalogları
Gönderdiğiniz WhatsApp Business katalog ekran görüntülerinden standart ürün slaytları üretildi. Her ürün kartına tıklanınca oklarla veya telefonda yana kaydırarak renk/model galerisi açılır.
- Sıfır yaka tişört: **9 renk** — Sarı, Beyaz, Turkuaz, Turuncu, Gri, Lacivert, Kırmızı, Siyah, Mavi.
- Polo yaka: katalogda görünen 14 varyant.
- Softshell polar: Füme, Saks Mavi, Siyah, Lacivert, Kırmızı.
- Polar bere: Siyah, Füme, Lacivert.
- İkaz yeleği: Sarı, Mavi, Turuncu.
- Şapka: katalogdaki 15 renk ve iki renkli kombinasyon.
- Pamuk şapka: katalogdaki 10 renk.

Fiyatlar ve minimum sipariş adetleri kullanıcının paylaştığı katalog ekran görüntülerinden aktarılmıştır. Softshell polar katalog ekranında hem 550 TL hem 600 TL göründüğü için 550–600 TL aralığı olarak gösterilir.

## 3D tasarım stüdyosu
Tişört GLB bağlantısına veya üçüncü taraf ürün modeli dosyasına bağımlı değildir. Tişört gövdesi, kollar, yaka, manşet ve dikişler Three.js ile tarayıcı içinde oluşturulur.
- 360 derece kamera ve ön/arka/sol kol/sağ kol görünümü.
- Dönüş hızına tepki veren shader tabanlı kumaş dalgalanması.
- Görsel yükleme ve her görseli ayrı mockup/baskı katmanı olarak ekleme.
- Aktif baskı katmanını kumaşın görünen yüzeyinde sürükleyerek yeniden konumlandırma.
- Her katmanı ayrı seçme ve silme.
- Yazı ekleme; font ailesi, kalınlık, renk, punto ve italik ayarları.
- Baskı genişliği ve açısını ayarlama.
- Ölçü büyüdükçe örnek birim fiyatın güncellenmesi.
- Tasarım özetiyle birincil WhatsApp sipariş hattına geçiş.

**Teknik sınır:** Kumaş hareketi gerçek zamanlı shader deformasyonudur; tam fiziksel kumaş simülasyonu değildir. 3D stüdyo Three.js'i jsDelivr CDN'den yükler; bu nedenle 3D editörü açmak için güncel bir tarayıcı ve internet bağlantısı gerekir. Ürün kataloğu ve WhatsApp sipariş bağlantıları 3D CDN yüklemesinden bağımsızdır. Tasarım önizlemesi üretim için gerekli yüksek çözünürlüklü baskı dosyasının ve gerçek sipariş/ödeme entegrasyonunun yerine geçmez.
