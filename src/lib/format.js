const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
export const DAY = 86400000;

export const sayi = (n) => (n === '' || n == null ? '' : Number(n).toLocaleString('tr-TR'));
export const tl = (n) => `${sayi(n)} TL`;
export const km = (n) => `${sayi(n)} km`;
export const rakam = (s) => {
  const d = String(s).replace(/\D/g, '').slice(0, 11);
  return d === '' ? '' : Number(d);
};
export const tarih = (ts) => {
  const d = new Date(ts);
  return `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}`;
};
export const saat = (ts) => new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const gecenSure = (ts, now = Date.now()) => {
  const s = Math.max(0, Math.floor((now - ts) / 1000));
  if (s < 60) return `${s} sn önce`;
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} sa önce`;
  return `${Math.floor(s / 86400)} gün önce`;
};
const gunBasi = (ts) => new Date(ts).setHours(0, 0, 0, 0);
export const kalanGun = (bitis) => Math.round((gunBasi(bitis) - gunBasi(Date.now())) / DAY);
export const bugunMu = (ts) => gunBasi(ts) === gunBasi(Date.now());
export const inputTarih = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const tarihtenTs = (s) => new Date(`${s}T23:59:00`).getTime();
export const kucuk = (s) => String(s).toLocaleLowerCase('tr-TR');

export const durumu = (u) => (u.askida ? 'askida' : kalanGun(u.bitis) < 0 ? 'doldu' : 'aktif');

const rastgele = (alfabe, n) => {
  const out = [];
  const sinir = 256 - (256 % alfabe.length);
  while (out.length < n) {
    const b = crypto.getRandomValues(new Uint8Array(1))[0];
    if (b < sinir) out.push(alfabe[b % alfabe.length]);
  }
  return out.join('');
};
export const sifreUret = () => {
  const gruplar = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '!@#$%*?'];
  const chars = [...gruplar.map((g) => rastgele(g, 1)), ...rastgele(gruplar.join(''), 10)];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
};
