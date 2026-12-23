// 1. aşama arayüzünün beklediği veri şekli ve işlemler, Supabase üzerinde.
import { useSyncExternalStore } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { dogrulayici, girisEpostasi, hatirlaAyarla, supabase } from '../lib/supabase';

export interface User {
  id: string; rol: 'dealer' | 'admin'; ad: string; telefon: string; kullanici: string;
  limit: number; bitis: number; askida: boolean; tg: string | null;
}
type Sayi = number | '';
export interface Alarm {
  id?: string; sahip?: string; ad: string; kategori: string; marka: string; model: string; paket: string;
  yilMin: Sayi; yilMax: Sayi; kmMin: Sayi; kmMax: Sayi; fiyatMin: Sayi; fiyatMax: Sayi;
  vites: string; yakit: string; renk: string; iller: string[];
  hasarsiz: boolean; sahibinden: boolean; fiyatDususu: boolean; dahil: string[]; haric: string[]; aktif: boolean;
}
export interface Listing {
  id: string; no: string; sahip: string; alarmId: string | null; alarmAd: string; ts: number; baslik: string;
  yil: number; km: number; fiyat: number; il: string; ilce: string; url: string;
  dusus: number; piyasaAlti: boolean; okundu: boolean; favori: boolean; not: string;
}
export interface Log {
  id: number; ts: number; seviye: 'basarili' | 'uyari' | 'hata'; tur: string; kaynak: string; mesaj: string; hiz: number | null;
}
export type CatalogLevel = 'category' | 'brand' | 'model' | 'engine' | 'trim';
export interface CatalogItem {
  id: string; parentId: string | null; level: CatalogLevel; name: string; sortOrder: number;
}
export interface Db {
  ready: boolean; sessionId: string | null; users: User[]; alarms: Alarm[]; listings: Listing[]; logs: Log[];
  catalog: CatalogItem[];
  tokens: Record<string, { token: string; bitis: number }>;
}

// ─────────── Depo ───────────
const bos: Db = { ready: false, sessionId: null, users: [], alarms: [], listings: [], logs: [], catalog: [], tokens: {} };
let db: Db = bos;
const dinleyiciler = new Set<() => void>();
const degistir = (patch: Partial<Db>) => { db = { ...db, ...patch }; dinleyiciler.forEach((f) => f()); };
export const useDb = (): Db => useSyncExternalStore(
  (f) => { dinleyiciler.add(f); return () => { dinleyiciler.delete(f); }; },
  () => db,
);

// ─────────── Hata dili ───────────
type PgError = { code?: string; message: string };
const cevir = (e: PgError) => {
  if (e.code === 'P0001') return e.message; // veritabanındaki Türkçe RAISE mesajları
  if (e.code === '42501') return 'Bu işlem için yetkiniz yok veya hesabınız kilitli.';
  if (e.code === '23505') return 'Bu kayıt zaten mevcut.';
  console.error(e);
  return 'İşlem tamamlanamadı. Bağlantınızı kontrol edip yeniden deneyin.';
};
const kontrol = <T,>(r: { data: T; error: PgError | null }): T => {
  if (r.error) throw new Error(cevir(r.error));
  return r.data;
};
// RLS engellediğinde UPDATE/DELETE hata vermez, 0 satır döner.
const enAzBir = (rows: unknown[] | null) => {
  if (!rows?.length) throw new Error('Bu işlem için yetkiniz yok veya kayıt bulunamadı.');
};
async function hepsi<T>(sorgu: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: PgError | null }>) {
  const out: T[] = [];
  for (let i = 0; ; i += 1000) {
    const sayfa = kontrol(await sorgu(i, i + 999)) ?? [];
    out.push(...sayfa);
    if (sayfa.length < 1000) return out;
  }
}

