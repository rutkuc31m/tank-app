# Tasarım

**Güncel yön: "Eclipse"** (`eclipse.css`, commit fe08ceb). Füme cam, parlatılmış kenar, sıcak fildişi düğmeler; hep koyu tema. Daha önceki yönler (pylon, piksel gece, NB3, titanium) geride kaldı; onlara dönme.

## Yapı taşları
- Renkler `eclipse.css` `:root` içinde: `--paper` zemin, `--hot` fildişi/bakır vurgu, `--mint` iyi fiyat, `--soft` ikincil metin. Yeni renk yerine bunları kullan.
- Yüzeyler: `--glass` + `--rim` ikincil düğme ve kartlar, `--ivory` + `--chrome` ana eylem (Route starten, seçili sekme).
- Yazı: arayüzde sistem fontu (`--ui`), rakam ve fiyatta Barlow Semi Condensed (`Touring`). Fiyatın son hanesi üst simge.
- Fiyat biçimi `1,709`, fark `+2,0 ct`, tutar `20 €`; ondalık virgül. Arayüz dili sade Almanca, "du".

## Sahne
- Üstte yağmurlu yolda giden siyah Mokka; gündüz/gece videosu havanın `is_day` değerine göre değişir. Yağmur ve kar canvas ile çizilir, plaka ve farların önü açık bırakılır.
- Yalnızca görünen video oynar; ekrandan çıkınca durur. Oynatılamazsa poster ve "Video starten" düğmesi kalır. Mobilde MP4 önceliklidir.

## Ekranlar
- Önce mobil. Ana kırılım 760 px; ayrıca 380 ve 340 px düzeltmeleri var. Geniş ekranda istasyonlar iki sütun.
- Yatay kaydırma olmamalı. Dokunma alanı hedefi yaklaşık 44 px.
- `prefers-reduced-motion`: video, yağmur ve fiyat sayacı kendiliğinden oynamaz.
- iPhone'da ana ekrana eklenir; üstte `safe-area-inset` korunur.

## Durumlar
Her değişiklikte düşün: anahtarsız ilk açılış, hatalı anahtar, 60 sn geri sayım, yükleniyor, açık istasyon yok, istek başarısız (eski fiyat + "Letzter Stand"), çevrimdışı.
