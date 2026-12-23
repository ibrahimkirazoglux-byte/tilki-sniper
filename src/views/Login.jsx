import React, { useState } from 'react';
import { api } from '../services/supabaseRepository';
import { Button, Card, Field, Icon, Input, Logo } from '../ui';

export default function Login({ temaDugmesi }) {
  const [k, setK] = useState('');
  const [s, setS] = useState('');
  const [goster, setGoster] = useState(false);
  const [hatirla, setHatirla] = useState(false);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);

  const gonder = async (e) => {
    e.preventDefault();
    setHata('');
    setBekle(true);
    try { await api.giris(k, s, hatirla); }
    catch (err) { setHata(err.message); setBekle(false); }
  };

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center py-16 pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))]">
      <div className="absolute right-3 top-3">{temaDugmesi}</div>
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo size={56} />
          <h1 className="mt-3 text-xl font-semibold tracking-tight">Tilki Araç Kovalama Sniper</h1>
          <p className="mt-1 text-sm text-mut">VIP galerici paneli</p>
        </div>
        <Card className="p-5">
          <form onSubmit={gonder} className="space-y-3.5" noValidate>
            <Field label="Kullanıcı Adı / E-posta">
              <Input id="kullanici" autoComplete="username" autoCapitalize="none" spellCheck="false" value={k} onChange={(e) => setK(e.target.value)} />
            </Field>
            <div>
              <label htmlFor="sifre" className="mb-1 block text-xs font-medium text-mut">Şifre</label>
              <div className="flex gap-2">
                <Input id="sifre" type={goster ? 'text' : 'password'} autoComplete="current-password" value={s} onChange={(e) => setS(e.target.value)} />
                <Button aria-label={goster ? 'Şifreyi gizle' : 'Şifreyi göster'} onClick={() => setGoster(!goster)}><Icon n={goster ? 'eyeoff' : 'eye'} /></Button>
              </div>
            </div>
            <label className="flex min-h-[44px] items-center gap-3 text-sm">
              <input type="checkbox" className="h-5 w-5 accent-[#F97316]" checked={hatirla} onChange={(e) => setHatirla(e.target.checked)} />
              Beni Hatırla
            </label>
            {hata && <p role="alert" className="rounded-md border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">{hata}</p>}
            <Button v="primary" type="submit" className="w-full" disabled={bekle}>Giriş Yap</Button>
          </form>
        </Card>
        <p className="mt-4 flex items-start justify-center gap-2 text-center text-xs leading-5 text-mut">
          <Icon n="lock" size={14} />
          <span>Kapalı devre VIP sistemdir. Hesap erişimi yalnızca yönetici tarafından tanımlanır.</span>
        </p>
      </div>
    </main>
  );
}