// ─────────── Eşlemeler ───────────
/* eslint-disable @typescript-eslint/no-explicit-any */
const toUser = (p: any): User => ({
  id: p.id, rol: p.role, ad: p.full_name, telefon: p.phone, kullanici: p.username, limit: p.alert_limit,
  bitis: Date.parse(p.subscription_ends_at), askida: p.status === 'suspended',
  tg: p.telegram_chat_id ? (p.telegram_username || 'Bağlı hesap') : null,
});
const bosSayi = (v: number | null): Sayi => v ?? '';
const toAlarm = (a: any): Alarm => ({
  id: a.id, sahip: a.user_id, ad: a.name, kategori: a.category, marka: a.brand, model: a.model, paket: a.trim_level,
  yilMin: bosSayi(a.year_min), yilMax: bosSayi(a.year_max), kmMin: bosSayi(a.km_min), kmMax: bosSayi(a.km_max),
  fiyatMin: bosSayi(a.price_min), fiyatMax: bosSayi(a.price_max),
  vites: a.transmission ?? 'Tümü', yakit: a.fuel ?? 'Tümü', renk: a.color ?? '', iller: a.cities,
  hasarsiz: a.no_heavy_damage, sahibinden: a.private_only, fiyatDususu: a.notify_price_drop,
  dahil: a.include_keywords, haric: a.exclude_keywords, aktif: a.is_active,
});
const sayiVeyaNull = (v: Sayi) => (v === '' ? null : v);
const fromAlarm = (f: Alarm) => ({
  name: f.ad, category: f.kategori, brand: f.marka, model: f.model.trim(), trim_level: f.paket.trim(),
  year_min: sayiVeyaNull(f.yilMin), year_max: sayiVeyaNull(f.yilMax),
  km_min: sayiVeyaNull(f.kmMin), km_max: sayiVeyaNull(f.kmMax),
  price_min: sayiVeyaNull(f.fiyatMin), price_max: sayiVeyaNull(f.fiyatMax),
  transmission: f.vites === 'Tümü' ? null : f.vites, fuel: f.yakit === 'Tümü' ? null : f.yakit, color: f.renk || null,
  cities: f.iller, no_heavy_damage: f.hasarsiz, private_only: f.sahibinden, notify_price_drop: f.fiyatDususu,
  include_keywords: f.dahil, exclude_keywords: f.haric, is_active: f.aktif,
});
const toListing = (l: any): Listing => ({
  id: l.id, no: l.external_id, sahip: l.user_id, alarmId: l.alert_id, alarmAd: l.alert_name,
  ts: Date.parse(l.found_at), baslik: l.title, yil: l.year, km: Number(l.km), fiyat: Number(l.price),
  il: l.city, ilce: l.district, url: l.url, dusus: Number(l.price_drop_amount), piyasaAlti: l.below_market,
  okundu: l.is_read, favori: l.is_favorite, not: l.dealer_note,
});
const SEVIYE = { success: 'basarili', warning: 'uyari', error: 'hata' } as const;
const toLog = (l: any): Log => ({
  id: l.id, ts: Date.parse(l.created_at), seviye: SEVIYE[l.level as keyof typeof SEVIYE], tur: l.type,
  kaynak: l.source, mesaj: l.message, hiz: l.metrics?.listings_per_minute ?? null,
});
const toCatalog = (c: any): CatalogItem => ({
  id: c.id, parentId: c.parent_id ?? null, level: c.level, name: c.name, sortOrder: c.sort_order ?? 0,
});

// ─────────── Yükleme ve canlı güncelleme ───────────
let kanal: RealtimeChannel | null = null;
let zamanlayici: ReturnType<typeof setInterval> | undefined;
let bekleyen: ReturnType<typeof setTimeout> | undefined;
let sira = 0;

const durdur = () => {
  if (kanal) supabase.removeChannel(kanal);
  kanal = null;
  clearInterval(zamanlayici);
  clearTimeout(bekleyen);
};

async function katalogYukle(): Promise<any[]> {
  try {
    return await hepsi<any>((a, b) =>
      supabase.from('vehicle_catalog').select('*').order('sort_order').order('name').range(a, b),
    );
  } catch (e) {
    console.warn('Katalog yüklenemedi (SQL henüz çalıştırılmamış olabilir):', e);
    return [];
  }
}

async function yukle(): Promise<void> {
  const benimSira = ++sira;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) { durdur(); degistir({ ...bos, ready: true }); return; }
  const uid = session.user.id;

  const benRow = kontrol(await supabase.from('profiles').select('*').eq('id', uid).maybeSingle());
  if (!benRow) { // profili olmayan Auth kullanıcısı içeri alınmaz
    await supabase.auth.signOut({ scope: 'local' });
    degistir({ ...bos, ready: true });
    throw new Error('Kullanıcı adı veya şifre hatalı.');
  }
  const admin = benRow.role === 'admin';

  const [profiller, alarmlar, ilanlar, loglar, katalog] = await Promise.all([
    admin ? hepsi<any>((a, b) => supabase.from('profiles').select('*').order('created_at').range(a, b)) : Promise.resolve([benRow]),
    hepsi<any>((a, b) => supabase.from('alerts').select('*').order('created_at').order('id').range(a, b)),
    admin ? Promise.resolve([]) : supabase.from('matched_listings').select('*').order('found_at', { ascending: false }).limit(500).then((r) => kontrol(r) ?? []),
    admin ? supabase.from('bot_health_logs').select('*').order('created_at', { ascending: false }).limit(200).then((r) => kontrol(r) ?? []) : Promise.resolve([]),
    katalogYukle(),
  ]);
  if (benimSira !== sira) return; // daha yeni bir yükleme var

  degistir({
    ready: true, sessionId: uid,
    users: profiller.map(toUser), alarms: alarmlar.map(toAlarm),
    listings: ilanlar.map(toListing), logs: loglar.map(toLog),
    catalog: katalog.map(toCatalog),
    tokens: benRow.telegram_chat_id ? {} : db.tokens,
  });
  dinle();
}

