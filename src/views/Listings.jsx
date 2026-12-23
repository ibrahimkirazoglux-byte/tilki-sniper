import React, { useState } from 'react';
import { api } from '../services/supabaseRepository';
import { gecenSure, km, tl, tarih, sayi } from '../lib/format';
import { Badge, Button, Icon, Input, cx, useAct, useNow } from '../ui';

const Rozetler = ({ l }) => (
  <>
    {l.dusus > 0 && <Badge tone="ok">Fiyat Düştü (-{sayi(l.dusus)} TL)</Badge>}
    {l.piyasaAlti && <Badge tone="acc">Piyasa Altı</Badge>}
  </>
);

const Git = ({ l, act }) => (
  <a href={l.url} target="_blank" rel="noopener noreferrer" onClick={() => act(api.ilanGuncelle(l.id, { okundu: true }))}
    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-acc/50 px-3 text-sm font-medium text-acctx hover:bg-acc/10">
    İlana Git <Icon n="ext" size={14} />
  </a>
);

function Not({ l, act }) {
  const [v, setV] = useState(l.not);
  const kaydet = (e) => { e.preventDefault(); act(api.ilanGuncelle(l.id, { not: v.trim() }), v.trim() ? 'Not kaydedildi' : 'Not silindi'); setV(v.trim()); };
  return (
    <form onSubmit={kaydet} className="flex min-w-0 gap-2">
      <Input aria-label={`${l.baslik} için galerici notu`} placeholder="Galerici notu ekle…" maxLength={140} value={v} onChange={(e) => setV(e.target.value)} />
      <Button type="submit" disabled={v.trim() === l.not}>Kaydet</Button>
    </form>
  );
}

export function ListingRow({ l, arsiv, alarmAd }) {
  const act = useAct();
  const now = useNow(15000);
  const yeni = now - l.ts < 60000;
  return (
    <li className={cx('border-b border-line px-4 py-3 last:border-0 hover:bg-raise/60', yeni && 'bg-acc/5')}>
      <div className="grid gap-x-4 gap-y-2 wide:grid-cols-[minmax(0,1fr)_52px_100px_128px_150px_auto] wide:items-center">
        <div className="min-w-0">
          <div className="flex items-start gap-2">
            {!l.okundu && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-acc" title="Okunmadı" />}
            <p className={cx('min-w-0 text-sm', l.okundu ? 'font-medium' : 'font-semibold')}>{l.baslik}</p>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge>{alarmAd || l.alarmAd}</Badge>
            <Rozetler l={l} />
            <span className="font-mono text-[11px] text-mut">{l.no}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm tabular-nums wide:contents">
          <span>{l.yil}</span>
          <span className="wide:text-right">{km(l.km)}</span>
          <span className="font-semibold wide:text-right">{tl(l.fiyat)}</span>
          <span className="min-w-0 text-mut">
            <span className="block">{l.il} / {l.ilce}</span>
            <span className="block text-xs">{gecenSure(l.ts, now)}{arsiv && ` · ${tarih(l.ts)}`}</span>
          </span>
        </div>
        <div className="flex items-center justify-end gap-1.5">
          {arsiv && (
            <>
              <Button v="quiet" aria-pressed={l.favori} aria-label={l.favori ? 'Favoriden çıkar' : 'Favoriye ekle'} className={l.favori ? '!text-acc' : ''}
                onClick={() => act(api.ilanGuncelle(l.id, { favori: !l.favori }), l.favori ? 'Favorilerden çıkarıldı' : 'Favorilere eklendi')}>
                <Icon n="star" fill={l.favori} />
              </Button>
              <Button v="quiet" aria-pressed={l.okundu} aria-label={l.okundu ? 'Okunmadı yap' : 'Okundu yap'} title={l.okundu ? 'Okunmadı yap' : 'Okundu yap'} className={l.okundu ? '!text-ok' : ''}
                onClick={() => act(api.ilanGuncelle(l.id, { okundu: !l.okundu }))}>
                <Icon n="check" />
              </Button>
            </>
          )}
          <Git l={l} act={act} />
        </div>
      </div>
      {arsiv && <div className="mt-2 max-w-2xl"><Not l={l} act={act} /></div>}
    </li>
  );
}

export const ListingHead = () => (
  <div className="hidden grid-cols-[minmax(0,1fr)_52px_100px_128px_150px_auto] gap-x-4 border-b border-line px-4 py-2 text-[11px] font-medium text-mut wide:grid">
    <span>İlan / Eşleşen alarm</span><span>Yıl</span><span className="text-right">KM</span><span className="text-right">Fiyat</span><span>Konum / Süre</span><span className="w-[104px]" />
  </div>
);
