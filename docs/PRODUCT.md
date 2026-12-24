# Ürün

**Ne:** Yakındaki istasyonların Super E10 fiyatını karşılaştıran, telefona kurulabilen Almanca web sayfası. Asıl soru: "Şimdi nerede doldurayım, yolu uzatmaya değer mi?"

**Kim için (tahmin):** Sahibinin ve ailesinin kendi aracı için, çoğunlukla telefonda ve Hannover çevresinde. Araç değerleri ve bölgesel geçmiş buna göre sabit.

## Akış
1. Kullanıcı kendi ücretsiz Tankerkönig anahtarını girer.
2. Konum GPS'ten gelir. Olmazsa IP konumu, o da olmazsa Hannover. Elle şehir seçmek GPS'i kapatır.
3. En ucuz istasyon üstte açılır; oklarla veya kaydırarak diğerlerine geçilir, rota Google ya da Apple Haritalar'da açılır.
4. Altında liste (3/5/10 km, favoriler), bütçe ve menzil, "Lohnt sich der Umweg?", fiyat dağılımı ve fiyat geçmişi.

## Kararlar (kod ve commit'lerden)
- Yalnızca E10. Diğer yakıtlar bilerek kaldırıldı.
- Fiyata göre sıralı ilk 12 istasyon; daha aşağıdaki favoriler ve seçili istasyon da listeye eklenir. Önce açık ve fiyatlı olanlar, sonra fiyatsızlar, en sonda kapalılar.
- Umweg hesabı listeyle sınırlı değildir: yarıçaptaki bütün açık istasyonlara ve gerçek en yakına bakar.
- Bariz yazım hataları elenir: aynı sorgudaki ortanca fiyatın 0,7 katından düşük veya 1,5 katından yüksek değer fiyat sayılmaz. Sınır ortancaya bağlı olduğu için genel fiyat düşüşü elenmez; Hannover haftasında gerçek fiyatlar 0,85-1,34 aralığındaydı.
- Yenileme sırasında liste ve seçim yerinde kalır. GPS 5 km içinde oynarsa yalnızca mesafeler güncellenir.
- Araç sabit: Opel Mokka, 44 L depo, 7,0 L/100 km. Yol mesafesi = kuş uçuşu × 1,3.
- Umweg sorusu kullanıcıdan veri istemez; sonucu euro olarak söyler.
- Her zaman 10 km sorgulanır, yarıçap yerelde süzülür. Sekmeler arasında dakikada en fazla bir fiyat isteği; otomatik yenileme 5 dakikada bir.
- Ses ve yakıt günlüğü kaldırıldı, demo modu kaldırıldı.
- Fiyat geçmişi grafik değil, düz cümle ve trafik ışığı. Saat önerisi yalnızca kendi ölçümlerinden çıkar; veri yetmezse öneri gösterilmez. 24 saatte fiyat oynamadıysa "Preis unverändert" yazar.

## Veri
- Canlı fiyat: Tankerkönig. Hava: Open-Meteo.
- Geçmiş: tarayıcıdaki kendi ölçümleri + `prices.json` (Hannover, 7 gün). İş saatlik ayarlı ama GitHub gecikmeleri yüzünden 15-23 Aralık 2026'da günde 1-5 kez çalıştı (33 çalışma, ortalama 3,7). 24 Aralık 2026'dan beri Mac mini işi saatte bir tetikler; GitHub zamanlaması yedektir. `prices.json` bozuksa iş durur, geçmişin üstüne yazmaz.
- `prices.json` içindeki Niedersachsen ortalaması 5-11 Aralık 2026 tarihli tek seferlik başlangıç verisidir; 7 günden eski olduğu için artık gösterilmez.

## Kapsam dışı (tahmin)
Hesap ve sunucu, birden çok araç, Almanya dışı, diğer yakıt türleri.