const sessizYenile = () => { yukle().catch((e) => console.error(e)); };
const ertele = () => { clearTimeout(bekleyen); bekleyen = setTimeout(sessizYenile, 400); };

function dinle() {
  if (kanal) return;
  supabase.getChannels()
    .filter((c) => c.topic.startsWith('realtime:tilki'))
    .forEach((c) => { supabase.removeChannel(c); });
  kanal = supabase.channel(`tilki-${Date.now()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'matched_listings' }, ertele)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, ertele)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, ertele)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicle_catalog' }, ertele)
    .subscribe();
  zamanlayici = setInterval(sessizYenile, 30000); // Realtime koparsa yedek
}

supabase.auth.onAuthStateChange((event) => {
  // Supabase kilitlenmesini önlemek için çağrı bir sonraki döngüye bırakılır
  if (event === 'INITIAL_SESSION' || event === 'SIGNED_OUT') {
    setTimeout(() => yukle().catch(() => degistir({ ...bos, ready: true })), 0);
  }
});

const uid = () => {
  if (!db.sessionId) throw new Error('Oturum bulunamadı. Yeniden giriş yapın.');
  return db.sessionId;
};

// ─────────── İşlemler ───────────
export const api = {
  async giris(kullanici: string, sifre: string, hatirla: boolean) {
    hatirlaAyarla(hatirla);
    const { error } = await supabase.auth.signInWithPassword({ email: girisEpostasi(kullanici), password: sifre });
    if (error) {
      throw new Error(error.status === 429 ? 'Çok fazla deneme. Birkaç dakika sonra tekrar deneyin.' : 'Kullanıcı adı veya şifre hatalı.');
    }
    await yukle();
  },
  async cikis() {
    durdur();
    await supabase.auth.signOut({ scope: 'local' });
    degistir({ ...bos, ready: true });
  },

  async alarmKaydet(f: Alarm) {
    const satir = fromAlarm(f);
    if (f.id) enAzBir(kontrol(await supabase.from('alerts').update(satir).eq('id', f.id).select('id')));
    else kontrol(await supabase.from('alerts').insert({ ...satir, user_id: uid() }));
    await yukle();
  },
  async alarmDurum(id: string, aktif: boolean) {
    enAzBir(kontrol(await supabase.from('alerts').update({ is_active: aktif }).eq('id', id).select('id')));
    await yukle();
  },
  async alarmSil(id: string) {
    enAzBir(kontrol(await supabase.from('alerts').delete().eq('id', id).select('id')));
    await yukle();
  },

  async ilanGuncelle(id: string, patch: Partial<Pick<Listing, 'okundu' | 'favori' | 'not'>>) {
    const row: Record<string, unknown> = {};
    if (patch.okundu !== undefined) row.is_read = patch.okundu;
    if (patch.favori !== undefined) row.is_favorite = patch.favori;
    if (patch.not !== undefined) row.dealer_note = patch.not;
    enAzBir(kontrol(await supabase.from('matched_listings').update(row).eq('id', id).select('id')));
    degistir({ listings: db.listings.map((l) => (l.id === id ? { ...l, ...patch } : l)) });
  },
  async tumunuOkundu() {
    kontrol(await supabase.from('matched_listings').update({ is_read: true }).eq('user_id', uid()).eq('is_read', false));
    await yukle();
  },
  yenile: sessizYenile,

  async tokenOlustur() {
    const d = kontrol(await supabase.rpc('create_telegram_link_token')) as { token: string; expires_at: string };
    const id = uid();
    const bitis = Date.parse(d.expires_at);
    degistir({ tokens: { [id]: { token: d.token, bitis } } });
    // Bot onayı gelene kadar kısa aralıkla kontrol
    const izle = setInterval(() => {
      const u = db.users.find((x) => x.id === id);
      if (!u || u.tg || Date.now() > bitis || db.tokens[id]?.token !== d.token) return clearInterval(izle);
      sessizYenile();
    }, 3000);
  },
  async sifreDegistir(eski: string, yeni: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.email) throw new Error('Oturum bulunamadı. Yeniden giriş yapın.');
    if (eski === yeni) throw new Error('Yeni şifre mevcut şifreyle aynı olamaz.');
    const gecici = dogrulayici();
    const { error: yanlis } = await gecici.auth.signInWithPassword({ email: user.email, password: eski });
    if (yanlis) throw new Error('Mevcut şifre hatalı.');
    await gecici.auth.signOut({ scope: 'local' });
    const { error } = await supabase.auth.updateUser({ password: yeni });
    if (error) throw new Error('Şifre güncellenemedi. Yeniden giriş yapıp tekrar deneyin.');
  },
  async digerOturumlariKapat() {
    const { error } = await supabase.auth.signOut({ scope: 'others' });
    if (error) throw new Error('Diğer oturumlar kapatılamadı.');
  },

  async galericiEkle(f: { ad: string; telefon: string; kullanici: string; sifre: string; limit: number; bitis: number }) {
    const { error } = await supabase.functions.invoke('create-dealer', {
      body: {
        fullName: f.ad, phone: f.telefon, username: f.kullanici, password: f.sifre,
        alertLimit: f.limit, subscriptionEndsAt: new Date(f.bitis).toISOString(),
      },
    });
    if (error) {
      const detay = await (error as any).context?.json?.().catch(() => null);
      throw new Error(detay?.error ?? 'Galerici oluşturulamadı.');
    }
    await yukle();
  },
  async sureUzat(id: string) {
    kontrol(await supabase.rpc('admin_extend_subscription', { p_user: id, p_days: 30 }));
    await yukle();
  },
  async limitDegistir(id: string, limit: number) {
    enAzBir(kontrol(await supabase.from('profiles').update({ alert_limit: limit }).eq('id', id).select('id')));
    await yukle();
  },
  async telegramSifirla(id: string) {
    kontrol(await supabase.rpc('admin_reset_telegram', { p_user: id }));
    await yukle();
  },
  async askiDegistir(id: string) {
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new Error('Galerici bulunamadı.');
    enAzBir(kontrol(await supabase.from('profiles').update({ status: u.askida ? 'active' : 'suspended' }).eq('id', id).select('id')));
    await yukle();
  },
  async galericiGuncelle(id: string, f: { ad: string; telefon: string }) {
    const ad = f.ad.trim();
    const telefon = f.telefon.trim();
    if (!ad) throw new Error('Ad / Ünvan boş olamaz.');
    if (telefon.replace(/\D/g, '').length < 10) throw new Error('Geçerli bir telefon numarası girin.');
    enAzBir(kontrol(await supabase.from('profiles').update({ full_name: ad, phone: telefon }).eq('id', id).select('id')));
    await yukle();
  },

  // ─────────── Araç Kataloğu (Yalnızca Admin) ───────────
  async katalogEkle(level: CatalogLevel, parentId: string | null, isimler: string[]): Promise<number> {
    const mevcut = new Set(
      db.catalog
        .filter((x) => x.level === level && x.parentId === parentId)
        .map((x) => x.name.toLocaleLowerCase('tr')),
    );
    const eklenecek: { level: CatalogLevel; parent_id: string | null; name: string; sort_order: number }[] = [];
    const gorulen = new Set<string>();
    const baslangic = level === 'category'
      ? Math.max(0, ...db.catalog.filter((x) => x.level === 'category').map((x) => x.sortOrder))
      : 0;

    isimler.forEach((ham) => {
      const name = ham.trim();
      if (!name) return;
      const key = name.toLocaleLowerCase('tr');
      if (mevcut.has(key) || gorulen.has(key)) return;
      gorulen.add(key);
      eklenecek.push({
        level,
        parent_id: parentId,
        name,
        sort_order: level === 'category' ? baslangic + eklenecek.length + 1 : 0,
      });
    });

    if (!eklenecek.length) throw new Error('Eklenecek yeni kayıt yok (hepsi zaten mevcut).');
    kontrol(await supabase.from('vehicle_catalog').insert(eklenecek));
    await yukle();
    return eklenecek.length;
  },
  async katalogGuncelle(id: string, name: string) {
    const temiz = name.trim();
    if (!temiz) throw new Error('İsim boş olamaz.');
    enAzBir(kontrol(await supabase.from('vehicle_catalog').update({ name: temiz }).eq('id', id).select('id')));
    await yukle();
  },
  async katalogSil(id: string) {
    enAzBir(kontrol(await supabase.from('vehicle_catalog').delete().eq('id', id).select('id')));
    await yukle();
  },
};