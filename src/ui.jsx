import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { sayi, rakam } from './lib/format';

export const cx = (...a) => a.filter(Boolean).join(' ');

export function Logo({ size = 32, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={cx('shrink-0 drop-shadow-[0_0_14px_rgba(254,232,0,0.45)]', className)}
    >
      <path d="M41.5 17.5A19 19 0 0 1 24 44 19 19 0 0 1 6.5 17.5" stroke="var(--acc)" strokeOpacity=".5" strokeWidth="1.6" />
      <path d="M36.8 29A13.5 13.5 0 0 1 11.2 29" stroke="var(--acc)" strokeOpacity=".8" strokeWidth="1.6" />
      <path d="M7 4l11 9h12l11-9-2 18-15 17L9 22z" fill="var(--acc)" />
      <path d="M9 22l10 3 5 14zM39 22l-10 3-5 14z" fill="var(--logo-ic)" />
      <path d="M15 19l6 2.2-1.2 2.3zM33 19l-6 2.2 1.2 2.3z" fill="#05070B" />
      <path d="M21.5 34.5h5L24 39z" fill="#05070B" />
    </svg>
  );
}

const P = {
  radar: 'M12 12l6-6M12 21a9 9 0 1 1 6.4-2.6M12 16.5a4.5 4.5 0 1 1 3.2-1.3M12 12h.01',
  bell: 'M6 9a6 6 0 0 1 12 0c0 7 3 7 3 8H3c0-1 3-1 3-8M10 21h4',
  archive: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 3.5-6 8-6s8 2 8 6',
  pulse: 'M3 12h4l3-8 4 16 3-8h4',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 15c2.5.7 4 2.4 4 5',
  log: 'M4 6h16M4 12h16M4 18h10',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
  out: 'M9 4H4v16h5M15 8l4 4-4 4M19 12H9',
  x: 'M6 6l12 12M18 6L6 18',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  star: 'M12 3l2.8 5.8 6.2.8-4.6 4.3 1.2 6.1L12 17l-5.600 3 1.2-6.100L3 9.6l6.2-.8z',
  check: 'M4 12.500l5 5L20 6.500',
  plus: 'M12 5v14M5 12h14',
  eye: 'M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  eyeoff: 'M3 3l18 18M10 5.200A9.600 9.600 0 0 1 12 5c6.500 0 10 7 10 7a17 17 0 0 1-3 3.800M6.500 6.600A16.500 16.500 0 0 0 2 12s3.500 7 10 7a10 10 0 0 0 4.200-.9M9.9 9.9a3 3 0 0 0 4.200 4.200',
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  send: 'M21 4L3 11l6 2.500L11.500 20l3-4.500L19 19z',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4M12 17.5h.01',
};
export const Icon = ({ n, size = 18, fill }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><path d={P[n]} /></svg>
);

const BTN = {
  primary: 'bg-acc text-[#05070B] border-acc font-bold tracking-[-0.01em]',
  ghost: 'border-line bg-raise/40 text-tx backdrop-blur-sm hover:border-acc/45 hover:bg-raise hover:shadow-[0_0_16px_rgba(254,232,0,0.14)]',
  quiet: 'border-transparent text-mut hover:bg-raise/70 hover:text-tx',
  danger: 'border-bad/40 bg-bad/10 text-bad hover:border-bad/70 hover:bg-bad/15 hover:shadow-[0_0_16px_rgba(255,77,109,0.22)]',
};
export const Button = ({ v = 'ghost', className, icon, children, ...p }) => (
  <button
    type="button"
    {...p}
    className={cx(
      'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg border px-3.5 text-sm transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40',
      BTN[v],
      className,
    )}
  >
    {icon && <Icon n={icon} size={16} />}{children}
  </button>
);

const TONE = {
  n: 'border-line bg-raise/50 text-mut',
  acc: 'border-acc/45 bg-acc/15 text-acctx shadow-[0_0_12px_rgba(254,232,0,0.18)]',
  ok: 'border-ok/35 bg-ok/10 text-ok shadow-[0_0_10px_rgba(0,245,160,0.16)]',
  warn: 'border-warn/40 bg-warn/10 text-warn',
  bad: 'border-bad/40 bg-bad/10 text-bad',
};
export const Badge = ({ tone = 'n', children, className }) => (
  <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-4 tabular-nums', TONE[tone], className)}>
    {children}
  </span>
);
export const Dot = ({ tone = 'ok', live }) => (
  <span
    className={cx(
      'inline-block h-2 w-2 shrink-0 rounded-full',
      {
        ok: 'bg-ok shadow-[0_0_8px_rgba(0,245,160,0.75)]',
        warn: 'bg-warn shadow-[0_0_8px_rgba(254,232,0,0.65)]',
        bad: 'bg-bad shadow-[0_0_8px_rgba(255,77,109,0.75)]',
        acc: 'bg-acc shadow-[0_0_8px_rgba(254,232,0,0.75)]',
      }[tone],
      live && 'live',
    )}
  />
);

export const Card = ({ className, children, ...p }) => (
  <div {...p} className={cx('ai-card min-w-0 rounded-xl', className)}>
    {children}
  </div>
);

