import React, { useState } from 'react';
import { api, useDb } from '../services/supabaseRepository';
import { DAY, durumu, gecenSure, inputTarih, kalanGun, kucuk, saat, sifreUret, tarih, tarihtenTs } from '../lib/format';
import { Badge, Button, Card, Chip, Confirm, CopyButton, Dot, Empty, Field, Input, Modal, PanelHead, Select, useAct, useNow, useToast } from '../ui';

const galericiler = (db) => db.users.filter((u) => u.rol === 'dealer');
const DurumRozeti = ({ u }) => {
  const d = durumu(u);
  if (d === 'askida') return <Badge tone="warn">Askıda</Badge>;
  if (d === 'doldu') return <Badge tone="bad">Süresi Doldu</Badge>;
  return <Badge tone="ok">Aktif</Badge>;
};
const Sure = ({ u }) => {
  const k = kalanGun(u.bitis);
  return (
    <span className="tabular-nums">
      {tarih(u.bitis)}
      <span className={`block text-xs ${k < 0 ? 'text-bad' : k <= 5 ? 'text-warn' : 'text-mut'}`}>{k < 0 ? `${-k} gün önce doldu` : k === 0 ? 'Bugün doluyor' : `${k} gün kaldı`}</span>
    </span>
  );
};

export function Durum({ git }) {
  const db = useDb();
  const act = useAct();
  const now = useNow(1000);
  const tarama = db.logs.find((l) => l.tur === 'Tarama');
  const uyari = !tarama || now - tarama.ts > 5 * 60000 || tarama.seviye !== 'basarili';
  const list = galericiler(db);
  const yakin = list.filter((u) => durumu(u) === 'aktif' && kalanGun(u.bitis) <= 5).sort((a, b) => a.bitis - b.bitis);
  const metrik = [
    ['Son tarama', tarama ? gecenSure(tarama.ts, now) : 'Kayıt yok'],
    ['Tarama hızı', tarama?.hiz != null ? `${tarama.hiz} ilan/dk` : '—'],
    ['Toplam aktif galerici', list.filter((u) => durumu(u) === 'aktif').length],
    ['5 gün içinde dolacak', yakin.length],
    ['Toplam kurulu alarm', db.alarms.length],
  ];
  return (
    <div className="space-y-4">
      <Card>
        <PanelHead title="Sniper Motoru" sub="Son 5 dakikada tur gelmezse uyarı verir">
          <Badge tone={uyari ? 'warn' : 'ok'}><Dot tone={uyari ? 'warn' : 'ok'} live />{uyari ? 'Uyarı' : 'Çalışıyor'}</Badge>
        </PanelHead>
        {uyari && <p className="border-b border-line bg-warn/10 px-4 py-2.5 text-sm text-warn">Tarama motorundan sağlıklı bir tur alınamadı. Sistem loglarını kontrol edin.</p>}
        <dl className="grid grid-cols-2 gap-px bg-line md:grid-cols-5">
          {metrik.map(([k, v], i) => (
            <div key={k} className={`bg-card p-3.5 ${i === 4 ? 'col-span-2 md:col-span-1' : ''}`}><dt className="text-xs text-mut">{k}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{v}</dd></div>
          ))}
        </dl>
      </Card>
      <Card>
        <PanelHead title="Süresi Yaklaşan Abonelikler"><Button onClick={() => git('galericiler')}>Tüm galericiler</Button></PanelHead>
        {yakin.length ? (
          <ul className="divide-y divide-line">
            {yakin.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0"><p className="text-sm font-semibold">{u.ad}</p><p className="select-all text-xs text-mut tabular-nums">{u.telefon}</p></div>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <Sure u={u} />
                  <CopyButton text={u.telefon} label="Telefon" />
                  <Button v="primary" onClick={() => act(api.sureUzat(u.id), `${u.ad}: süre 30 gün uzatıldı`)}>+30 Gün Uzat</Button>
                </div>
              </li>
            ))}
          </ul>
        ) : <Empty title="Yaklaşan bitiş yok">Önümüzdeki 5 gün içinde dolacak abonelik bulunmuyor.</Empty>}
      </Card>
    </div>
  );
}

const PAKETLER = [['5', '5 alarm'], ['10', '10 alarm'], ['20', '20 alarm'], ['ozel', 'Özel']];
const useLimit = (ilk) => {
  const [sec, setSec] = useState(PAKETLER.some((p) => p[0] === String(ilk)) ? String(ilk) : 'ozel');
  const [ozel, setOzel] = useState(String(ilk));
  const deger = sec === 'ozel' ? Number(ozel) : Number(sec);
  const alan = (
    <div className="space-y-2">
      <Field label="Paket Alarm Limiti"><Select value={sec} onChange={(e) => setSec(e.target.value)} options={PAKETLER} /></Field>
      {sec === 'ozel' && <Field label="Özel limit (1–500)"><Input inputMode="numeric" value={ozel} onChange={(e) => setOzel(e.target.value.replace(/\D/g, ''))} /></Field>}
    </div>
  );
  return [deger, alan, Number.isInteger(deger) && deger >= 1 && deger <= 500];
};

