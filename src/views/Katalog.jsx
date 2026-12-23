import React, { useMemo, useState } from 'react';
import { api, useDb } from '../services/supabaseRepository';
import { kucuk } from '../lib/format';
import { Badge, Button, Card, Confirm, Empty, Field, Icon, Input, Modal, cx, useAct, useToast } from '../ui';

const SEVIYELER = [
  { key: 'category', ad: 'Kategori', tekil: 'Kategori', placeholder: 'Örn: Otomobil' },
  { key: 'brand', ad: 'Marka', tekil: 'Marka', placeholder: 'Örn: BMW, Audi' },
  { key: 'model', ad: 'Model / Seri', tekil: 'Model', placeholder: 'Örn: 3 Serisi, Passat' },
  { key: 'engine', ad: 'Motor / Seri Kodu', tekil: 'Motor / Seri Kodu', placeholder: 'Örn: 320i ED, 1.5 TSI' },
  { key: 'trim', ad: 'Donanım Paketi', tekil: 'Donanım Paketi', placeholder: 'Örn: M Sport, 40. Yıl' },
];

// "- BMW (27.325)" veya "3 Serisi (10.746)" gibi kopyalanan listeleri otomatik temizler
function listeAyikla(metin) {
  const gorulen = new Set();
  const sonuc = [];
  for (const satir of metin.split(/\r?\n/)) {
    let temiz = satir
      .trim()
      .replace(/^[-•*·‣▪►\s]+/, '')
      .replace(/\s*\([\d.,\s]+\)\s*$/, '')
      .trim();
    if (!temiz) continue;
    const key = kucuk(temiz);
    if (gorulen.has(key)) continue;
    gorulen.add(key);
    sonuc.push(temiz);
  }
  return sonuc;
}

