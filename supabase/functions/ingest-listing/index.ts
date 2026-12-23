// Tarama motorunuzun ilan gönderdiği uç: eşleştirir, kaydeder, Telegram bildirimi yollar.
// POST  x-ingest-secret: <INGEST_SECRET>
// { "listings": [ {...} ], "heartbeat": { "source": "Motor-1", "listings_per_minute": 420 } }
import { adminClient, env, json, safeEqual } from '../_shared/util.ts';

type Listing = Record<string, unknown>;
type Bildirim = {
  listing_id: string; chat_id: number; title: string; year: number; km: number; price: number;
  city: string; district: string; url: string; alert_name: string; drop_amount: number;
};

const gecerli = (l: Listing) =>
  ['external_id', 'title', 'brand', 'model', 'city', 'url', 'category'].every((k) => typeof l[k] === 'string' && l[k]) &&
  ['year', 'km', 'price'].every((k) => Number.isSafeInteger(l[k]) && (l[k] as number) >= 0) &&
  (l.price as number) > 0 && (l.url as string).startsWith('https://') &&
  (l.title as string).length <= 200 && (l.external_id as string).length <= 80 &&
  ['heavy_damage', 'from_owner', 'below_market'].every((k) => l[k] == null || typeof l[k] === 'boolean');

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sayi = (n: number) => Number(n).toLocaleString('tr-TR');

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  if (!(await safeEqual(req.headers.get('x-ingest-secret') ?? '', env('INGEST_SECRET')))) {
    return json({ error: 'forbidden' }, 401);
  }
  const body = await req.json().catch(() => null);
  const listings: Listing[] = Array.isArray(body?.listings) ? body.listings : [];
  if (!body || listings.length > 100) return json({ error: 'En fazla 100 ilan gönderilebilir.' }, 400);

  const db = adminClient();
  let eslesen = 0, reddedilen = 0;
  for (const l of listings) {
    if (!l || !gecerli(l)) { reddedilen++; continue; }
    const { data, error } = await db.rpc('ingest_listing', { p: l });
    if (error) { console.error(error); reddedilen++; } else eslesen += data as number;
  }

  // Kuyruktaki bildirimler (önceki başarısız denemeler dahil)
  const { data: kuyruk, error: kuyrukHatasi } = await db.rpc('claim_notifications', { p_limit: 25 });
  if (kuyrukHatasi) console.error(kuyrukHatasi);
  let gonderilen = 0, basarisiz = 0;
  for (const b of (kuyruk ?? []) as Bildirim[]) {
    const text = [
      b.drop_amount > 0 ? `📉 <b>Fiyat Düştü (-${sayi(b.drop_amount)} TL)</b>` : '🎯 <b>Yeni eşleşme</b>',
      `<b>${esc(b.title)}</b>`,
      `${b.year} · ${sayi(b.km)} km · <b>${sayi(b.price)} TL</b>`,
      esc([b.city, b.district].filter(Boolean).join(' / ')),
      `Alarm: ${esc(b.alert_name)}`,
    ].join('\n');
    let status = 0;
    try {
      const res = await fetch(`https://api.telegram.org/bot${env('TELEGRAM_BOT_TOKEN')}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: b.chat_id, text, parse_mode: 'HTML',
          reply_markup: { inline_keyboard: [[{ text: 'İlana Git', url: b.url }]] },
        }),
        signal: AbortSignal.timeout(8000),
      });
      status = res.status;
      await res.body?.cancel();
    } catch (e) {
      console.error('Telegram isteği başarısız', (e as Error).name); // URL token içerdiği için hata metni yazılmaz
    }
    const ok = status === 200;
    ok ? gonderilen++ : basarisiz++;
    await db.from('matched_listings')
      .update(ok ? { notified_at: new Date().toISOString(), notify_error: null } : { notify_error: `HTTP ${status}` })
      .eq('id', b.listing_id);
    if (status === 429) break;
  }

  const hb = body.heartbeat;
  if (hb) {
    await db.from('bot_health_logs').insert({
      level: reddedilen || basarisiz ? 'warning' : 'success',
      type: 'Tarama',
      source: String(hb.source ?? 'Motor').slice(0, 40),
      message: `Tur tamamlandı: ${listings.length} ilan, ${eslesen} eşleşme, ${gonderilen} bildirim, ${reddedilen} reddedildi.`,
      metrics: { listings_per_minute: Number(hb.listings_per_minute) || 0 },
    });
    await db.from('bot_health_logs').delete().lt('created_at', new Date(Date.now() - 30 * 86400_000).toISOString());
  }
  if (basarisiz) {
    await db.from('bot_health_logs').insert({
      level: 'error', type: 'Telegram', source: 'Dağıtıcı', message: `${basarisiz} bildirim gönderilemedi, yeniden denenecek.`,
    });
  }
  return json({ eslesen, gonderilen, basarisiz, reddedilen });
});
