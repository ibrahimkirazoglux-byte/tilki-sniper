import React, { useEffect, useState } from 'react';
import { api, useDb } from '../services/supabaseRepository';
import { BOT_USERNAME, TOKEN_TTL_MS, telegramLink } from '../config';
import { bugunMu, durumu, kalanGun, kucuk, sayi, tarih, tl, km } from '../lib/format';
import { Badge, Button, Card, Chip, Confirm, CopyButton, Dot, Empty, Field, Icon, Input, PanelHead, Select, Switch, cx, useAct, useNow } from '../ui';
import { ListingHead, ListingRow } from './Listings';
import AlarmModal from './AlarmModal';

const useBen = () => {
  const db = useDb();
  const u = db.users.find((x) => x.id === db.sessionId);
  const alarms = db.alarms.filter((a) => a.sahip === u.id);
  const listings = db.listings.filter((l) => l.sahip === u.id);
  return { db, u, alarms, listings, kilitli: durumu(u) !== 'aktif' };
};

const Kpi = ({ label, value, sub, children }) => (
  <Card className="flex flex-col gap-1 p-3.5">
    <p className="text-xs text-mut">{label}</p>
    <p className="text-xl font-semibold leading-7 tabular-nums">{value}</p>
    <div className="mt-auto flex flex-wrap items-center gap-2 text-xs text-mut tabular-nums">{sub}{children}</div>
  </Card>
);

export function Ozet({ git }) {
  const { u, alarms, listings, kilitli } = useBen();
  const [durdu, setDurdu] = useState(false);
  const aktif = alarms.filter((a) => a.aktif).length;
  const kalan = kalanGun(u.bitis);
  useEffect(() => {
    if (durdu || kilitli) return;
    const t = setInterval(api.yenile, 25000);
    return () => clearInterval(t);
  }, [durdu, kilitli]);
  const canli = !durdu && !kilitli && aktif > 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
        <Kpi label="Aktif Alarmlar" value={`${aktif} / ${u.limit} Limit`} sub={`${alarms.length} kurulu alarm`} />
        <Kpi label="Bugün Yakalananlar" value={listings.filter((l) => bugunMu(l.ts)).length} sub={`${listings.filter((l) => !l.okundu).length} okunmamış`} />
        <Kpi label="Abonelik Durumu" value={u.askida ? 'Askıda' : kalan < 0 ? 'Süresi doldu' : `${kalan} gün kaldı`} sub={`Bitiş: ${tarih(u.bitis)}`} />
        <Card className="flex flex-col items-start gap-1 p-3.5">
          <p className="text-xs text-mut">Telegram Bağlantısı</p>
          <div className="flex h-7 items-center"><Badge tone={u.tg ? 'ok' : 'warn'}>{u.tg ? 'Bağlı' : 'Bağlı Değil'}</Badge></div>
          <Button v={u.tg ? 'quiet' : 'primary'} className={cx('mt-auto', u.tg && '-ml-3')} onClick={() => git('hesap')}>{u.tg ? 'Ayrıntılar' : 'Hemen Bağla'}</Button>
        </Card>
      </div>

      <Card>
        <PanelHead title="Son Yakalanan İlanlar" sub="Yeni eşleşmeler otomatik düşer">
          <span className="flex items-center gap-2 text-xs text-mut"><Dot tone={canli ? 'acc' : 'warn'} live={canli} />{canli ? 'Radar canlı' : 'Radar beklemede'}</span>
          <Button disabled={kilitli} onClick={() => setDurdu(!durdu)}>{durdu ? 'Akışı sürdür' : 'Akışı duraklat'}</Button>
        </PanelHead>
        {listings.length ? (
          <>
            <ListingHead />
            <ul>{listings.slice(0, 12).map((l) => <ListingRow key={l.id} l={l} alarmAd={alarms.find((a) => a.id === l.alarmId)?.ad} />)}</ul>
            <div className="border-t border-line p-2 text-center"><Button v="quiet" onClick={() => git('arsiv')}>Tüm arşivi aç ({listings.length})</Button></div>
          </>
        ) : <Empty title="Henüz yakalanan ilan yok">Bir alarm kurduğunuzda eşleşen ilanlar burada listelenir.</Empty>}
      </Card>
    </div>
  );
}

