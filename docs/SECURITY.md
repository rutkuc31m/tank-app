# Güvenlik ve gizlilik

Statik sayfa; sunucu, hesap ve veritabanı yok. **Depo herkese açık**, `main` ayrıca web sitesi olarak yayınlanır (bu notlar `_config.yml` ile siteden hariç, ama GitHub'da okunur). Bu dosya dahil hiçbir yere anahtar, token, kişisel bilgi veya istismar tarifi yazma.

## Anahtarlar
- Kullanıcının Tankerkönig anahtarı yalnızca kendi tarayıcısında (`localStorage` `t_key`) durur ve yalnızca Tankerkönig'e gider. Anahtar ancak başarılı bir yanıttan sonra kaydedilir. Ekrana, loga, hata metnine yazma.
- Workflow anahtarı GitHub Secret `TANKERKOENIG_API_KEY`.
- Tankerkönig koşulları, demo anahtarı dahil anahtarların GitHub'da paylaşılmasını yasaklar; testte de dosyaya yazma.

## Dışarı giden veri
| Nereye | Ne |
|---|---|
| Tankerkönig | tam konum, anahtar |
| Open-Meteo | yaklaşık 1 km'ye yuvarlanmış konum, şehir araması |
| ipwho.is | IP adresi (GPS yoksa ve kayıtlı konum yoksa) |
| Google / Apple Haritalar | istasyon hedefi, yalnızca rota tıklanınca |
| Google Fonts | yalnızca `klassik.html` |

Yeni bir üçüncü taraf eklemek kullanıcı kararıdır.

## Kurallar
- Dış veriyi (istasyon, şehir, adres) HTML'e koyarken `escapeHtml` kullan veya `textContent` yaz. Koordinatları `Number()` ile geçir.
- Yeni sekme açan bağlantılarda `rel="noopener"`.
- `offline.js` yalnızca aynı kökenli, listedeki dosyaları saklar; API yanıtlarını önbelleğe alma.
- `prices.json`a yalnızca fiyat ve istasyon kimliği yaz; kullanıcı konumu yazma.
- Fiyat isteği sınırı dakikada 1 (`requestFuel`). Onu atlayan istek ekleme.
- Workflow `main`e yazabilir; yeni action veya paket eklerken bunu hesaba kat.
- `localStorage` aynı adresteki bütün sayfalarla ortaktır: `main`e konan her HTML anahtarı okuyabilir. İncelenmemiş taslağı yayınlama.