function sirala(liste, level) {
  return [...liste].sort((a, b) => {
    if (level === 'category' && a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.name.localeCompare(b.name, 'tr', { numeric: true });
  });
}

function TopluEkleModal({ seviye, ustAd, parentId, onClose }) {
  const [metin, setMetin] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);
  const toast = useToast();
  const temizListe = useMemo(() => listeAyikla(metin), [metin]);

  const gonder = async () => {
    if (!temizListe.length) return;
    setYukleniyor(true);
    try {
      const eklenen = await api.katalogEkle(seviye.key, parentId, temizListe);
      toast(`${eklenen} adet ${seviye.tekil.toLowerCase()} eklendi`);
      onClose();
    } catch (e) {
      toast(e.message, 'bad');
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <Modal
      wide
      title={`Toplu ${seviye.tekil} Ekle${ustAd ? ` · ${ustAd}` : ''}`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Vazgeç</Button>
          <Button v="primary" disabled={!temizListe.length || yukleniyor} onClick={gonder}>
            {yukleniyor ? 'Ekleniyor…' : `${temizListe.length} Kaydı Ekle`}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-xs text-mut">
          Her satıra bir kayıt gelecek şekilde listeyi doğrudan yapıştırabilirsiniz. Başındaki <code className="text-tx">-</code> işareti ve sonundaki <code className="text-tx">(12.345)</code> ilan sayıları otomatik temizlenir.
        </p>
        <textarea
          rows={8}
          value={metin}
          onChange={(e) => setMetin(e.target.value)}
          placeholder={'- 316i (1.240)\n- 320i ED (2.810)\n- 320d (4.120)'}
          className="inp w-full resize-y py-2.5 font-mono text-sm leading-relaxed"
          autoFocus
        />
        {temizListe.length > 0 && (
          <div className="rounded-xl border border-line bg-bg/60 p-3">
            <p className="mb-2 text-xs font-semibold text-acctx">
              Önizleme · {temizListe.length} kayıt eklenecek
            </p>
            <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
              {temizListe.map((ad) => (
                <Badge key={ad} tone="acc">{ad}</Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function DuzenleModal({ item, seviyeAd, onClose }) {
  const [ad, setAd] = useState(item.name);
  const act = useAct();
  const kaydet = async (e) => {
    e.preventDefault();
    if (await act(api.katalogGuncelle(item.id, ad), `${seviyeAd} güncellendi`)) onClose();
  };
  return (
    <Modal
      title={`${seviyeAd} Düzelt`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Vazgeç</Button>
          <Button v="primary" type="submit" form="katalog-edit-form" disabled={!ad.trim()}>Kaydet</Button>
        </>
      }
    >
      <form id="katalog-edit-form" onSubmit={kaydet}>
        <Field label="Yeni Ad">
          <Input value={ad} onChange={(e) => setAd(e.target.value)} autoFocus />
        </Field>
      </form>
    </Modal>
  );
}

function Sutun({ seviye, ustAd, parentId, aktif, items, seciliId, onSec, altSayi, onDuzenle, onSil, onToplu }) {
  const [yeni, setYeni] = useState('');
  const [ara, setAra] = useState('');
  const [ekleniyor, setEkleniyor] = useState(false);
  const toast = useToast();

  const filtrelenmis = useMemo(() => {
    const q = kucuk(ara.trim());
    return q ? items.filter((x) => kucuk(x.name).includes(q)) : items;
  }, [items, ara]);

  const tekliEkle = async (e) => {
    e.preventDefault();
    if (!yeni.trim() || !aktif) return;
    setEkleniyor(true);
    try {
      await api.katalogEkle(seviye.key, parentId, [yeni.trim()]);
      setYeni('');
      toast(`${seviye.tekil} eklendi`);
    } catch (err) {
      toast(err.message, 'bad');
    } finally {
      setEkleniyor(false);
    }
  };

  return (
    <Card className={cx('flex min-h-[420px] flex-col overflow-hidden', !aktif && 'opacity-55')}>
      <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-semibold">{seviye.ad}</h2>
            <Badge tone={items.length ? 'acc' : 'n'}>{items.length}</Badge>
          </div>
          <p className="truncate text-[11px] text-mut">{ustAd ? `${ustAd} altında` : 'Ana seviye'}</p>
        </div>
        {aktif && (
          <Button className="!min-h-[34px] !px-2.5 !text-xs" onClick={onToplu}>
            Toplu
          </Button>
        )}
      </div>

      {aktif ? (
        <>
          <form onSubmit={tekliEkle} className="flex gap-1.5 border-b border-line p-2.5">
            <Input
              value={yeni}
              onChange={(e) => setYeni(e.target.value)}
              placeholder={seviye.placeholder}
              className="!min-h-[38px] !px-2.5 !text-sm"
            />
            <Button
              v="primary"
              type="submit"
              disabled={!yeni.trim() || ekleniyor}
              aria-label={`${seviye.tekil} ekle`}
              className="!min-h-[38px] !min-w-[38px] !px-2.5"
            >
              <Icon n="plus" size={16} />
            </Button>
          </form>

          {items.length > 7 && (
            <div className="border-b border-line px-2.5 py-2">
              <Input
                type="search"
                value={ara}
                onChange={(e) => setAra(e.target.value)}
                placeholder={`${seviye.ad} içinde ara…`}
                className="!min-h-[36px] !px-2.5 !text-xs"
              />
            </div>
          )}

          <div className="max-h-[460px] flex-1 space-y-1 overflow-y-auto p-2">
            {filtrelenmis.length > 0 ? (
              filtrelenmis.map((item) => {
                const secili = item.id === seciliId;
                const alt = altSayi(item.id);
                return (
                  <div
                    key={item.id}
                    className={cx(
                      'group flex items-center gap-1 rounded-lg border px-2 py-1.5 transition-all',
                      secili
                        ? 'border-acc/60 bg-acc/20 text-tx shadow-[0_0_16px_rgba(99,102,241,0.18)]'
                        : 'border-transparent hover:border-line hover:bg-raise/70',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSec(item.id)}
                      className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left text-sm"
                    >
                      <span className={cx('truncate', secili && 'font-semibold')}>{item.name}</span>
                      {alt > 0 && (
                        <span className="shrink-0 rounded bg-raise/90 px-1.5 py-0.5 text-[10px] font-medium text-mut tabular-nums">
                          {alt}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuzenle(item)}
                      className="rounded px-1.5 py-1 text-[11px] text-mut opacity-80 hover:bg-raise hover:text-tx md:opacity-0 md:group-hover:opacity-100"
                      title="Adını düzelt"
                    >
                      Düzelt
                    </button>
                    <button
                      type="button"
                      onClick={() => onSil(item)}
                      aria-label={`${item.name} sil`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-mut opacity-80 hover:bg-bad/15 hover:text-bad md:opacity-0 md:group-hover:opacity-100"
                      title="Sil"
                    >
                      <Icon n="x" size={14} />
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="px-3 py-10 text-center text-xs text-mut">
                {ara ? 'Eşleşen kayıt yok.' : `Henüz ${seviye.tekil.toLowerCase()} eklenmedi. Yukarıdan ekleyin veya "Toplu" ile yapıştırın.`}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center p-6 text-center text-xs text-mut">
          Devam etmek için bir önceki sütundan seçim yapın.
        </div>
      )}
    </Card>
  );
}

export default function Katalog() {
  const db = useDb();
  const act = useAct();
  const [secim, setSecim] = useState({ category: null, brand: null, model: null, engine: null, trim: null });
  const [toplu, setToplu] = useState(null);
  const [duzenle, setDuzenle] = useState(null);
  const [sil, setSil] = useState(null);

  const byId = useMemo(() => new Map(db.catalog.map((x) => [x.id, x])), [db.catalog]);

  // Silinmiş bir seçim varsa otomatik temizle
  const temizSecim = useMemo(() => {
    const category = secim.category && byId.has(secim.category) ? secim.category : null;
    const brand = category && secim.brand && byId.get(secim.brand)?.parentId === category ? secim.brand : null;
    const model = brand && secim.model && byId.get(secim.model)?.parentId === brand ? secim.model : null;
    const engine = model && secim.engine && byId.get(secim.engine)?.parentId === model ? secim.engine : null;
    const trim = engine && secim.trim && byId.get(secim.trim)?.parentId === engine ? secim.trim : null;
    return { category, brand, model, engine, trim };
  }, [secim, byId]);

  const altSayilar = useMemo(() => {
    const m = new Map();
    for (const item of db.catalog) {
      if (item.parentId) m.set(item.parentId, (m.get(item.parentId) || 0) + 1);
    }
    return m;
  }, [db.catalog]);

  const sec = (levelKey, id) => {
    if (levelKey === 'category') setSecim({ category: id, brand: null, model: null, engine: null, trim: null });
    else if (levelKey === 'brand') setSecim((s) => ({ ...s, brand: id, model: null, engine: null, trim: null }));
    else if (levelKey === 'model') setSecim((s) => ({ ...s, model: id, engine: null, trim: null }));
    else if (levelKey === 'engine') setSecim((s) => ({ ...s, engine: id, trim: null }));
    else setSecim((s) => ({ ...s, trim: id }));
  };

  const yol = [
    temizSecim.category && byId.get(temizSecim.category)?.name,
    temizSecim.brand && byId.get(temizSecim.brand)?.name,
    temizSecim.model && byId.get(temizSecim.model)?.name,
    temizSecim.engine && byId.get(temizSecim.engine)?.name,
    temizSecim.trim && byId.get(temizSecim.trim)?.name,
  ].filter(Boolean);

  if (!db.catalog.length) {
    return (
      <Card>
        <Empty title="Araç kataloğu boş">
          Supabase SQL Editor üzerinde katalog tablosunu oluşturduktan sonra buraya kategorileriniz otomatik gelir. Veya aşağıdan ilk kategoriyi ekleyebilirsiniz.
        </Empty>
        <div className="flex justify-center pb-6">
          <Button v="primary" icon="plus" onClick={() => setToplu({ seviye: SEVIYELER[0], parentId: null, ustAd: '' })}>
            Kategori Ekle
          </Button>
        </div>
        {toplu && <TopluEkleModal {...toplu} onClose={() => setToplu(null)} />}
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-mut">Seçili Yol</p>
          <p className="mt-0.5 truncate text-sm font-semibold">
            {yol.length ? yol.join('  ›  ') : 'Bir kategori seçerek alt kırılımları yönetin'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="acc">Toplam {db.catalog.length} kayıt</Badge>
          <span className="text-xs text-mut">Değişiklikler tüm galericilere anında yansır</span>
        </div>
      </Card>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 wide:grid-cols-5">
        {SEVIYELER.map((seviye, idx) => {
          const parentKey = idx === 0 ? null : SEVIYELER[idx - 1].key;
          const parentId = parentKey ? temizSecim[parentKey] : null;
          const aktif = idx === 0 || Boolean(parentId);
          const ustAd = parentId ? byId.get(parentId)?.name || '' : '';
          const items = aktif
            ? sirala(
                db.catalog.filter((x) => x.level === seviye.key && x.parentId === parentId),
                seviye.key,
              )
            : [];

          return (
            <Sutun
              key={seviye.key}
              seviye={seviye}
              ustAd={ustAd}
              parentId={parentId}
              aktif={aktif}
              items={items}
              seciliId={temizSecim[seviye.key]}
              onSec={(id) => sec(seviye.key, id)}
              altSayi={(id) => altSayilar.get(id) || 0}
              onDuzenle={(item) => setDuzenle({ item, seviyeAd: seviye.tekil })}
              onSil={(item) => setSil({ item, seviyeAd: seviye.tekil })}
              onToplu={() => setToplu({ seviye, parentId, ustAd })}
            />
          );
        })}
      </div>

      {toplu && <TopluEkleModal {...toplu} onClose={() => setToplu(null)} />}
      {duzenle && <DuzenleModal {...duzenle} onClose={() => setDuzenle(null)} />}
      {sil && (
        <Confirm
          title={`${sil.seviyeAd} silinsin mi?`}
          action="Sil"
          onClose={() => setSil(null)}
          onConfirm={() => act(api.katalogSil(sil.item.id), `${sil.item.name} silindi`)}
        >
          <strong>{sil.item.name}</strong> kaydı ve varsa buna bağlı tüm alt marka, model, motor ve paket kayıtları kalıcı olarak silinir. Mevcut kurulu alarmlar silinmez.
        </Confirm>
      )}
    </div>
  );
}