# tank-app: ajan rehberi

E10 fiyat karşılaştırma sayfası (tank.rutkuc.com). Derleme adımı, paket ve test paketi yok: düz HTML, CSS, JS.

Önce oku: [ürün](docs/PRODUCT.md) · [tasarım](docs/DESIGN.md) · [güvenlik](docs/SECURITY.md)

## Dosyalar
- `index.html`: iskelet ve ana mantık (konum, yükleme, video, liste, bütçe). Satır içi script önce, `companion.js` sonra çalışır; ikisi aynı global değişkenleri paylaşır.
- `companion.js`: hava penceresi, favoriler, umweg hesabı, fiyat geçmişi, service worker kaydı.
- `touring.css` temel düzen, `eclipse.css` onun üstüne güncel görünüm.
- `offline.js`: service worker. CSS/JS adresindeki `?v=` değişirse buradaki `files` listesini de değiştir.
- `klassik.html`: eski, kendi kendine yeten görünüm. Ana sayfayla aynı `t_*` localStorage anahtarlarını kullanır.
- `fetch_prices.py` + `.github/workflows/daily_prices.yml`: Hannover fiyatlarını `prices.json`'a yazar.
- Fiyat hata süzgeci iki yerde aynı olmalı: `priceLimits()` (`index.html`) ve `price_check()` (`fetch_prices.py`).
- `night.js`, `night.css`, `nb3.css`, `nb3/`: önceki tasarımlardan kalma; güncel sayfalar yüklemiyor.
- Takip edilmeyen `tank-*.html`, `grand-tour*`, `mokka-2025.html`, `verlauf-ideen.html` vb. kullanıcının taslaklarıdır. Dokunma, silme, commit'e katma.

## Önizleme ve test
`powershell -NoProfile -ExecutionPolicy Bypass -File .claude/skills/verify/serve.ps1` → http://localhost:5187/

Her değişiklikten sonra [verify adımlarını](.claude/skills/verify/SKILL.md) uygula. Python veya Node gerekmez.

## Yayın
- `dev` dalında çalış. Commit, push ve merge yalnızca kullanıcı isterse.
- GitHub Pages `main` dalından yayınlar; `main`e giren her şey canlıya çıkar. Tek istisna `_config.yml` içindeki `exclude` listesi (bu notlar) ve nokta ile başlayan klasörler.
- Fiyat işi `main`e sürekli commit atar. Yayından önce `git fetch`, sonra `origin/main`i `dev`e al; `prices.json`da `main` sürümü geçerlidir.
- Akış: `dev`de commit → `main`e merge (`Merge dev`) → iki dalı da push → `dev`e dön → canlı sayfayı kontrol et.
- GitHub'da varsayılan dal `dev`. Zamanlanmış iş, workflow dosyasını `dev`den okur ama `main`i checkout eder: zamanlama değişikliği `dev`e, `fetch_prices.py` değişikliği `main`e girince etkili olur.