export const PanelHead = ({ title, sub, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
    <div className="min-w-0">
      <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
      {sub && <p className="text-xs text-mut">{sub}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </div>
);

export const Empty = ({ title, children }) => (
  <div className="px-4 py-10 text-center">
    <p className="text-sm font-semibold">{title}</p>
    <p className="mx-auto mt-1 max-w-sm text-sm text-mut">{children}</p>
  </div>
);

export const Field = ({ label, children, className, hint }) => (
  <label className={cx('block min-w-0', className)}>
    <span className="mb-1.5 block text-xs font-medium text-mut">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-mut">{hint}</span>}
  </label>
);
export const Input = (p) => <input {...p} className={cx('inp', p.className)} />;
export const Select = ({ options, className, ...p }) => (
  <select {...p} className={cx('inp', className)}>
    {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}
  </select>
);
export const NumInput = ({ value, onChange, plain, ...p }) => (
  <Input {...p} inputMode="numeric" className="tabular-nums" value={plain ? value : sayi(value)} onChange={(e) => onChange(plain ? (e.target.value.replace(/\D/g, '').slice(0, 4) && Number(e.target.value.replace(/\D/g, '').slice(0, 4))) : rakam(e.target.value))} />
);

export const Switch = ({ on, onChange, label, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!on)}
    className="inline-flex h-11 w-14 shrink-0 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
  >
    <span className={cx('tilki-switch', on && 'on')}>
      <span className="tilki-knob" />
    </span>
  </button>
);

export const Chip = ({ on, children, ...p }) => (
  <button
    type="button"
    aria-pressed={on}
    {...p}
    className={cx(
      'inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg border px-3 text-sm transition-all duration-200',
      on
        ? 'border-acc/70 bg-acc/15 font-medium text-acctx shadow-[0_0_14px_rgba(254,232,0,0.18)]'
        : 'border-line bg-raise/30 text-mut hover:border-acc/35 hover:bg-raise hover:text-tx',
    )}
  >
    {children}
  </button>
);

const acikModallar = [];
export function Modal({ title, onClose, children, footer, wide }) {
  const id = useId();
  const ref = useRef(null);
  const kapat = useRef(onClose);
  kapat.current = onClose;
  useEffect(() => {
    const onceki = document.activeElement;
    acikModallar.push(id);
    ref.current.focus();
    const tus = (e) => {
      if (acikModallar[acikModallar.length - 1] !== id) return;
      if (e.key === 'Escape') { e.preventDefault(); kapat.current(); }
      if (e.key === 'Tab') {
        const f = [...ref.current.querySelectorAll('button,input,select,textarea,a[href]')].filter((x) => !x.disabled);
        if (!f.length) return;
        const ilk = f[0], son = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === ilk || document.activeElement === ref.current)) { e.preventDefault(); son.focus(); }
        else if (!e.shiftKey && document.activeElement === son) { e.preventDefault(); ilk.focus(); }
      }
    };
    document.addEventListener('keydown', tus);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', tus);
      acikModallar.splice(acikModallar.indexOf(id), 1);
      if (!acikModallar.length) document.body.style.overflow = '';
      onceki?.focus?.();
    };
  }, [id]);
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 backdrop-blur-md md:items-center md:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className={cx(
          'sheet ai-card relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl backdrop-blur-2xl outline-none shadow-[0_24px_64px_-12px_rgba(0,0,0,0.92),0_0_40px_-14px_rgba(254,232,0,0.24)] md:max-h-[88dvh] md:rounded-2xl',
          wide ? 'md:max-w-3xl' : 'md:max-w-md',
        )}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-acc/70 to-transparent" />
        <div className="flex items-center justify-between gap-3 border-b border-line py-2 pl-4 pr-2">
          <h2 id={id} className="text-base font-semibold tracking-tight">{title}</h2>
          <Button v="quiet" aria-label="Kapat" onClick={onClose}><Icon n="x" /></Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ title, children, action, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose} footer={<><Button onClick={onClose}>Vazgeç</Button><Button v="danger" onClick={() => { onClose(); onConfirm(); }}>{action}</Button></>}>
      <p className="text-sm text-mut">{children}</p>
    </Modal>
  );
}

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function Toasts({ children }) {
  const [list, setList] = useState([]);
  const ekle = useCallback((mesaj, tone = 'ok') => {
    const id = Math.random();
    setList((l) => [...l.slice(-2), { id, mesaj, tone }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={ekle}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:pr-6">
        {list.map((t) => (
          <div
            key={t.id}
            className="flex max-w-sm items-center gap-2.5 rounded-xl border border-acc/30 bg-raise/95 px-3.5 py-2.5 text-sm backdrop-blur-xl shadow-[0_12px_32px_rgba(0,0,0,0.75),0_0_20px_rgba(254,232,0,0.16)]"
          >
            <Dot tone={t.tone} />{t.mesaj}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
// Servis çağrısını çalıştırır; sonucu bildirim olarak gösterir.
export function useAct() {
  const toast = useToast();
  return useCallback(async (promise, mesaj) => {
    try { await promise; if (mesaj) toast(mesaj); return true; }
    catch (e) { toast(e.message, 'bad'); return false; }
  }, [toast]);
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export function CopyButton({ text, label = 'Kopyala' }) {
  const toast = useToast();
  return (
    <Button icon="copy" onClick={() => {
      const olmadi = () => toast(`Kopyalanamadı. Metni elle seçin: ${text}`, 'warn');
      try { navigator.clipboard.writeText(text).then(() => toast('Panoya kopyalandı'), olmadi); } catch { olmadi(); }
    }}>{label}</Button>
  );
}