function YeniGalerici({ onClose }) {
  const [f, setF] = useState({ ad: '', telefon: '', kullanici: '', sifre: '', bitis: inputTarih(Date.now() + 30 * DAY) });
  const [limit, limitAlani, limitOk] = useLimit(10);
  const [hata, setHata] = useState('');
  const toast = useToast();
  const txt = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const kaydet = async (e) => {
    e.preventDefault();
    const h = !f.ad.trim() ? 'Ad Soyad veya galeri adı zorunludur.'
      : f.telefon.replace(/\D/g, '').length < 10 ? 'Geçerli bir telefon numarası girin.'
      : !/^\S{4,}$/.test(f.kullanici.trim()) ? 'Kullanıcı adı en az 4 karakter olmalı ve boşluk içermemeli.'
      : f.sifre.length < 10 ? 'Geçici şifre en az 10 karakter olmalı.'
      : !limitOk ? 'Alarm limiti 1 ile 500 arasında olmalı.'
      : !f.bitis || f.bitis < inputTarih(Date.now()) ? 'Bitiş tarihi bugünden önce olamaz.' : '';
    setHata(h);
    if (h) return;
    try {
      await api.galericiEkle({ ...f, ad: f.ad.trim(), kullanici: f.kullanici.trim(), limit, bitis: tarihtenTs(f.bitis) });
      toast(`${f.ad.trim()} eklendi`);
      onClose();
    } catch (err) { setHata(err.message); }
  };
  return (
    <Modal title="Yeni Galerici Ekle" onClose={onClose} footer={<><Button onClick={onClose}>Vazgeç</Button><Button v="primary" type="submit" form="galerici-form">Galericiyi Ekle</Button></>}>
      <form id="galerici-form" onSubmit={kaydet} className="space-y-3" noValidate>
        {hata && <p role="alert" className="rounded-md border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">{hata}</p>}
        <Field label="Ad Soyad / Galeri Adı"><Input {...txt('ad')} /></Field>
        <Field label="Telefon"><Input type="tel" inputMode="tel" placeholder="05xx xxx xx xx" {...txt('telefon')} /></Field>
        <Field label="Kullanıcı Adı / E-posta"><Input autoCapitalize="none" autoComplete="off" {...txt('kullanici')} /></Field>
        <Field label="Geçici Şifre"><Input autoComplete="off" spellCheck="false" className="font-mono" {...txt('sifre')} /></Field>
        <div className="flex flex-wrap gap-2">
          <Button icon="lock" onClick={() => setF({ ...f, sifre: sifreUret() })}>Güvenli şifre üret</Button>
          {f.sifre && <CopyButton text={f.sifre} label="Şifreyi kopyala" />}
        </div>
        {limitAlani}
        <Field label="Abonelik Bitiş Tarihi" hint={f.bitis ? tarih(tarihtenTs(f.bitis)) : null}><Input type="date" min={inputTarih(Date.now())} {...txt('bitis')} /></Field>
      </form>
    </Modal>
  );
}

