import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { api, useDb } from '../services/supabaseRepository';
import { ILLER, KATEGORILER, MARKALAR, MODELLER, bosAlarm } from '../constants';
import { kucuk, rakam, sayi } from '../lib/format';
import { Button, Icon, cx, useAct } from '../ui';

const ADIMLAR = [
  { no: 1, ad: 'Araç' },
  { no: 2, ad: 'Kriterler' },
  { no: 3, ad: 'Hasar & Boya' },
];

const VITESLER = ['Tümü', 'Manuel', 'Otomatik'];
const YAKITLAR = ['Tümü', 'Benzin', 'Dizel', 'Hibrit', 'Elektrik'];

const RENKLER = [
  { value: '', label: 'Tümü', renk: null },
  { value: 'Beyaz', label: 'Beyaz', renk: '#F8FAFC' },
  { value: 'Siyah', label: 'Siyah', renk: '#111827' },
  { value: 'Gri', label: 'Gri', renk: '#64748B' },
  { value: 'Gümüş', label: 'Gümüş', renk: '#CBD5E1' },
  { value: 'Füme', label: 'Füme', renk: '#334155' },
  { value: 'Mavi', label: 'Mavi', renk: '#2563EB' },
  { value: 'Lacivert', label: 'Lacivert', renk: '#1E3A8A' },
  { value: 'Kırmızı', label: 'Kırmızı', renk: '#DC2626' },
  { value: 'Bordo', label: 'Bordo', renk: '#7F1D1D' },
  { value: 'Yeşil', label: 'Yeşil', renk: '#15803D' },
  { value: 'Kahverengi', label: 'Kahverengi', renk: '#78350F' },
  { value: 'Bej', label: 'Bej', renk: '#D6C7AE' },
  { value: 'Sarı', label: 'Sarı', renk: '#EAB308' },
  { value: 'Turuncu', label: 'Turuncu', renk: '#EA580C' },
  { value: 'Diğer', label: 'Diğer', renk: 'linear-gradient(135deg,#6366F1,#EC4899)' },
];

const OZEL_KELIMELER = ['değişensiz', 'boyasız'];

