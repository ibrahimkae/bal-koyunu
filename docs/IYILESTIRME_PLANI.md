# Büyük Lokma — Oynanış ve Ürün İyileştirme Planı

> **Tasarım güncellemesi:** Bölüm sonu sonuç ekranı yaklaşımı kaldırıldı. Güncel kesintisiz koşu mimarisi ve araştırma notları için [`KESINTISIZ_KOSU_TASARIMI.md`](./KESINTISIZ_KOSU_TASARIMI.md) belgesine bakın.

## İnceleme özeti

İlk teknik/ürün incelemesinde aşağıdaki ana sorunlar tespit edildi:

1. **Bölüm akışı kırık:** Normal bölüm hedefi tamamlandığında sonuç ekranı açılmadan motor içinde sonraki bölüme geçiliyordu.
2. **Kilit sistemi hatalı:** `0 yıldız` kaydı tamamlanmış bölüm kabul edildiği için Bölüm 2 erkenden açılıyordu.
3. **Yıldız dengesi ulaşılamazdı:** Bölüm hedef skora ulaşır ulaşmaz bittiği hâlde 2–3 yıldız daha yüksek skor istiyordu.
4. **State/ödül tutarsızlığı:** Oyun motoru React state nesnesini doğrudan değiştiriyor; boss ve inci ödülleri iki kez yazılabiliyor, ardışık ödüller eski kayıtla ezilebiliyordu.
5. **Tüketilebilirler sınırsızdı:** Başlangıç boost/kalkan/mıknatıs kullanıldığı hâlde envanterden eksilmiyordu.
6. **Sonsuz mod gerçek sonsuz mod değildi:** Bölüm 999; çok yüksek hedefli, süreli normal bölüm gibi üretiliyordu.
7. **Dash yeteneği eksikti:** Çift Dash seçeneği iki şarj verse de motor şarjları kullanmıyordu.
8. **Dünya fiziği hatası:** Tehlikeler dünya boyutu yerine canvas sınırında sektirildiği için görünür alanda titreyebiliyordu.
9. **Ana menü bilgi mimarisi zayıftı:** “Başla” her zaman Bölüm 1'i açıyor; görevler erişilemiyor; yalnız ikon kullanan alt menü ve uzun ekran düzeni yön bulmayı zorlaştırıyordu.
10. **Mobil çerçeve sorunu:** Telefon çerçevesi gerçek mobil ekranda da alan kaybettiriyordu.

## Uygulama planı

### Faz 1 — Kritik oyun döngüsü ve kayıt güvenliği ✅

- [x] Her bölüm sonunda deterministik sonuç ekranı
- [x] Sonraki bölümün yalnız gerçek tamamlama (`yıldız > 0`) ile açılması
- [x] Bölge yıldız kapılarının sonraki butonunda da uygulanması
- [x] Fonksiyonel ve atomik kayıt güncellemeleri
- [x] Yüksek skor, toplam süre ve görev ilerlemesi kaydı
- [x] İnci/boss ödüllerindeki çift yazımın kaldırılması
- [x] Tüketilebilirlerin gerçekten harcanması

### Faz 2 — Oynanış dengesi ve geri bildirim ✅

- [x] 120 bölüm için bölge bazlı skor/süre/çöp eğrisi
- [x] Her iki bölümde Tier kazandıran başlangıç formülünün düzeltilmesi
- [x] Erken oyunda daha güvenli av/yırtıcı oranı
- [x] Süre ve hasarsızlık temelli erişilebilir 1–3 yıldız sistemi
- [x] Gerçek şarj kullanan Çift Dash
- [x] 20 saniyelik Süper Mıknatıs davranışı
- [x] Dünya koordinatlarında doğru tehlike sınırları
- [x] İlk bölüm kontrol ipucu ve daha okunaklı HUD
- [x] Süresiz, tek canlı Sonsuz Dalış ve ayrı rekor kaydı

### Faz 3 — Ana sayfa ve bölüm haritası ✅

- [x] “Sıradaki dalış”, kampanya ilerlemesi ve bölge bilgisi
- [x] Bölüm 1 yerine önerilen açık bölümden devam
- [x] Görevler için görünür menü ve ödül rozeti
- [x] Etiketli Harita / Garaj / Güçler / Market / Görev navigasyonu
- [x] Daha kompakt, kaydırılabilir ve safe-area uyumlu mobil düzen
- [x] Haritanın önerilen bölgeden açılması
- [x] Tamamlanan / sıradaki / kilitli bölüm ayrımı
- [x] Sonsuz mod rekorunun haritada gösterilmesi

### Faz 4 — Sonraki iterasyon (önerilen)

- [ ] İlk 5 bölüm için kısa, olay bazlı öğretici akış
- [ ] Her bölgeye gerçekten farklı hedef tipleri (skor, hayatta kalma, av zinciri, boss)
- [ ] Henüz yalnız konfigürasyonda bulunan tehlikelerin özgün davranışları (vatoz, hayalet ağ, kirlilik, anglerfish)
- [ ] Koşullu karakter açma şartlarının fiyat sistemine bağlanması
- [ ] Oyun dengesi için telemetri: ölüm nedeni, bölüm süresi, yıldız dağılımı
- [ ] GameEngine'i sistemlere ayırma ve otomatik birim testleri
- [ ] Gerçek reklam/ödül sağlayıcısı yoksa sonuç ekranındaki “reklam izle” simülasyonunun ürün kararına göre kaldırılması

## Kabul kriterleri

- Bölüm 1 tamamlanmadan Bölüm 2 seçilemez.
- Normal bölüm hedefleri tamamlanınca oyun durur ve sonuç ekranı açılır.
- “Sonraki” yalnız gerçekten açık bir bölüme gider.
- Ana menü en son mantıklı hedef bölümü önerir.
- Kazanılan Pul/İnci bir kez eklenir; oturum içindeki ardışık state güncellemeleri birbirini ezmez.
- Tüketilebilir eşya kullanıldığında adet bir azalır.
- Sonsuz modda süre dolmaz ve ölüm skoru rekora yazılır.
- TypeScript kontrolü ve production build hatasız tamamlanır.
