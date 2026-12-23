// Yeni galerici: Auth kullanıcısı + profil. Yalnızca aktif yönetici çağırabilir.
import { adminClient, env, json } from '../_shared/util.ts';

const cors = {
  'Access-Control-Allow-Origin': env('ALLOWED_ORIGIN'),
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};
const yanit = (body: unknown, status = 200) => json(body, status, cors);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return yanit({ error: 'Yöntem desteklenmiyor.' }, 405);

  try {
    const db = adminClient();

    // 1) Çağıranın kimliği ve yetkisi
    const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
    const { data: auth, error: authError } = await db.auth.getUser(jwt);
    if (authError || !auth.user) return yanit({ error: 'Oturum geçersiz.' }, 401);

    const { data: caller } = await db.from('profiles').select('role,status').eq('id', auth.user.id).maybeSingle();
    if (caller?.role !== 'admin' || caller.status !== 'active') return yanit({ error: 'Yönetici yetkisi gerekir.' }, 403);

    // 2) Hız sınırı: yönetici başına saatte 30 hesap
    const { count } = await db.from('audit_logs').select('id', { count: 'exact', head: true })
      .eq('actor_id', auth.user.id).eq('action', 'create_dealer')
      .gte('created_at', new Date(Date.now() - 3600_000).toISOString());
    if ((count ?? 0) >= 30) return yanit({ error: 'Saatlik hesap oluşturma sınırı aşıldı.' }, 429);

    // 3) Girdi doğrulama
    const b = await req.json().catch(() => ({}));
    const fullName = String(b.fullName ?? '').trim();
    const phone = String(b.phone ?? '').trim();
    const username = String(b.username ?? '').trim().toLowerCase();
    const password = String(b.password ?? '');
    const alertLimit = Number(b.alertLimit);
    const endsAt = new Date(String(b.subscriptionEndsAt ?? ''));

    if (!fullName || fullName.length > 120) return yanit({ error: 'Galeri adı geçersiz.' }, 400);
    if (phone.replace(/\D/g, '').length < 10 || phone.length > 30) return yanit({ error: 'Telefon geçersiz.' }, 400);
    if (!/^([a-z0-9._-]{4,32}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(username)) {
      return yanit({ error: 'Kullanıcı adı 4-32 karakter (a-z, 0-9, . _ -) veya geçerli bir e-posta olmalı.' }, 400);
    }
    if (password.length < 10 || password.length > 72) return yanit({ error: 'Şifre 10-72 karakter olmalı.' }, 400);
    if (!Number.isInteger(alertLimit) || alertLimit < 1 || alertLimit > 500) return yanit({ error: 'Alarm limiti geçersiz.' }, 400);
    if (Number.isNaN(endsAt.getTime()) || endsAt.getTime() < Date.now() - 86400_000) return yanit({ error: 'Bitiş tarihi geçersiz.' }, 400);

    // 4) Oluştur; profil eklenemezse Auth kullanıcısını geri al
    const email = username.includes('@') ? username : `${username}@${Deno.env.get('LOGIN_DOMAIN') ?? 'tilki.local'}`;
    const { data: created, error: createError } = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (createError || !created.user) return yanit({ error: 'Hesap oluşturulamadı. Kullanıcı adı kullanımda olabilir.' }, 409);

    const { error: profileError } = await db.from('profiles').insert({
      id: created.user.id, role: 'dealer', full_name: fullName, phone, username,
      alert_limit: alertLimit, subscription_ends_at: endsAt.toISOString(),
    });
    if (profileError) {
      await db.auth.admin.deleteUser(created.user.id);
      return yanit({ error: 'Profil kaydedilemedi. Kullanıcı adı kullanımda olabilir.' }, 409);
    }

    await db.from('audit_logs').insert({
      actor_id: auth.user.id, action: 'create_dealer', target_id: created.user.id,
      new_data: { full_name: fullName, username, alert_limit: alertLimit },
    });
    await db.from('bot_health_logs').insert({
      level: 'success', type: 'Sistem', source: 'Yönetici', message: `Yeni galerici tanımlandı: ${fullName}.`,
    });
    return yanit({ id: created.user.id }, 201);
  } catch (e) {
    console.error(e);
    return yanit({ error: 'Sunucu hatası.' }, 500);
  }
});