function sirala(liste, level) {
  return [...liste].sort((a, b) => {
    if (level === 'category' && a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.name.localeCompare(b.name, 'tr', { numeric: true });
  });
}

function Chevron({ open }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cx('shrink-0 text-mut transition-transform duration-150', open && 'rotate-180 text-tx')}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function SayiKutusu({ value, onChange, plain, placeholder, birim, ariaLabel }) {
  return (
    <div className="relative min-w-0">
      <input
        type="text"
        inputMode="numeric"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={plain ? value : sayi(value)}
        onChange={(e) => {
          if (plain) {
            const ham = e.target.value.replace(/\D/g, '').slice(0, 4);
            onChange(ham ? Number(ham) : '');
          } else {
            onChange(rakam(e.target.value));
          }
        }}
        className={cx('inp tabular-nums', birim && 'pr-9')}
      />
      {birim && (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-mut">
          {birim}
        </span>
      )}
    </div>
  );
}

/* 1. Adım: Katalog destekli aranabilir açılır liste */
function AranabilirSecici({
  label,
  value,
  onChange,
  liste,
  placeholder,
  emptyText,
  hint,
  zorunlu,
  temizlenebilir = true,
  kilitli = false,
  kilitliMesaj = '',
}) {
  const guvenliListe = Array.isArray(liste) ? liste : [];
  const [acik, setAcik] = useState(false);
  const [q, setQ] = useState(value || '');
  const [filtrele, setFiltrele] = useState(false);
  const [aktifIdx, setAktifIdx] = useState(0);
  const kutuRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (document.activeElement !== inputRef.current) {
      setQ(value || '');
      setFiltrele(false);
    }
  }, [value]);

  useEffect(() => {
    if (kilitli) {
      setAcik(false);
      setQ('');
      setFiltrele(false);
    }
  }, [kilitli]);

  useEffect(() => {
    const disariTik = (e) => {
      if (kutuRef.current && !kutuRef.current.contains(e.target)) {
        setAcik(false);
        setQ(value || '');
        setFiltrele(false);
      }
    };
    document.addEventListener('mousedown', disariTik);
    return () => document.removeEventListener('mousedown', disariTik);
  }, [value]);

  if (kilitli) {
    return (
      <div className="min-w-0">
        <span className="mb-1.5 block text-xs font-medium text-mut">
          {label}{zorunlu && <span className="ml-0.5 text-acctx">*</span>}
        </span>
        <input
          disabled
          value=""
          placeholder={kilitliMesaj}
          className="inp cursor-not-allowed opacity-55"
        />
      </div>
    );
  }

  const arama = filtrele ? kucuk(q.trim()) : '';
  const filtrelenmis = arama ? guvenliListe.filter((m) => kucuk(m).includes(arama)) : guvenliListe;

  const sec = (item) => {
    onChange(item);
    setQ(item);
    setFiltrele(false);
    setAcik(false);
  };

  return (
    <div ref={kutuRef} className="relative min-w-0">
      <span className="mb-1.5 block text-xs font-medium text-mut">
        {label}{zorunlu && <span className="ml-0.5 text-acctx">*</span>}
      </span>
      <div className="relative">
        <input
          ref={inputRef}
          value={q}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => {
            setAcik(true);
            setFiltrele(false);
            setAktifIdx(0);
          }}
          onChange={(e) => {
            const val = e.target.value;
            setQ(val);
            setFiltrele(true);
            setAcik(true);
            setAktifIdx(0);
            const tam = guvenliListe.find((m) => kucuk(m) === kucuk(val.trim()));
            onChange(tam || '');
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setAcik(true);
              setAktifIdx((i) => Math.min(Math.max(0, filtrelenmis.length - 1), i + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setAktifIdx((i) => Math.max(0, i - 1));
            } else if (e.key === 'Enter') {
              e.preventDefault();
              if (filtrelenmis.length > 0) sec(filtrelenmis[aktifIdx] ?? filtrelenmis[0]);
            } else if (e.key === 'Escape' && acik) {
              e.preventDefault();
              setAcik(false);
              setQ(value || '');
              setFiltrele(false);
            }
          }}
          className={cx('inp pr-14', acik && 'border-acc')}
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
          {temizlenebilir && (q || value) && (
            <button
              type="button"
              aria-label={`${label} temizle`}
              onClick={() => {
                onChange('');
                setQ('');
                setFiltrele(false);
                setAcik(true);
                inputRef.current?.focus();
              }}
              className="flex h-7 w-7 items-center justify-center rounded-md text-mut hover:bg-raise hover:text-tx"
            >
              <Icon n="x" size={14} />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label={`${label} listesini aç`}
            onClick={() => {
              if (acik) {
                setAcik(false);
                setQ(value || '');
                setFiltrele(false);
              } else {
                setAcik(true);
                setFiltrele(false);
                inputRef.current?.focus();
              }
            }}
            className="flex h-7 w-7 items-center justify-center rounded-md text-mut hover:text-tx"
          >
            <Chevron open={acik} />
          </button>
        </div>
      </div>
      {hint && <span className="mt-1 block text-[11px] text-mut">{hint}</span>}

      {acik && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-line2 bg-card p-1 shadow-2xl">
          {!arama && temizlenebilir && !zorunlu && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                sec('');
              }}
              className={cx(
                'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                !value
                  ? 'bg-acc/15 font-semibold text-acctx'
                  : 'text-mut hover:bg-raise hover:text-tx',
              )}
            >
              <span>Tümü</span>
              {!value && <Icon n="check" size={14} />}
            </button>
          )}
          {filtrelenmis.length > 0 ? (
            filtrelenmis.map((m, idx) => {
              const secili = m === value;
              return (
                <button
                  key={m}
                  type="button"
                  onMouseEnter={() => setAktifIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    sec(m);
                  }}
                  className={cx(
                    'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                    secili
                      ? 'bg-acc/15 font-semibold text-acctx'
                      : idx === aktifIdx
                        ? 'bg-raise text-tx'
                        : 'text-tx/90 hover:bg-raise hover:text-tx',
                  )}
                >
                  <span className="truncate">{m}</span>
                  {secili && <Icon n="check" size={14} />}
                </button>
              );
            })
          ) : (
            <p className="px-3 py-2.5 text-center text-xs text-mut">{emptyText}</p>
          )}
        </div>
      )}
    </div>
  );
}

