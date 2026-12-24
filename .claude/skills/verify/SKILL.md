---
name: verify
description: tank-app'i yerelde açıp ana akışları mobil ve masaüstünde dener. Uygulama kodu, CSS, service worker veya prices.json değişince, "oldu" demeden önce kullan.
---

# tank-app verify

## 1. Başlat
`git status` ile kullanıcının taslaklarını gör, onlara dokunma. Sonra depo kökünde, arka planda:

Mac:
```
python3 -m http.server 5187 --bind 127.0.0.1
```
Windows:
```
powershell -NoProfile -ExecutionPolicy Bypass -File .claude/skills/verify/serve.ps1
```

http://localhost:5187/ adresini **gizli/temiz profilde** aç. `file://` ile açma: `prices.json` ve service worker çalışmaz. Port doluysa 5188 kullan (Windows'ta `-Port 5188`). Mac ekranında pencere açma: Playwright ile headless Chromium kullan (`python3 -m playwright`).

Anahtar: Tankerkönig'in demo anahtarı, https://creativecommons.tankerkoenig.de/ sayfasındaki örnek çağrılarda. Dosyaya yazma. Deneme fiyatı döndürür, gerçek fiyat diye raporlama.

**Bekleme:** Her fiyat isteği, hatalı anahtar dahil, 60 sn kilitler. Geri sayım hata değildir; `.price` görünene kadar 60 sn'ye kadar bekle. GPS cevap vermezse ilk yükleme 8 sn daha sürer.

## 2. Mobil: 390 × 844
1. Anahtarsız açılış: form, hava durumu ve araba görünür.
2. Uydurma anahtar: "API-Key ungültig", `t_key` kaydedilmez. Sonra demo anahtar: geri sayım, ardından fiyatlar.
3. Konum menüsü → "Hannover" → ilk sonuç. Başlıkta Hannover yazar, GPS kapanır.
4. 3/5/10 km sekmeleri, ← →, listeden seçim. Üstteki fiyat ve sayaç birlikte değişir.
5. Yıldız + "Favoriten" süzgeci; Apple/Google seçimi rota bağlantısını değiştirir (bağlantıyı açma, `href`e bak).
6. 20/40/60 €/Volltank ve sürgü: tutar, litre, km ve umweg sonucu değişir.
7. Hava düğmesi: 6 satırlık tahmin, × ile kapanır. Rota düğmesinin üstündeki karar satırı Umweg kartına götürür; "weitere Stationen" listeyi açıp kapatır.
8. Umweg: karttaki en yakın istasyon, `st.stations` içindeki en yakın açık ve fiyatlı istasyonla aynı olmalı.
9. Yenileme: listede aşağı in, 2. veya sonraki bir istasyonu seç, yenile. Liste, seçim ve kaydırma yeri korunmalı. GPS halini konsolda `st.gpsAt` değerini eskiterek dene.
10. Preisverlauf: rakamları fiyatla karşılaştır. Yereldeki `prices.json` eskiyse "Es werden noch Preise gesammelt" normaldir; güncel örnek https://tank.rutkuc.com/prices.json.

## 3. Masaüstü: 1440 × 900
Ana ekran, iki sütunlu liste ve kartlara bak. İki genişlikte de `document.documentElement.scrollWidth - clientWidth` 0 olmalı. Sayfa üstteyken video oynamalı.

## 4. Diğer
- Konsol: çevrimiçi akışta hata 0 olmalı.
- `klassik.html`: ana sayfadan hemen sonra açınca yeni fiyat isteği atmaz, aynı fiyatları önbellekten gösterir. 3/5/10 km istek atmaz. Geri dönünce ana sayfa da önbellekten açılır.
- Bozuk yanıt (HTML, `null`, `stations` yok, 503, zaman aşımı): iki sayfada da Almanca kısa hata çıkar, eski fiyatlar kalır. Gerçek servisle değil, sahte yanıtla dene.
- Çevrimdışı: fiyatlar yüklüyken sunucuyu kapat, sayfayı yenile; sayfa yine açılmalı. `prices.json` hatası bu adımda beklenir.
- Telefon dokunuşları (kaydırma, aşağı çekip yenileme), gerçek GPS ve iPhone kurulumu burada denenmez; raporda söyle.
- `fetch_prices.py` için Python gerekir ve gerçek anahtar ister; yerelde yoksa sahte API yanıtıyla tarayıcıda (Pyodide) çalıştır veya denemediğini söyle.

## 5. Bitir
Açtığın sekmeyi kapat. Sunucuyu kapat: Mac'te başlattığın süreci sonlandır (`lsof -ti tcp:5187 -sTCP:LISTEN` ile kontrol et), Windows'ta `curl http://localhost:5187/__stop`. `git diff` oku. Neyi denediğini, neyi deneyemediğini yaz.