const ozetEtiketleri = (a) => {
  const aralik = (x, y, f = (v) => v) => (x !== '' && y !== '' ? `${f(x)} – ${f(y)}` : x !== '' ? `${f(x)} ve üzeri` : y !== '' ? `en çok ${f(y)}` : null);
  return [
    a.kategori,
    [a.marka, a.model, a.paket].filter(Boolean).join(' · '),
    aralik(a.yilMin, a.yilMax),
    aralik(a.kmMin, a.kmMax, km),
    aralik(a.fiyatMin, a.fiyatMax, tl),
    a.vites !== 'Tümü' && a.vites,
    a.yakit !== 'Tümü' && a.yakit,
    a.renk,
    a.iller.length ? (a.iller.length > 3 ? `${a.iller.length} il` : a.iller.join(', ')) : 'Tüm iller',
    a.hasarsiz && 'Ağır Hasar Kayıtsız',
    a.sahibinden && 'Sahibinden',
    a.fiyatDususu && 'Fiyat düşüşü',
    ...a.dahil.map((w) => `+ ${w}`),
    ...a.haric.map((w) => `− ${w}`),
  ].filter(Boolean);
};

export function Alarmlar() {
  const { u, alarms, listings, kilitli } = useBen();
  const [modal, setModal] = useState(null); // {alarm}
  const [silinecek, setSil] = useState(null);
  const act = useAct();
  const dolu = alarms.length >= u.limit;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-mut tabular-nums">{alarms.length} / {u.limit} alarm hakkı kullanılıyor</p>
        <Button v="primary" icon="plus" disabled={dolu || kilitli} onClick={() => setModal({})}>Yeni Alarm Oluştur</Button>
      </div>
      {dolu && !kilitli && (
        <div role="status" className="rounded-lg border border-warn/30 bg-warn/10 px-4 py-3 text-sm text-warn">
          Paket limitine ulaştınız ({u.limit} alarm). Yeni alarm için bir alarmı silin veya yöneticinizden limit artışı isteyin.
        </div>
      )}
      {!alarms.length && <Card><Empty title="Kurulu alarm yok">“Yeni Alarm Oluştur” ile ilk sniper kuralınızı tanımlayın.</Empty></Card>}
      <div className="grid gap-3 xl:grid-cols-2">
        {alarms.map((a) => {
          const acik = a.aktif && !kilitli;
          return (
            <Card key={a.id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold">{a.ad}</h3>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-mut"><Dot tone={acik ? 'ok' : 'warn'} />{kilitli ? 'Kilitli' : a.aktif ? 'Aktif' : 'Pasif'} · <span className="tabular-nums">{listings.filter((l) => l.alarmId === a.id).length} araç yakalandı</span></p>
                </div>
                <Switch on={acik} disabled={kilitli} label={`${a.ad} alarmı aktif`} onChange={(v) => act(api.alarmDurum(a.id, v), v ? 'Alarm aktifleştirildi' : 'Alarm duraklatıldı')} />
              </div>
              <div className="my-3 flex flex-wrap gap-1.5">{ozetEtiketleri(a).map((t, i) => <Badge key={i} className="!whitespace-normal">{t}</Badge>)}</div>
              <div className="mt-auto flex justify-end gap-2 border-t border-line pt-3">
                <Button disabled={kilitli} onClick={() => setModal({ alarm: a })}>Düzenle</Button>
                <Button v="danger" onClick={() => setSil(a)}>Sil</Button>
              </div>
            </Card>
          );
        })}
      </div>
      {modal && <AlarmModal alarm={modal.alarm} onClose={() => setModal(null)} />}
      {silinecek && (
        <Confirm title="Alarm silinsin mi?" action="Alarmı Sil" onClose={() => setSil(null)} onConfirm={() => act(api.alarmSil(silinecek.id), 'Alarm silindi')}>
          “{silinecek.ad}” kalıcı olarak silinir. Daha önce yakalanan ilanlar arşivde kalır.
        </Confirm>
      )}
    </div>
  );
}

