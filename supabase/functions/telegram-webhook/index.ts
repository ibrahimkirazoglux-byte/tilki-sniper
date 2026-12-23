// @TilkiSniperBOT webhook: /start TOKEN ile hesabı tek Telegram'a kilitler.
import { adminClient, env, json, safeEqual } from '../_shared/util.ts';

const MESAJ: Record<string, string> = {
  ok: '✅ Telegram hesabınız bağlandı. Eşleşen ilanlar buraya gönderilecek.',
  invalid: '❌ Kod geçersiz. Panelden yeni bir bağlantı kodu üretin.',
  used: '❌ Bu kod daha önce kullanılmış veya iptal edilmiş. Panelden yeni kod üretin.',
  expired: '⌛ Kodun süresi dolmuş (10 dakika). Panelden yeni kod üretin.',
  already_linked: '🔒 Bu panel hesabına zaten bir Telegram bağlı. Değişiklik için yöneticinize başvurun.',
  chat_in_use: '🔒 Bu Telegram hesabı başka bir galericiye bağlı. Yöneticinize başvurun.',
};

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response(null, { status: 405 });

  // Sahte webhook koruması: setWebhook sırasında verilen secret_token
  const gelen = req.headers.get('X-Telegram-Bot-Api-Secret-Token') ?? '';
  if (!(await safeEqual(gelen, env('TELEGRAM_WEBHOOK_SECRET')))) return new Response('forbidden', { status: 401 });

  const update = await req.json().catch(() => null);
  const msg = update?.message;
  // Grup ve kanallar reddedilir; yalnızca özel sohbet bağlanabilir
  if (!msg || msg.chat?.type !== 'private' || typeof msg.text !== 'string') return json({ ok: true });

  const reply = (text: string) => json({ method: 'sendMessage', chat_id: msg.chat.id, text });
  const m = msg.text.trim().match(/^\/start(?:@TilkiSniperBOT)?(?:\s+(\S+))?$/i);
  if (!m) return reply('Bu bot yalnızca bildirim gönderir. Bağlantı için panelden “Telegram Bağla” seçeneğini kullanın.');

  const token = (m[1] ?? '').toUpperCase();
  if (!/^TLK-[0-9A-F]{12}$/.test(token)) return reply(MESAJ.invalid);

  const kullanici = msg.from?.username ? `@${msg.from.username}` : (msg.from?.first_name ?? 'Telegram kullanıcısı');
  const { data, error } = await adminClient().rpc('consume_telegram_token', {
    p_token: token, p_chat_id: msg.chat.id, p_username: String(kullanici).slice(0, 64),
  });
  if (error) {
    console.error(error);
    return new Response('error', { status: 500 }); // Telegram yeniden dener
  }
  return reply(MESAJ[data as string] ?? MESAJ.invalid);
});
