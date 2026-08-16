# Büyük Lokma — Kesintisiz Besin Zinciri Tasarımı

## Ürün yönü

Büyük Lokma artık ayrı ayrı sonuç ekranı veren kısa bölümler yerine tek bir kesintisiz koşu olarak tasarlanır:

1. Küçük balıkları ye.
2. Görsel olarak büyü.
3. Daha önce tehlike olan balıkları avlayabilir hâle gel.
4. Etap ve bölge geçişlerinde oyun durmasın.
5. İlk iki ölümde aynı konum, boy, skor, etap ve yeteneklerle devam et.
6. Üçüncü ölümde koşuyu kapat ve Etap 1'den yeni koşu başlat.

Bu yapı Feeding Frenzy'nin kolay anlaşılan “küçüğü ye, büyükten kaç” temelinden ilham alır; fakat özgün Türk balıkları, açık dünya kamerası, karakterler, çizimler, ekonomi ve içerik kullanır. Referans oyunun adı, karakterleri, görselleri veya sesleri kopyalanmaz.

## Araştırmadan çıkarılan tasarım ilkeleri

İncelenen kaynaklar:

- https://en.wikipedia.org/wiki/Feeding_Frenzy_(video_game)
- https://realarcadeapedia.fandom.com/wiki/Feeding_Frenzy
- https://thegamehoard.com/2020/03/10/feeding-frenzy-xbox-360/

Ortak mekanik bulgular:

- Temel karar her an okunabilmelidir: oyuncudan küçük olan av, büyük olan tehdittir.
- Büyüme göstergesi yalnız sayısal ilerleme değil, hangi balıkların artık yenebildiğini de anlatmalıdır.
- Hızlı arka arkaya beslenme Frenzy ve Double Frenzy skor durumlarını açar; beslenme kesilince gösterge düşer.
- Mouse/touch hedef takibi ve kısa hız patlaması ana kontrollerdir.
- Büyük avcılar, denizanası, mayın benzeri tehlikeler ve şişen balon balığı ekrandaki karar çeşitliliğini artırır.
- Tehlikeler kademeli tanıtılmalı; aynı anda her sistemi oyuncunun üzerine atmamak gerekir.
- Tür ve arka plan değişimi, aynı çekirdek döngünün görsel olarak bayatlamasını önler.

## Uygulanan sistemler

### 1. Boya dayalı besin zinciri

Tier etiketi yerine gerçek çizim boyu karar verir:

- `NPC boyu <= oyuncu boyu × 0.92`: yenilebilir.
- `oyuncu × 0.92 < NPC < oyuncu × 1.08`: nötr; çarpışınca iki balık ayrılır.
- `NPC boyu >= oyuncu boyu × 1.08`: ölümcül avcı.

HUD son üç yenilebilir türü “Menü” satırında gösterir. Yenilebilir balıklarda hafif yeşil, tehlikeli balıklarda kırmızı çevre göstergesi vardır.

### 2. Kesintisiz etap geçişi

- Hedef dolunca sonuç modalı açılmaz.
- Skor, boy, XP, can, konum ve kazanılan yetenekler korunur.
- Yeni balık popülasyonu ve bölge mekaniği aynı koşu içinde yüklenir.
- Bölge değişiminde renk paleti ve müzik değişir.
- Etap geçişi yalnız dünya içindeki kısa kayan metinle bildirilir.
- 120. etaptan sonra Apeks Okyanusu açılır ve koşu sınırsız devam eder.

### 3. Üç can ve aynı noktadan doğma

- Her koşu tam üç canla başlar.
- Birinci ve ikinci ölümde oyuncu aynı koordinatta, aynı boyda ve aynı skorla doğar.
- Doğma noktasındaki ölümcül balıklar ve yakın tehlikeler temizlenir.
- 2,2 saniyelik geri sayım ve ardından 3 saniyelik dokunulmazlık verilir.
- Üçüncü ölümde koşu kaydedilir; kısa özet sonrası oyun otomatik Etap 1'den başlar.

### 4. Sürekli büyüme

- XP eğrisi tek koşuya uygun şekilde uzatıldı.
- Balığın boyu her lokmada barla birlikte yumuşak büyür.
- Çok küçük av az XP, oyuncuya yakın boydaki riskli av yüksek XP sağlar.
- Boy 8'e ulaşıldığında büyüme durmaz; apeks büyümesi %55 daha devam eder.
- Böylece Megalodon ve Mavi Balina gibi en büyük türler koşunun ilerleyen kısmında av olabilir.

