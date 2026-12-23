import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

export const env = (name: string): string => {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Eksik ortam değişkeni: ${name}`);
  return v;
};

// Yeni secret key; yoksa eski service_role anahtarı. Yalnızca sunucuda bulunur.
const secretKey = (): string => {
  const yeni = Deno.env.get('SUPABASE_SECRET_KEYS');
  return (yeni ? JSON.parse(yeni)['default'] : undefined) ?? env('SUPABASE_SERVICE_ROLE_KEY');
};

export const adminClient = () =>
  createClient(env('SUPABASE_URL'), secretKey(), { auth: { persistSession: false, autoRefreshToken: false } });

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

// Sabit süreli karşılaştırma (zamanlama saldırılarına karşı)
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  let fark = 0;
  for (let i = 0; i < x.length; i++) fark |= x[i] ^ y[i];
  return fark === 0;
}