export function Arsiv() {
  const { alarms, listings } = useBen();
  const [q, setQ] = useState('');
  const [alarm, setAlarm] = useState('');
  const [dusen, setDusen] = useState(false);
  const [fav, setFav] = useState(false);
  const [okuma, setOkuma] = useState('tum');
  const act = useAct();
  const adi = (l) => alarms.find((a) => a.id === l.alarmId)?.ad || l.alarmAd;
  const adlar = [...new Set([...alarms.map((a) => a.ad), ...listings.map(adi)])];
  const sonuc = listings.filter((l) =>
    (!q || kucuk(`${l.baslik} ${l.il} ${l.ilce} ${l.yil} ${l.no} ${l.not}`).includes(kucuk(q.trim()))) &&
    (!alarm || adi(l) === alarm) && (!dusen || l.dusus > 0) && (!fav || l.favori) &&
    (okuma === 'tum' || (okuma === 'okundu') === l.okundu));
  const filtreli = q || alarm || dusen || fav || okuma !== 'tum';

  return (
    <div className="space-y-3">
      <Card className="space-y-2 p-3">
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_220px_180px]">
          <Input type="search" aria-label="Arşivde ara" placeholder="Model, il, ilan no veya not ara…" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select aria-label="Alarm filtresi" value={alarm} onChange={(e) => setAlarm(e.target.value)} options={[['', 'Tüm alarmlar'], ...adlar.map((a) => [a, a])]} />
          <Select aria-label="Okunma filtresi" value={okuma} onChange={(e) => setOkuma(e.target.value)} options={[['tum', 'Okundu + Okunmadı'], ['okunmadi', 'Okunmadı'], ['okundu', 'Okundu']]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip on={dusen} onClick={() => setDusen(!dusen)}>Sadece Fiyatı Düşenler</Chip>
          <Chip on={fav} onClick={() => setFav(!fav)}><Icon n="star" size={14} />Sadece Favoriler</Chip>
          {filtreli && <Button v="quiet" onClick={() => { setQ(''); setAlarm(''); setDusen(false); setFav(false); setOkuma('tum'); }}>Filtreleri temizle</Button>}
        </div>
      </Card>
      <Card>
        <PanelHead title="Yakalanan İlanlar" sub={`${sonuc.length} / ${listings.length} ilan gösteriliyor`}>
          <Button disabled={!listings.some((l) => !l.okundu)} onClick={() => act(api.tumunuOkundu(), 'Tüm ilanlar okundu işaretlendi')}>Tümünü okundu yap</Button>
        </PanelHead>
        {sonuc.length ? <><ListingHead /><ul>{sonuc.map((l) => <ListingRow key={l.id} l={l} arsiv alarmAd={adi(l)} />)}</ul></>
          : <Empty title="İlan bulunamadı">{listings.length ? 'Filtreleri gevşetip yeniden deneyin.' : 'Yakalanan ilanlar burada arşivlenir.'}</Empty>}
      </Card>
    </div>
  );
}

function TelegramKarti() {
  const { db, u } = useBen();
  const act = useAct();
  const now = useNow(1000);
  const t = db.tokens[u.id];
  const kalan = t ? Math.min(TOKEN_TTL_MS / 1000, Math.max(0, Math.ceil((t.bitis - now) / 1000))) : 0;

  return (
    <Card>
      <PanelHead title="Tek Tıkla Telegram Bağla" sub={`Bildirim botu: @${BOT_USERNAME}`}>
        <Badge tone={u.tg ? 'ok' : 'warn'}>{u.tg ? 'Bağlı' : 'Bağlı Değil'}</Badge>
      </PanelHead>
      <div className="space-y-3 p-4">
        {u.tg ? (
          <>
            <div><p className="text-xs text-mut">Bağlı Telegram hesabı</p><p className="text-lg font-semibold">{u.tg}</p></div>
            <p className="flex items-start gap-2 rounded-md border border-line bg-raise px-3 py-2.5 text-sm"><Icon n="lock" size={16} />Tek Hesap Kilidi Aktif (Değişiklik için yönetici onayı gerekir)</p>
          </>
        ) : !t ? (
          <>
            <p className="text-sm text-mut">10 dakika geçerli, tek kullanımlık bir bağlantı kodu üretilir. Telegram açılınca “Başlat” düğmesine basmanız yeterlidir.</p>
            <Button v="primary" icon="send" onClick={() => act(api.tokenOlustur(), 'Bağlantı kodu üretildi')}>Telegram Bağla</Button>
          </>
        ) : kalan > 0 ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3 rounded-md border border-line bg-raise p-3">
              <div><p className="text-xs text-mut">Tek kullanımlık kod</p><p className="select-all font-mono text-2xl font-semibold tracking-wider">{t.token}</p></div>
              <div className="text-right"><p className="text-xs text-mut">Kalan süre</p><p className="font-mono text-2xl font-semibold tabular-nums text-acctx">{String(Math.floor(kalan / 60)).padStart(2, '0')}:{String(kalan % 60).padStart(2, '0')}</p></div>
            </div>
            <a href={telegramLink(t.token)} target="_blank" rel="noopener noreferrer" className="flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-acc px-4 text-sm font-semibold text-[#0B0E14] hover:brightness-110"><Icon n="send" size={16} />Telegram’da Aç</a>
            <p className="select-all break-all font-mono text-xs text-mut">{telegramLink(t.token)}</p>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={telegramLink(t.token)} label="Bağlantıyı kopyala" />
              <Button onClick={() => act(api.tokenOlustur(), 'Yeni kod üretildi, eskisi geçersiz')}>Yeni kod üret</Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-warn">Kodun süresi doldu.</p>
            <Button v="primary" onClick={() => act(api.tokenOlustur(), 'Bağlantı kodu üretildi')}>Yeni kod üret</Button>
          </>
        )}
      </div>
    </Card>
  );
}

