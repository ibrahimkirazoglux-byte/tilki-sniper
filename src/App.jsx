import React, { useEffect, useState } from 'react';
import { api, useDb } from './services/supabaseRepository';
import { durumu, tarih } from './lib/format';
import { Button, Dot, Icon, Logo, Toasts, cx } from './ui';
import Login from './views/Login';
import Rehber from './views/Rehber';
import { Alarmlar, Arsiv, Hesap, KilitBanner, Ozet } from './views/Dealer';
import { Durum, Galericiler, Loglar } from './views/Admin';
import Katalog from './views/Katalog';

const MENU = {
  dealer: [
    ['radar', 'Özet & Canlı Radar', 'Radar', 'radar', Ozet],
    ['alarmlar', 'Alarmlarım', 'Alarmlar', 'bell', Alarmlar],
    ['arsiv', 'Arşiv', 'Arşiv', 'archive', Arsiv],
    ['hesap', 'Telegram & Hesap', 'Hesap', 'user', Hesap],
    ['rehber', 'Nasıl Kullanılır?', 'Rehber', 'help', Rehber],
  ],
  admin: [
    ['durum', 'Sistem Durumu', 'Durum', 'pulse', Durum],
    ['galericiler', 'Galerici & Abonelik', 'Galericiler', 'users', Galericiler],
    ['katalog', 'Araç Kataloğu', 'Katalog', 'archive', Katalog],
    ['loglar', 'Sistem Logları', 'Loglar', 'log', Loglar],
  ],
};

const oku = () => { try { return localStorage.getItem('tilki.tema') || 'koyu'; } catch { return 'koyu'; } };

function Shell({ u, temaDugmesi }) {
  const menu = MENU[u.rol];
  const bul = () => (menu.some((m) => m[0] === location.hash.slice(1)) ? location.hash.slice(1) : menu[0][0]);
  const [sekme, setSekme] = useState(bul);
  useEffect(() => {
    const f = () => setSekme(bul());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, [u.rol]);
  const git = (id) => {
    setSekme(id);
    try { history.replaceState(null, '', `#${id}`); } catch { /* korumalı çerçeve */ }
    window.scrollTo(0, 0);
  };
  const [, baslik, , , Sayfa] = menu.find((m) => m[0] === sekme) || menu[0];
  const admin = u.rol === 'admin';
  const d = admin ? 'aktif' : durumu(u);

  return (
    <div className="min-h-[100dvh] md:pl-60">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-line bg-card/85 backdrop-blur-xl pt-[env(safe-area-inset-top)] md:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-line px-4"><Logo size={28} /><span className="font-semibold tracking-tight">Tilki Sniper</span></div>
        <nav aria-label="Ana menü" className="space-y-1 p-2">
          {menu.map(([id, ad, , ikon]) => (
            <button key={id} type="button" aria-current={sekme === id ? 'page' : undefined} onClick={() => git(id)}
              className={cx('relative flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors', sekme === id ? 'bg-acc/15 font-semibold text-tx shadow-[inset_0_0_0_1px_rgba(99,102,241,0.25)]' : 'text-mut hover:bg-raise hover:text-tx')}>
              {sekme === id && <span className="absolute inset-y-2.5 left-0 w-0.5 rounded bg-acc shadow-[0_0_10px_rgba(99,102,241,0.9)]" />}
              <span className={sekme === id ? 'text-acctx' : ''}><Icon n={ikon} /></span>{ad}
            </button>
          ))}
        </nav>
        <div className="mt-auto border-t border-line p-2 pb-[max(8px,env(safe-area-inset-bottom))]">
          <div className="px-3 py-2"><p className="truncate text-sm font-medium">{u.ad}</p><p className="truncate text-xs text-mut">{admin ? 'Yönetici' : `Bitiş: ${tarih(u.bitis)}`}</p></div>
          <Button v="quiet" icon="out" className="w-full !justify-start" onClick={api.cikis}>Çıkış Yap</Button>
        </div>
      </aside>

      <header className="sticky top-[env(safe-area-inset-top)] z-20 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="flex h-14 items-center gap-3 pl-[max(16px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))]">
          <span className="md:hidden"><Logo size={28} /></span>
          <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">{baslik}</h1>
          <span className="flex items-center gap-2 whitespace-nowrap text-xs text-mut">
            <Dot tone={d === 'aktif' ? 'ok' : 'bad'} live={d === 'aktif'} />
            <span className="hidden sm:inline">{admin ? 'Yönetim' : d === 'aktif' ? 'Tarama açık' : 'Hesap kilitli'}</span>
          </span>
          <span className="hidden whitespace-nowrap text-xs text-mut tabular-nums lg:inline">{tarih(Date.now())}</span>
          {temaDugmesi}
          <Button v="quiet" aria-label="Çıkış Yap" className="md:!hidden" onClick={api.cikis}><Icon n="out" /></Button>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] pb-[calc(88px+env(safe-area-inset-bottom))] pt-4 pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] md:pb-8">
        {!admin && <KilitBanner />}
        <Sayfa git={git} />
      </main>

      <nav aria-label="Alt menü" className="fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-card/90 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:hidden" style={{ gridTemplateColumns: `repeat(${menu.length},1fr)` }}>
        {menu.map(([id, , kisa, ikon]) => (
          <button key={id} type="button" aria-current={sekme === id ? 'page' : undefined} onClick={() => git(id)}
            className={cx('relative flex h-16 flex-col items-center justify-center gap-1 text-[11px]', sekme === id ? 'font-semibold text-tx' : 'text-mut')}>
            {sekme === id && <span className="absolute top-0 h-0.5 w-8 rounded bg-acc" />}
            <span className={sekme === id ? 'text-acctx' : ''}><Icon n={ikon} size={21} /></span>{kisa}
          </button>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  const db = useDb();
  const [tema, setTema] = useState(oku);
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'koyu' ? '#07080D' : '#F5F7FC');
    try { localStorage.setItem('tilki.tema', tema); } catch { /* depolama kapalı olabilir */ }
  }, [tema]);
  const temaDugmesi = (
    <Button v="quiet" aria-label={tema === 'koyu' ? 'Açık temaya geç' : 'Koyu temaya geç'} onClick={() => setTema(tema === 'koyu' ? 'acik' : 'koyu')}>
      <Icon n={tema === 'koyu' ? 'sun' : 'moon'} />
    </Button>
  );
  const u = db.users.find((x) => x.id === db.sessionId);
  if (!db.ready) return <div role="status" className="flex min-h-[100dvh] items-center justify-center"><Logo size={48} /><span className="sr-only">Yükleniyor</span></div>;
  return <Toasts>{u ? <Shell key={u.id} u={u} temaDugmesi={temaDugmesi} /> : <Login temaDugmesi={temaDugmesi} />}</Toasts>;
}