### 5. Feeding / Double Frenzy

- Her hızlı lokma Frenzy göstergesini doldurur.
- İlk eşik x2, ikinci eşik x3 skor verir.
- Beslenme durunca gösterge sürekli düşer.
- Frenzy dokunulmazlık sağlamaz; büyük balığa çarpmak hâlâ can kaybettirir.
- Bu sayede yüksek skor için tempo ile hayatta kalma riski arasında karar oluşur.

### 6. Profesyonel okunabilirlik

- Ekran dışından 520 piksel içinde yaklaşan büyük avcılar kenar uyarısı üretir.
- HUD üç canı kalp ikonlarıyla gösterir.
- Büyüme çubuğu “Boy” olarak adlandırılır.
- Oynanabilir karakterin seçilen renkleri canvas çizimine uygulanır.
- Uzun, yassı, yuvarlak ve avcı gövdeleri farklı siluetlerle çizilir.
- Altı bölgenin kendi renk gradyanı kesintisiz geçişte kullanılır.

## Görsel ve responsive profesyonelleştirme

- Telefon maketi, çerçeve, notch ve home bar tamamen kaldırıldı.
- Canvas artık ResizeObserver ile gerçek viewport ölçüsünde yeniden boyutlanır.
- Dünya ve balık popülasyonu ekran alanına göre ölçeklenir; masaüstü boş, mobil sıkışık görünmez.
- Her oynanabilir karakter farklı gövde oranı, yüzgeç, kuyruk ve desenle çizilir.
- HUD seçili karakterin adını gösterir.
- Yeme çarpışması gövde yerine ağız merkezinde gerçekleşir; çene açılma/kapanma, diş, ileri hamle, parçacık ve mikro kamera sarsıntısı üretir.
- Etap geçişinde en büyük boy kaydı monoton korunur ve geri küçülme otomatik testle engellenir.
- Sürü balıkları separation/alignment/cohesion kuvvetleriyle birlikte yüzer ve oyuncu yaklaşınca dağılır.
- Su kırınımı, derinlik sisi, vignette, katmanlı gövde gradyanı, solungaç ve yan çizgi detayları eklendi.

## Sonraki profesyonelleştirme fazı

- Sürü davranışını uzamsal indeks ile daha yüksek balık sayılarında optimize etmek.
- Deniz mayını, zehirli balık, açılıp kapanan istiridye ve ekran bombası güçlendirmeleri.
- Büyük avcıya arkadan yaklaşmayı ödüllendiren özgün “kuyruk hamlesi”.
- Etaplar arasında popülasyon değişimini ani silme yerine 1 saniyelik çapraz geçişle yapmak.
- Canvas şekilleri yerine özgün, animasyonlu sprite atlasları ve boy bazlı LOD.
- Mobil cihazlarda sabit 60 FPS için tam nesne havuzu ve uzamsal çarpışma indeksi.
- Gerçek oynanış verisiyle av/tehdit oranı, ölüm nedeni ve ortalama koşu süresi dengelemesi.

## Performans ve mekanik dengeleme turu

- Sürü komşu araması tüm balık listesinden okul bazlı gruplara indirildi.
- NPC ve parçacık bütçeleri viewport ile birlikte adaptif kalite seviyesine bağlandı.
- Kare hızına bağlı parçacık üretimi kaldırıldı ve mobil GPU için pahalı NPC gradientleri sadeleştirildi.
- Karanlık bölge maskesinde her kare yeni canvas oluşturma kaldırıldı.
- Dokunmatik hedefleme pointer capture, parmak ofseti, daha yüksek dönüş ivmesi ve daha yüksek temel hızla yenilendi.
- Mıknatıs alanı maksimum yüzlerce pikselden kontrollü, boya bağlı yakın çevre alanına indirildi.
- Besin değeri boy oranının küpüyle hesaplanır; büyüyen oyuncu için çok küçük balıklar büyüme barını yalnız 1-2 XP doldurur.
- Her boy atlamasında 6-10 saniyelik Denizanası Avı açılır; bu sürede denizanaları yenebilir ve bonus XP verir.
- Her bölgenin 20. etabında boss bulunur; yalnız arkasındaki parlayan kuyruk ağız menzilindeyken hasar alır.
- Boss önü dash ile aşılabilir ancak hasar üretmez; kuyruk ısırıkları cooldown ve fiziksel geri bildirim kullanır.
- Mobil portre, mobil yatay, dokunmatik ofset, dünya sınırı ve boss kuyruk geometrisi otomatik testlerle doğrulanır.