const cihazAdi = () => {
  const a = navigator.userAgent;
  const os = /iPhone|iPad/.test(a) ? 'iOS' : /Android/.test(a) ? 'Android' : /Windows/.test(a) ? 'Windows' : /Mac/.test(a) ? 'macOS' : 'Linux';
  const br = /Edg\//.test(a) ? 'Edge' : /Firefox|FxiOS/.test(a) ? 'Firefox' : /Chrome|CriOS/.test(a) ? 'Chrome' : /Safari/.test(a) ? 'Safari' : 'Tarayıcı';
  return `${os} · ${br}`;
};

export function Hesap() {
  const { u } = useBen();
  const act = useAct();
  const [f, setF] = useState({ eski: '', yeni: '', tekrar: '' });
  const [hata, setHata] = useState('');
  const set = (k) => ({ value: f[k], type: 'password', onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const gonder = async (e) => {
    e.preventDefault();
    const h = f.yeni.length < 10 || !/[A-ZÇĞİÖŞÜ]/.test(f.yeni) || !/\d/.test(f.yeni) ? 'Yeni şifre en az 10 karakter olmalı, büyük harf ve rakam içermeli.'
      : f.yeni !== f.tekrar ? 'Yeni şifreler eşleşmiyor.' : '';
    setHata(h);
    if (!h && (await act(api.sifreDegistir(f.eski, f.yeni), 'Şifreniz güncellendi'))) setF({ eski: '', yeni: '', tekrar: '' });
  };

  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      <TelegramKarti />
      <div className="min-w-0 space-y-3">
        <Card>
          <PanelHead title="Şifre Değiştir" sub={`${u.ad} · ${u.kullanici}`} />
          <form onSubmit={gonder} className="space-y-3 p-4" noValidate>
            <Field label="Mevcut şifre"><Input autoComplete="current-password" {...set('eski')} /></Field>
            <Field label="Yeni şifre"><Input autoComplete="new-password" {...set('yeni')} /></Field>
            <Field label="Yeni şifre (tekrar)"><Input autoComplete="new-password" {...set('tekrar')} /></Field>
            {hata && <p role="alert" className="text-sm text-bad">{hata}</p>}
            <Button type="submit" v="primary" disabled={!f.eski || !f.yeni || !f.tekrar}>Şifreyi Güncelle</Button>
          </form>
        </Card>
        <Card>
          <PanelHead title="Oturumlar ve Cihazlar" />
          <ul className="divide-y divide-line">
            <li className="flex items-center justify-between gap-3 px-4 py-3">
              <div><p className="text-sm font-medium">{cihazAdi()}</p><p className="text-xs text-mut">Bu cihaz · {tarih(Date.now())}</p></div>
              <Badge tone="ok">Aktif</Badge>
            </li>
            <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <p className="min-w-0 text-sm text-mut">Başka cihazlarda açık oturumlarınız varsa kapatabilirsiniz.</p>
              <Button v="danger" onClick={() => act(api.digerOturumlariKapat(), 'Diğer oturumlar sonlandırıldı')}>Diğerlerini Sonlandır</Button>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

export function KilitBanner() {
  const { u } = useBen();
  const d = durumu(u);
  if (d === 'aktif') return null;
  return (
    <div role="alert" className="mb-4 flex items-start gap-3 rounded-lg border border-bad/40 bg-bad/10 px-4 py-3 text-sm">
      <span className="text-bad"><Icon n="lock" /></span>
      <p><strong className="text-bad">{d === 'askida' ? 'Hesabınız askıya alındı.' : `Aboneliğiniz ${tarih(u.bitis)} tarihinde sona erdi.`}</strong> Alarm oluşturma, düzenleme ve aktifleştirme kilitli; bildirim gönderilmiyor. Erişimi açmak için yöneticinizle görüşün.</p>
    </div>
  );
}
