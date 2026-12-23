import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error('.env.local içinde VITE_SUPABASE_URL ve VITE_SUPABASE_PUBLISHABLE_KEY tanımlayın.');

// "Beni Hatırla": işaretliyse oturum kalıcı, değilse sekme kapanınca biter.
const HATIRLA = 'tilki.hatirla';
const dene = <T,>(f: () => T, yedek: T): T => { try { return f(); } catch { return yedek; } };
export const hatirlaAyarla = (v: boolean) => dene(() => localStorage.setItem(HATIRLA, v ? '1' : '0'), undefined);

const storage = {
  getItem: (k: string) => dene(() => sessionStorage.getItem(k) ?? localStorage.getItem(k), null),
  setItem: (k: string, v: string) => dene(() => {
    const kalici = localStorage.getItem(HATIRLA) === '1';
    (kalici ? localStorage : sessionStorage).setItem(k, v);
    (kalici ? sessionStorage : localStorage).removeItem(k);
  }, undefined),
  removeItem: (k: string) => dene(() => { localStorage.removeItem(k); sessionStorage.removeItem(k); }, undefined),
};

export const supabase = createClient(url, key, { auth: { storage, detectSessionInUrl: false } });

// Mevcut şifreyi doğrulamak için oturum saklamayan ayrı istemci
export const dogrulayici = () =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'tilki.dogrulama' } });

export const girisEpostasi = (kullanici: string) => {
  const k = kullanici.trim().toLowerCase();
  return k.includes('@') ? k : `${k}@${import.meta.env.VITE_LOGIN_DOMAIN || 'tilki.local'}`;
};