function LimitModal({ u, onClose }) {
  const [limit, alan, ok] = useLimit(u.limit);
  const act = useAct();
  return (
    <Modal title="Limit Düzenle" onClose={onClose} footer={<><Button onClick={onClose}>Vazgeç</Button><Button v="primary" disabled={!ok} onClick={async () => (await act(api.limitDegistir(u.id, limit), `${u.ad}: limit ${limit} oldu`)) && onClose()}>Limiti Kaydet</Button></>}>
      <p className="mb-3 text-sm text-mut">{u.ad} · mevcut limit {u.limit}</p>
      {alan}
    </Modal>
  );
}
function BilgiModal({ u, onClose }) {
  const [ad, setAd] = useState(u.ad);
  const [telefon, setTelefon] = useState(u.telefon);
  const [hata, setHata] = useState('');
  const act = useAct();

  const kaydet = async (e) => {
    e.preventDefault();
    const h = !ad.trim()
      ? 'Ad / Ünvan boş olamaz.'
      : telefon.replace(/\D/g, '').length < 10
        ? 'Geçerli bir telefon numarası girin.'
        : '';
    setHata(h);
    if (h) return;
    if (await act(api.galericiGuncelle(u.id, { ad, telefon }), 'Galerici bilgileri güncellendi')) onClose();
  };

  return (
    <Modal
      title="Ad / Ünvan Düzenle"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Vazgeç</Button>
          <Button v="primary" type="submit" form="bilgi-form">Kaydet</Button>
        </>
      }
    >
      <form id="bilgi-form" onSubmit={kaydet} className="space-y-3" noValidate>
        {hata && <p role="alert" className="rounded-md border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">{hata}</p>}
        <Field label="Ad Soyad / Galeri Adı / Ünvan">
          <Input value={ad} onChange={(e) => setAd(e.target.value)} autoFocus />
        </Field>
        <Field label="Telefon">
          <Input type="tel" inputMode="tel" value={telefon} onChange={(e) => setTelefon(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

export function Galericiler() {
  const db = useDb();
  const act = useAct();
  const [q, setQ] = useState('');
  const [filtre, setFiltre] = useState('tum');
  const [ekle, setEkle] = useState(false);
  const [limit, setLimit] = useState(null);
  const [onay, setOnay] = useState(null);
  const tum = galericiler(db);
  const [duzenle, setDuzenle] = useState(null);
  const list = tum.filter((u) => (filtre === 'tum' || durumu(u) === filtre) && kucuk(`${u.ad} ${u.kullanici} ${u.telefon} ${u.tg || ''}`).includes(kucuk(q.trim())));
  const sayac = (id) => db.alarms.filter((a) => a.sahip === id).length;

  const aksiyonlar = (u) => (
  <div className="grid grid-cols-2 gap-1.5">
    <Button className="whitespace-nowrap !text-xs" onClick={() => setDuzenle(u)}>Ad / Ünvan Düzenle</Button>
    <Button className="whitespace-nowrap !text-xs" onClick={() => setLimit(u)}>Limit Düzenle</Button>
    <Button className="whitespace-nowrap !text-xs" onClick={() => act(api.sureUzat(u.id), `${u.ad}: süre 30 gün uzatıldı`)}>+30 Gün Uzat</Button>
    <Button className="!text-xs" disabled={!u.tg} title={u.tg ? '' : 'Telegram bağlı değil'} onClick={() => setOnay({ u, tip: 'tg' })}>Telegram Sıfırla</Button>
    <Button className="col-span-2 !text-xs" v={u.askida ? 'ghost' : 'danger'} onClick={() => (u.askida ? act(api.askiDegistir(u.id), `${u.ad} aktifleştirildi`) : setOnay({ u, tip: 'aski' }))}>{u.askida ? 'Aktifleştir' : 'Dondur'}</Button>
  </div>
);

  return (
    <div className="space-y-3">
      <Card className="space-y-2 p-3">
        <div className="flex flex-wrap gap-2">
          <Input type="search" aria-label="Galerici ara" placeholder="Ad, kullanıcı adı veya telefon ara…" value={q} onChange={(e) => setQ(e.target.value)} className="!w-auto min-w-0 flex-1 basis-56" />
          <Button v="primary" icon="plus" onClick={() => setEkle(true)}>Yeni Galerici Ekle</Button>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Durum filtresi">
          {[['tum', 'Tümü'], ['aktif', 'Aktif'], ['doldu', 'Süresi Doldu'], ['askida', 'Askıda']].map(([k, ad]) => (
            <Chip key={k} on={filtre === k} onClick={() => setFiltre(k)}>{ad}<span className="tabular-nums opacity-70">{k === 'tum' ? tum.length : tum.filter((u) => durumu(u) === k).length}</span></Chip>
          ))}
        </div>
      </Card>

      {!list.length && <Card><Empty title="Galerici bulunamadı">Arama metnini veya durum filtresini değiştirin.</Empty></Card>}

      {list.length > 0 && (
        <Card className="hidden overflow-x-auto wide:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-[11px] text-mut">
              <tr>{['Galerici', 'Durum', 'Alarm', 'Abonelik bitişi', 'Telegram', 'İşlemler'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((u) => (
                <tr key={u.id} className="hover:bg-raise/60">
                  <td className="px-3 py-2"><p className="font-semibold">{u.ad}</p><p className="text-xs text-mut">{u.kullanici}</p><p className="text-xs text-mut tabular-nums">{u.telefon}</p></td>
                  <td className="px-3 py-2"><DurumRozeti u={u} /></td>
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums">{sayac(u.id)} / {u.limit}</td>
                  <td className="whitespace-nowrap px-3 py-2"><Sure u={u} /></td>
                  <td className="px-3 py-2">{u.tg ? <span className="text-xs">{u.tg}</span> : <Badge tone="warn">Bağlı Değil</Badge>}</td>
                  <td className="w-[290px] px-3 py-2">{aksiyonlar(u)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <div className="grid gap-3 md:grid-cols-2 wide:hidden">
        {list.map((u) => (
          <Card key={u.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><p className="text-sm font-semibold">{u.ad}</p><p className="break-all text-xs text-mut">{u.kullanici}</p><p className="text-xs text-mut tabular-nums">{u.telefon}</p></div>
              <DurumRozeti u={u} />
            </div>
            <dl className="my-3 grid grid-cols-3 gap-2 border-y border-line py-2 text-sm">
              <div><dt className="text-[11px] text-mut">Alarm</dt><dd className="tabular-nums">{sayac(u.id)} / {u.limit}</dd></div>
              <div><dt className="text-[11px] text-mut">Bitiş</dt><dd><Sure u={u} /></dd></div>
              <div className="min-w-0"><dt className="text-[11px] text-mut">Telegram</dt><dd className="truncate">{u.tg || <span className="text-warn">Bağlı Değil</span>}</dd></div>
            </dl>
            {aksiyonlar(u)}
          </Card>
        ))}
      </div>

      {ekle && <YeniGalerici onClose={() => setEkle(false)} />}
      {limit && <LimitModal u={limit} onClose={() => setLimit(null)} />}
      {duzenle && <BilgiModal u={duzenle} onClose={() => setDuzenle(null)} />}
      {onay && (
        <Confirm
          title={onay.tip === 'tg' ? 'Telegram kilidi sıfırlansın mı?' : 'Hesap dondurulsun mu?'}
          action={onay.tip === 'tg' ? 'Kilidi Sıfırla' : 'Hesabı Dondur'}
          onClose={() => setOnay(null)}
          onConfirm={() => (onay.tip === 'tg' ? act(api.telegramSifirla(onay.u.id), `${onay.u.ad}: Telegram kilidi sıfırlandı`) : act(api.askiDegistir(onay.u.id), `${onay.u.ad} donduruldu`))}>
          {onay.tip === 'tg' ? `${onay.u.ad} hesabının ${onay.u.tg} bağlantısı kaldırılır. Galerici yeni bir hesap bağlayabilir.` : `${onay.u.ad} alarm kuramaz ve bildirim alamaz.`}
        </Confirm>
      )}
    </div>
  );
}

const SEVIYE = { basarili: ['ok', 'Başarılı'], uyari: ['warn', 'Uyarı'], hata: ['bad', 'Hata'] };

export function Loglar() {
  const db = useDb();
  const now = useNow(10000);
  const [sev, setSev] = useState('tum');
  const [q, setQ] = useState('');
  const list = db.logs.filter((l) => (sev === 'tum' || l.seviye === sev) && kucuk(`${l.tur} ${l.kaynak} ${l.mesaj}`).includes(kucuk(q.trim())));
  return (
    <div className="space-y-3">
      <Card className="space-y-2 p-3">
        <Input type="search" aria-label="Loglarda ara" placeholder="Mesaj, tür veya kaynak ara…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          {[['tum', 'Tümü'], ['basarili', 'Başarılı'], ['uyari', 'Uyarı'], ['hata', 'Hata']].map(([k, ad]) => <Chip key={k} on={sev === k} onClick={() => setSev(k)}>{ad}</Chip>)}
        </div>
      </Card>
      <Card>
        <PanelHead title="Sistem Logları" sub={`${list.length} kayıt`} />
        {list.length ? (
          <table className="block w-full text-left text-sm md:table">
            <thead className="hidden border-b border-line text-[11px] text-mut md:table-header-group">
              <tr>{['Zaman', 'Seviye', 'Tür', 'Kaynak', 'Mesaj'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="block divide-y divide-line md:table-row-group">
              {list.map((l) => (
                <tr key={l.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3 hover:bg-raise/60 md:table-row md:p-0">
                  <td className="whitespace-nowrap font-mono text-xs text-mut tabular-nums md:px-3 md:py-2.5">{saat(l.ts)}<span className="ml-2 md:ml-0 md:block">{gecenSure(l.ts, now)}</span></td>
                  <td className="md:px-3 md:py-2.5"><Badge tone={SEVIYE[l.seviye][0]}>{SEVIYE[l.seviye][1]}</Badge></td>
                  <td className="text-xs md:px-3 md:py-2.5 md:text-sm">{l.tur}</td>
                  <td className="whitespace-nowrap text-xs text-mut md:px-3 md:py-2.5">{l.kaynak}</td>
                  <td className="w-full md:px-3 md:py-2.5">{l.mesaj}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty title="Kayıt bulunamadı">Arama veya seviye filtresini değiştirin.</Empty>}
      </Card>
    </div>
  );
}
