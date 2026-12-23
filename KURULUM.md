# Tilki Sniper · Kurulum

## 1. Supabase
1. Yeni proje açın. SQL Editor'de sırayla çalıştırın: `supabase/schema.sql`, sonra `supabase/rls_policies.sql`.
2. **Authentication ayarlarında "Allow new users to sign up" seçeneğini KAPATIN.** (Kapalı devre için zorunlu.)
3. Authentication → Users → Add user: `admin@tilki.local` + güçlü şifre ("Auto Confirm User" açık). Ardından `supabase/bootstrap_admin.sql` çalıştırın.

## 2. Telegram botu
@BotFather → `/newbot` → kullanıcı adı `TilkiSniperBOT`. Ad başkasındaysa `src/config.js` ve `telegram-webhook` içindeki adı değiştirin.

## 3. Edge Function'lar
`supabase/functions/.env` dosyasını oluşturun (git'e eklemeyin):

    TELEGRAM_BOT_TOKEN=...
    TELEGRAM_WEBHOOK_SECRET=...      # openssl rand -hex 32
    INGEST_SECRET=...                # openssl rand -hex 32 (webhook sırrından farklı)
    ALLOWED_ORIGIN=https://panel.alanadiniz.com
    LOGIN_DOMAIN=tilki.local         # VITE_LOGIN_DOMAIN ile aynı olmalı

Sonra:

    npx supabase login
    npx supabase link --project-ref PROJE_REF
    npx supabase secrets set --env-file supabase/functions/.env
    npx supabase functions deploy
    TELEGRAM_BOT_TOKEN=... TELEGRAM_WEBHOOK_SECRET=... PROJECT_REF=... bash scripts/set-webhook.sh

## 4. Ön yüz

    npm install
    cp .env.example .env.local     # VITE_ değerlerini doldurun, alttaki sır satırları yorumda kalsın
    npm run dev                    # yerelde: ALLOWED_ORIGIN=http://localhost:5173 gerekir
    npm run build

Vercel'e aktarın, üç `VITE_` değişkenini ekleyin. `vercel.json` içindeki `*.supabase.co` yerine kendi `PROJE_REF.supabase.co` adresinizi yazın (https ve wss).

## 5. İlan besleme (tarama motorunuz)
Bu pakette ilan toplayan bir motor YOKTUR. Kullanım izniniz olan bir kaynaktan ilanları şu uca gönderin:

    curl -X POST https://PROJE_REF.supabase.co/functions/v1/ingest-listing \
      -H "x-ingest-secret: $INGEST_SECRET" -H "Content-Type: application/json" \
      -d '{"listings":[{"external_id":"K-1","title":"BMW 320i","brand":"BMW","model":"3 Serisi","trim":"Sport Line",
           "category":"Otomobil","year":2018,"km":90000,"price":1500000,"city":"İstanbul","district":"Kadıköy",
           "url":"https://kaynak.example/ilan/1","transmission":"Otomatik","fuel":"Benzin","color":"Beyaz",
           "heavy_damage":false,"from_owner":true,"below_market":false,"description":"hatasız"}],
          "heartbeat":{"source":"Motor-1","listings_per_minute":420}}'

- İstek başına en fazla 100 ilan. **Boş turda da** `heartbeat` gönderin (dakikada bir): bekleyen bildirimler bu çağrıyla yeniden denenir. Her çağrıda en fazla 25 bildirim gider.
- Marka ve model adları alarmdakiyle aynı yazılmalı ("VW" ile "Volkswagen" eşleşmez).
- `heavy_damage` gönderilmezse, "Ağır Hasar Kayıtsız" isteyen alarmlar ilanı eler.

## 6. Hız sınırı
- Kodda hazır: galerici başına 10 dakikada 5 Telegram kodu, yönetici başına saatte 30 hesap.
- Giriş denemeleri: Supabase → Authentication → Rate Limits değerlerini düşürün. Vercel Firewall kuralları Supabase isteklerini kapsamaz.
- CAPTCHA'yı kod eklemeden açmayın; giriş formu CAPTCHA belirteci göndermez.

## 7. Bilinen sınırlar
- "Mevcut şifre" kontrolü uygulama tarafındadır; çalınmış bir oturum API ile bunu atlayabilir.
- Telegram kilidi panel şifresinin paylaşılmasını engellemez. Tek oturum ayarı Supabase ücretli planındadır.
- Galerici arşivi en yeni 500 ilanı gösterir.

## 8. Canlı öncesi kontrol
- [ ] Kayıt kapalı  - [ ] Galerici girişiyle başka galericinin verisi görünmüyor
- [ ] Telegram bağlama ve ikinci hesapta aynı Telegram'ın reddi  - [ ] Örnek ilanla bildirim geliyor
- [ ] iPhone (Ana Ekrana Ekle), Android (Yükle), Windows/macOS kurulumu