/* 2. Adım: Tıklayınca açılan sade dropdown (Vites, Yakıt, Renk) */
function SecimDropdown({ label, value, onChange, secenekler, yon = 'alt' }) {
  const [acik, setAcik] = useState(false);
  const kutuRef = useRef(null);

  useEffect(() => {
    const disariTik = (e) => {
      if (kutuRef.current && !kutuRef.current.contains(e.target)) setAcik(false);
    };
    document.addEventListener('mousedown', disariTik);
    return () => document.removeEventListener('mousedown', disariTik);
  }, []);

  const norm = secenekler.map((s) => (typeof s === 'string' ? { value: s, label: s, renk: null } : s));
  const secili = norm.find((o) => o.value === value) || norm[0];

  return (
    <div ref={kutuRef} className="relative min-w-0">
      <span className="mb-1.5 block text-xs font-medium text-mut">{label}</span>
      <button
        type="button"
        aria-expanded={acik}
        onClick={() => setAcik((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && acik) {
            e.preventDefault();
            setAcik(false);
          }
        }}
        className={cx(
          'inp flex items-center justify-between gap-2 text-left',
          acik && 'border-acc',
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {secili.renk && (
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
              style={{ background: secili.renk }}
            />
          )}
          <span className={cx('truncate', secili.label === 'Tümü' ? 'text-mut' : 'text-tx font-medium')}>
            {secili.label}
          </span>
        </span>
        <Chevron open={acik} />
      </button>

      {acik && (
        <div
          className={cx(
            'absolute left-0 right-0 z-40 max-h-56 overflow-y-auto rounded-xl border border-line2 bg-card p-1 shadow-2xl',
            yon === 'ust' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
          )}
        >
          {norm.map((opt) => {
            const on = opt.value === secili.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setAcik(false);
                }}
                className={cx(
                  'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                  on ? 'bg-acc/15 font-semibold text-acctx' : 'text-tx/90 hover:bg-raise hover:text-tx',
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {opt.renk && (
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                      style={{ background: opt.renk }}
                    />
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                {on && <Icon n="check" size={14} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* 2. Adım: Tıklayınca açılan İl seçici (Varsayılan: Tümü) */
function IlDropdown({ secili, onChange }) {
  const [acik, setAcik] = useState(false);
  const [q, setQ] = useState('');
  const kutuRef = useRef(null);

  useEffect(() => {
    const disariTik = (e) => {
      if (kutuRef.current && !kutuRef.current.contains(e.target)) {
        setAcik(false);
        setQ('');
      }
    };
    document.addEventListener('mousedown', disariTik);
    return () => document.removeEventListener('mousedown', disariTik);
  }, []);

  const liste = useMemo(
    () => (q.trim() ? ILLER.filter((il) => kucuk(il).includes(kucuk(q.trim()))) : ILLER),
    [q],
  );

  const toggleIl = (il) =>
    onChange(secili.includes(il) ? secili.filter((x) => x !== il) : [...secili, il]);

  const ozet = !secili.length
    ? 'Tümü'
    : secili.length <= 2
      ? secili.join(', ')
      : `${secili.slice(0, 2).join(', ')} +${secili.length - 2}`;

  return (
    <div ref={kutuRef} className="relative min-w-0">
      <span className="mb-1.5 block text-xs font-medium text-mut">İl</span>
      <div className="relative">
        <button
          type="button"
          aria-expanded={acik}
          onClick={() => setAcik((o) => !o)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && acik) {
              e.preventDefault();
              setAcik(false);
              setQ('');
            }
          }}
          className={cx(
            'inp flex items-center justify-between gap-2 text-left',
            secili.length > 0 && 'pr-14',
            acik && 'border-acc',
          )}
        >
          <span className={cx('truncate', !secili.length ? 'text-mut' : 'text-tx font-medium')}>
            {ozet}
          </span>
          {!secili.length && <Chevron open={acik} />}
        </button>

        {secili.length > 0 && (
          <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
            <button
              type="button"
              aria-label="İl seçimini temizle"
              onClick={() => onChange([])}
              className="flex h-7 w-7 items-center justify-center rounded-md text-mut hover:bg-raise hover:text-tx"
            >
              <Icon n="x" size={14} />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="İl listesini aç"
              onClick={() => setAcik((o) => !o)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-mut hover:text-tx"
            >
              <Chevron open={acik} />
            </button>
          </div>
        )}
      </div>

      {acik && (
        <div className="absolute bottom-full left-0 right-0 z-40 mb-1.5 overflow-hidden rounded-xl border border-line2 bg-card p-2 shadow-2xl">
          <input
            type="search"
            aria-label="İl ara"
            placeholder="İl ara…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.preventDefault();
              if (e.key === 'Escape') {
                e.preventDefault();
                setAcik(false);
                setQ('');
              }
            }}
            className="inp !min-h-[38px] !text-sm"
            autoFocus
          />
          <div className="mt-1.5 max-h-48 space-y-0.5 overflow-y-auto">
            {!q.trim() && (
              <button
                type="button"
                onClick={() => {
                  onChange([]);
                  setAcik(false);
                }}
                className={cx(
                  'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                  !secili.length ? 'bg-acc/15 font-semibold text-acctx' : 'text-tx/90 hover:bg-raise',
                )}
              >
                <span>Tümü (81 İl)</span>
                {!secili.length && <Icon n="check" size={14} />}
              </button>
            )}
            {liste.map((il) => {
              const on = secili.includes(il);
              return (
                <button
                  key={il}
                  type="button"
                  onClick={() => toggleIl(il)}
                  className={cx(
                    'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                    on ? 'bg-acc/15 font-semibold text-acctx' : 'text-tx/90 hover:bg-raise hover:text-tx',
                  )}
                >
                  <span>{il}</span>
                  {on && <Icon n="check" size={14} />}
                </button>
              );
            })}
            {!liste.length && <p className="px-3 py-2.5 text-center text-xs text-mut">Eşleşen il yok.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/* 3. Adım: Temiz Toggle Switch satırı */
function ToggleSatir({ checked, onChange, title, desc }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-raise/45"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-tx">{title}</span>
        {desc && <span className="mt-0.5 block text-xs text-mut">{desc}</span>}
      </span>
      <span className={cx('tilki-switch', checked && 'on')}>
        <span className="tilki-knob" />
      </span>
    </button>
  );
}

export default function AlarmModal({ alarm, onClose }) {
  const db = useDb();
  const titleId = useId();
  const dialogRef = useRef(null);
  const kapatRef = useRef(onClose);
  kapatRef.current = onClose;

  const [adim, setAdim] = useState(1);
  const [f, setF] = useState(() => (alarm ? { ...bosAlarm, ...alarm } : { ...bosAlarm, hasarsiz: true }));
  const [motor, setMotor] = useState(() =>
    (alarm?.dahil || []).filter((x) => !OZEL_KELIMELER.includes(kucuk(x))).join(', '),
  );
  const [agirHasar, setAgirHasar] = useState(() => (alarm ? !alarm.hasarsiz : false));
  const [degisensiz, setDegisensiz] = useState(() =>
    (alarm?.dahil || []).some((x) => kucuk(x) === 'değişensiz'),
  );
  const [boyasiz, setBoyasiz] = useState(() =>
    (alarm?.dahil || []).some((x) => kucuk(x) === 'boyasız'),
  );
  const [hatalar, setHatalar] = useState([]);
  const [kaydediyor, setKaydediyor] = useState(false);
  const act = useAct();

  useEffect(() => {
    const onceki = document.activeElement;
    dialogRef.current?.focus();
    const tus = (e) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        kapatRef.current();
      }
    };
    document.addEventListener('keydown', tus);
    const eskiOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', tus);
      document.body.style.overflow = eskiOverflow;
      onceki?.focus?.();
    };
  }, []);

  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));

  // Canlı katalog verisi
  const canli = db.catalog.length > 0;
  const kategoriItems = useMemo(
    () => sirala(db.catalog.filter((x) => x.level === 'category'), 'category'),
    [db.catalog],
  );
  const kategoriListesi = useMemo(
    () => (canli && kategoriItems.length ? kategoriItems.map((x) => x.name) : KATEGORILER),
    [canli, kategoriItems],
  );
  const seciliKat = useMemo(
    () => kategoriItems.find((x) => x.name === f.kategori) || null,
    [kategoriItems, f.kategori],
  );

  const markaItems = useMemo(
    () => (seciliKat ? sirala(db.catalog.filter((x) => x.level === 'brand' && x.parentId === seciliKat.id), 'brand') : []),
    [db.catalog, seciliKat],
  );
  const markaListesi = useMemo(() => {
    if (canli) return markaItems.map((x) => x.name);
    return MARKALAR[f.kategori] || [];
  }, [canli, markaItems, f.kategori]);
  const seciliMarka = useMemo(
    () => markaItems.find((x) => x.name === f.marka) || null,
    [markaItems, f.marka],
  );

  const modelItems = useMemo(
    () => (seciliMarka ? sirala(db.catalog.filter((x) => x.level === 'model' && x.parentId === seciliMarka.id), 'model') : []),
    [db.catalog, seciliMarka],
  );
  const modelListesi = useMemo(() => {
    if (canli) return modelItems.map((x) => x.name);
    return MODELLER[f.kategori]?.[f.marka] || [];
  }, [canli, modelItems, f.kategori, f.marka]);
  const seciliModel = useMemo(
    () => modelItems.find((x) => x.name === f.model) || null,
    [modelItems, f.model],
  );

  const motorItems = useMemo(
    () => (seciliModel ? sirala(db.catalog.filter((x) => x.level === 'engine' && x.parentId === seciliModel.id), 'engine') : []),
    [db.catalog, seciliModel],
  );
  const motorListesi = useMemo(
    () => (canli ? motorItems.map((x) => x.name) : []),
    [canli, motorItems],
  );
  const seciliMotor = useMemo(
    () => motorItems.find((x) => x.name === motor) || null,
    [motorItems, motor],
  );

  const paketItems = useMemo(
    () => (seciliMotor ? sirala(db.catalog.filter((x) => x.level === 'trim' && x.parentId === seciliMotor.id), 'trim') : []),
    [db.catalog, seciliMotor],
  );
  const paketListesi = useMemo(
    () => (canli ? paketItems.map((x) => x.name) : []),
    [canli, paketItems],
  );

  const kategoriDegistir = (yeniKategori) => {
    if (!yeniKategori || yeniKategori === f.kategori) return;
    setF((s) => ({ ...s, kategori: yeniKategori, marka: '', model: '', paket: '' }));
    setMotor('');
  };
  const markaDegistir = (yeniMarka) => {
    setF((s) => (s.marka === yeniMarka ? s : { ...s, marka: yeniMarka, model: '', paket: '' }));
    if (f.marka !== yeniMarka) setMotor('');
  };
  const modelDegistir = (yeniModel) => {
    setF((s) => (s.model === yeniModel ? s : { ...s, model: yeniModel, paket: '' }));
    if (f.model !== yeniModel) setMotor('');
  };
  const motorDegistir = (yeniMotor) => {
    if (motor !== yeniMotor) {
      setMotor(yeniMotor);
      setF((s) => ({ ...s, paket: '' }));
    }
  };

  const adimKontrol = (hedefAdim) => {
    const h = [];
    if (hedefAdim >= 1) {
      if (!f.ad.trim()) h.push('Alarm adı zorunludur.');
      if (!f.marka.trim()) {
        h.push(markaListesi.length ? 'Lütfen listeden bir marka seçin.' : 'Marka zorunludur.');
      } else if (markaListesi.length && !markaListesi.includes(f.marka)) {
        h.push('Lütfen listeden geçerli bir marka seçin.');
      }
      // Model, Motor ve Paket boş bırakılabilir (= Tümü). Sadece doluysa geçerliliği kontrol edilir.
      if (f.model.trim() && modelListesi.length && !modelListesi.includes(f.model)) {
        h.push(`Lütfen ${f.marka} için listeden geçerli bir model seçin.`);
      }
      if (motor.trim() && motorListesi.length && !motorListesi.includes(motor)) {
        h.push('Lütfen listeden geçerli bir motor seçin.');
      }
      if (f.paket.trim() && paketListesi.length && !paketListesi.includes(f.paket)) {
        h.push('Lütfen listeden geçerli bir paket seçin.');
      }
    }
    if (hedefAdim >= 2) {
      [['yilMin', 'yilMax', 'Yıl'], ['kmMin', 'kmMax', 'KM'], ['fiyatMin', 'fiyatMax', 'Fiyat']].forEach(([a, b, ad]) => {
        if (f[a] !== '' && f[b] !== '' && f[a] > f[b]) h.push(`${ad} aralığında alt sınır üst sınırdan büyük olamaz.`);
      });
      [f.yilMin, f.yilMax].forEach((y) => {
        if (y !== '' && (y < 1950 || y > new Date().getFullYear() + 1)) h.push(`Geçersiz yıl: ${y}`);
      });
    }
    setHatalar(h);
    return h.length === 0;
  };

  const ileri = () => {
    if (!adimKontrol(adim)) return;
    setAdim((s) => Math.min(3, s + 1));
  };
  const geri = () => {
    setHatalar([]);
    setAdim((s) => Math.max(1, s - 1));
  };
  const adimaGit = (no) => {
    if (no < adim) {
      setHatalar([]);
      setAdim(no);
      return;
    }
    if (no > adim && adimKontrol(adim)) {
      if (no === 3 && adim === 1 && !adimKontrol(2)) {
        setAdim(2);
        return;
      }
      setAdim(no);
    }
  };

  const kaydet = async () => {
    if (kaydediyor || !adimKontrol(2)) return;
    setKaydediyor(true);
    try {
      const motorParcalari = motor.split(',').map((x) => x.trim()).filter(Boolean);
      const hamDahil = [
        ...motorParcalari,
        ...(degisensiz ? ['değişensiz'] : []),
        ...(boyasiz ? ['boyasız'] : []),
      ];
      const dahil = hamDahil.filter((x, i) => hamDahil.findIndex((y) => kucuk(y) === kucuk(x)) === i);

      const payload = {
        ...f,
        ad: f.ad.trim(),
        marka: f.marka.trim(),
        model: f.model.trim(),
        paket: f.paket.trim(),
        hasarsiz: !agirHasar,
        dahil,
        haric: f.haric || [],
      };

      if (await act(api.alarmKaydet(payload), alarm ? 'Alarm güncellendi' : 'Alarm kuruldu')) onClose();
    } finally {
      setKaydediyor(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 md:items-center md:p-5"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-line2 bg-card shadow-2xl outline-none md:max-h-[88dvh] md:max-w-2xl md:rounded-2xl"
      >
        {/* İnce üst vurgu çizgisi */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-acc/75 to-transparent" />

        {/* Başlık */}
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-acc/30 bg-acc/10 text-acctx">
              <Icon n="radar" size={18} />
            </span>
            <h2 id={titleId} className="truncate text-base font-semibold tracking-tight text-tx">
              {alarm ? 'Alarmı Düzenle' : 'Yeni Alarm Oluştur'}
            </h2>
          </div>
          <Button v="quiet" aria-label="Kapat" onClick={onClose} className="!min-h-[38px] !min-w-[38px]">
            <Icon n="x" size={18} />
          </Button>
        </div>

        {/* 3 Adımlı İlerleme */}
        <div className="border-b border-line bg-bg/50 px-4 py-3 sm:px-5">
          <div className="grid grid-cols-3 gap-2">
            {ADIMLAR.map((s) => {
              const aktif = adim === s.no;
              const bitti = adim > s.no;
              return (
                <button
                  key={s.no}
                  type="button"
                  onClick={() => adimaGit(s.no)}
                  className={cx(
                    'flex items-center justify-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors sm:text-sm',
                    aktif && 'border-acc/60 bg-acc/15 text-tx',
                    bitti && 'border-ok/35 bg-ok/10 text-ok',
                    !aktif && !bitti && 'border-line bg-card/60 text-mut hover:border-line2 hover:text-tx',
                  )}
                >
                  <span
                    className={cx(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                      aktif && 'bg-acc text-bg',
                      bitti && 'bg-ok text-bg',
                      !aktif && !bitti && 'bg-raise text-mut',
                    )}
                  >
                    {bitti ? <Icon n="check" size={12} /> : s.no}
                  </span>
                  <span className="truncate">{s.ad}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form Gövdesi */}
        <form
          id="alarm-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (adim < 3) ileri();
          }}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5"
          noValidate
        >
          {hatalar.length > 0 && (
            <ul role="alert" className="mb-4 space-y-1 rounded-xl border border-bad/35 bg-bad/10 px-3.5 py-2.5 text-xs font-medium text-bad">
              {hatalar.map((h) => <li key={h}>• {h}</li>)}
            </ul>
          )}

          {/* 1. SAYFA: ARAÇ */}
          {adim === 1 && (
            <div className="grid gap-3.5 pb-16 sm:grid-cols-2">
              <label className="block min-w-0">
                <span className="mb-1.5 block text-xs font-medium text-mut">
                  Alarm Adı <span className="text-acctx">*</span>
                </span>
                <input
                  value={f.ad}
                  onChange={(e) => set('ad')(e.target.value)}
                  placeholder="Örn: BMW 320d Fırsat"
                  maxLength={40}
                  autoFocus
                  className="inp"
                />
              </label>

              <AranabilirSecici
                label="Kategori"
                zorunlu
                temizlenebilir={false}
                value={f.kategori}
                onChange={kategoriDegistir}
                liste={kategoriListesi}
                placeholder="Kategori seç…"
                emptyText="Eşleşen kategori yok."
              />

              <AranabilirSecici
                label="Marka"
                zorunlu
                kilitli={!markaListesi.length}
                kilitliMesaj="Bu kategoride henüz marka eklenmemiş."
                value={f.marka}
                onChange={markaDegistir}
                liste={markaListesi}
                placeholder="Marka ara veya seç…"
                emptyText="Eşleşen marka yok."
              />

              <AranabilirSecici
                label="Model / Seri"
                kilitli={!f.marka.trim() || !modelListesi.length}
                kilitliMesaj={!f.marka.trim() ? 'Lütfen önce marka seçin.' : 'Bu markada model ayrımı yok (Tümü)'}
                value={f.model}
                onChange={modelDegistir}
                liste={modelListesi}
                placeholder="Tümü"
                emptyText="Eşleşen model yok."
                hint={modelListesi.length ? 'Boş bırakılırsa tüm modeller taranır' : undefined}
              />

              <AranabilirSecici
                label="Motor / Seri Kodu"
                kilitli={!f.model.trim() || !motorListesi.length}
                kilitliMesaj={!f.model.trim() ? 'Tümü (Önce model seçebilirsiniz)' : 'Bu modelde motor ayrımı yok (Tümü)'}
                value={motor}
                onChange={motorDegistir}
                liste={motorListesi}
                placeholder="Tümü"
                emptyText="Eşleşen motor yok."
                hint={motorListesi.length ? 'Boş bırakılırsa tüm motorlar taranır' : undefined}
              />

              <AranabilirSecici
                label="Donanım Paketi"
                kilitli={!motor.trim() || !paketListesi.length}
                kilitliMesaj={!motor.trim() ? 'Tümü (Önce motor seçebilirsiniz)' : 'Bu motorda paket ayrımı yok (Tümü)'}
                value={f.paket}
                onChange={set('paket')}
                liste={paketListesi}
                placeholder="Tümü"
                emptyText="Eşleşen paket yok."
                hint={paketListesi.length ? 'Boş bırakılırsa tüm paketler taranır' : undefined}
              />
            </div>
          )}

          {/* 2. SAYFA: KRİTERLER */}
          {adim === 2 && (
            <div className="grid gap-3.5 sm:grid-cols-2">
              <fieldset className="min-w-0 sm:col-span-2">
                <legend className="mb-1.5 text-xs font-medium text-mut">Fiyat (TL)</legend>
                <div className="grid grid-cols-2 gap-2.5">
                  <SayiKutusu ariaLabel="Fiyat en az" placeholder="En az" birim="TL" value={f.fiyatMin} onChange={set('fiyatMin')} />
                  <SayiKutusu ariaLabel="Fiyat en çok" placeholder="En çok" birim="TL" value={f.fiyatMax} onChange={set('fiyatMax')} />
                </div>
              </fieldset>

              <fieldset className="min-w-0">
                <legend className="mb-1.5 text-xs font-medium text-mut">Yıl</legend>
                <div className="grid grid-cols-2 gap-2">
                  <SayiKutusu ariaLabel="Yıl en az" placeholder="En az" plain value={f.yilMin} onChange={set('yilMin')} />
                  <SayiKutusu ariaLabel="Yıl en çok" placeholder="En çok" plain value={f.yilMax} onChange={set('yilMax')} />
                </div>
              </fieldset>

              <fieldset className="min-w-0">
                <legend className="mb-1.5 text-xs font-medium text-mut">KM</legend>
                <div className="grid grid-cols-2 gap-2">
                  <SayiKutusu ariaLabel="KM en az" placeholder="En az" birim="km" value={f.kmMin} onChange={set('kmMin')} />
                  <SayiKutusu ariaLabel="KM en çok" placeholder="En çok" birim="km" value={f.kmMax} onChange={set('kmMax')} />
                </div>
              </fieldset>

              <SecimDropdown label="Vites" value={f.vites} onChange={set('vites')} secenekler={VITESLER} />
              <SecimDropdown label="Yakıt" value={f.yakit} onChange={set('yakit')} secenekler={YAKITLAR} />
              <SecimDropdown label="Renk" value={f.renk} onChange={set('renk')} secenekler={RENKLER} yon="ust" />
              <IlDropdown secili={f.iller} onChange={set('iller')} />
            </div>
          )}

          {/* 3. SAYFA: HASAR & BOYA (TOGGLE SWITCH) */}
          {adim === 3 && (
            <div className="space-y-4">
              <div>
                <span className="mb-2 block text-xs font-medium text-mut">Hasar & Boya Durumu</span>
                <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-bg/60">
                  <ToggleSatir
                    checked={agirHasar}
                    onChange={setAgirHasar}
                    title="Ağır Hasar Kayıtlı"
                    desc="Açılırsa ağır hasar kayıtlı ilanlar da radara düşer"
                  />
                  <ToggleSatir
                    checked={degisensiz}
                    onChange={setDegisensiz}
                    title="Değişensiz"
                    desc="Sadece değişensiz belirtilen araçları getirir"
                  />
                  <ToggleSatir
                    checked={boyasiz}
                    onChange={setBoyasiz}
                    title="Boyasız"
                    desc="Sadece boyasız belirtilen araçları getirir"
                  />
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium text-mut">Ek Tercihler</span>
                <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-bg/60">
                  <ToggleSatir
                    checked={f.sahibinden}
                    onChange={set('sahibinden')}
                    title="Sadece Sahibinden"
                    desc="Galeri ilanlarını hariç tutar"
                  />
                  <ToggleSatir
                    checked={f.fiyatDususu}
                    onChange={set('fiyatDususu')}
                    title="Fiyat Düşüşlerini Bildir"
                    desc="Eşleşen ilanda fiyat inince bildirim atar"
                  />
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Alt Bar */}
        <div className="flex items-center justify-between gap-3 border-t border-line bg-bg/50 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-5">
          <div>
            {adim > 1 ? (
              <Button key="geri" type="button" onClick={geri}>← Geri</Button>
            ) : (
              <Button key="vazgec" type="button" onClick={onClose}>Vazgeç</Button>
            )}
          </div>

          <span className="text-xs text-mut tabular-nums">Adım {adim} / 3</span>

          <div>
            {adim < 3 ? (
              <Button key="ileri" v="primary" type="button" onClick={ileri} className="!px-5">
                İleri →
              </Button>
            ) : (
              <Button key="kaydet" v="primary" type="button" disabled={kaydediyor} onClick={kaydet} className="!px-5">
                {kaydediyor ? 'Kaydediliyor…' : alarm ? 'Kaydet' : 'Alarmı Kur'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}