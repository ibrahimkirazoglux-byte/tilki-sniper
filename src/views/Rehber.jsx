import React, { useState } from 'react';
import { Badge, Button, Card, Icon, PanelHead, cx } from '../ui';

const ADIMLAR = [
  {
    no: '01',
    baslik: 'Telegram Hesabını Bağla',
    ozet: 'Anlık bildirimlerin cebine düşmesi için tek seferlik bağlantıyı tamamla.',
    maddeler: [
      'Sol menüden Telegram & Hesap sekmesine gir ve bağlantı kodu oluştur.',
      'Kodu @TilkiSniperBOT sohbetine gönderdiğinde hesabın saniyeler içinde kilitlenir.',
      'Bağlantı aktif olduktan sonra site açık olmasa bile bildirimler Telegram’a düşer.',
    ],
    buton: 'Telegram & Hesap’a Git',
    hedef: 'hesap',
  },
  {
    no: '02',
    baslik: 'Radar Alarmını Kur',
    ozet: 'Aradığın aracı 3 adımda tanımla, gerisini tarama motoruna bırak.',
    maddeler: [
      '1. Adım (Araç): Alarm adı, kategori, marka, model ve istersen motor / paket seç.',
      '2. Adım (Kriterler): Fiyat, yıl, KM aralığı ile vites, yakıt, renk ve il sınırlarını belirle.',
      '3. Adım (Hasar & Boya): Ağır hasar, değişensiz, boyasız ve fiyat düşüşü tercihlerini aç veya kapat.',
    ],
    buton: 'Alarmlarım’a Git',
    hedef: 'alarmlar',
  },
  {
    no: '03',
    baslik: 'Canlı Radar & Arşivden Takip Et',
    ozet: 'Eşleşen ilanları kaçırmadan incele, favorile ve kendi notunu düş.',
    maddeler: [
      'Yeni eşleşmeler hem Telegram mesajı olarak hem de Özet & Canlı Radar ekranına anında düşer.',
      'İlgi çeken araçları Arşiv sekmesinde yıldızlayıp favoriye alabilir, kendi galeri notunu yazabilirsin.',
      'İhtiyacın olmayan alarmları silmeden tek tıkla pasife alıp limitini koruyabilirsin.',
    ],
    buton: 'Canlı Radar’a Git',
    hedef: 'radar',
  },
];

const KURALLAR = [
  {
    baslik: 'Boş Bırakılan Alan = Tümü',
    aciklama: 'Motor, paket, renk veya il seçmezsen o alanda kısıtlama uygulanmaz; tüm seçenekler taranır.',
  },
  {
    baslik: 'Ağır Hasar Kayıtlı Anahtarı',
    aciklama: 'Kapalıyken yalnızca ağır hasarsız araçlar gelir. Açarsan ağır hasar kayıtlı ilanlar da radara düşer.',
  },
  {
    baslik: 'Değişensiz & Boyasız Filtresi',
    aciklama: 'Açık bırakıldığında ilan başlığı veya açıklamasında bu ibareler geçen araçları süzer.',
  },
  {
    baslik: 'Fiyat Düşüşü Bildirimi',
    aciklama: 'Açık olduğunda kriterlerine uyan bir ilanın fiyatı düştüğü an tekrar uyarı alırsın.',
  },
];

const SSS = [
  {
    soru: 'Alarm kurdum ama bildirim gelmiyor, neyi kontrol etmeliyim?',
    cevap: 'Sırasıyla şu 4 noktaya bak: 1) Telegram & Hesap sekmesinde durum "Bağlı" mı? 2) Alarmlarım sekmesinde alarmın anahtarı açık mı? 3) Fiyat, KM veya yıl aralığını fazla dar tutmuş olabilir misin? 4) Abonelik süren aktif mi?',
  },
  {
    soru: 'Başka bir Telegram hesabına geçmek istiyorum, nasıl değiştiririm?',
    cevap: 'Hesap güvenliği için her üyelik tek bir Telegram hesabına kilitlenir. Numara veya hesap değiştirdiğinde yöneticiyle iletişime geçmen yeterli; kilidi sıfırladığında yeni hesabını hemen bağlayabilirsin.',
  },
  {
    soru: 'Alarm limitim doldu, yeni alarm ekleyemiyorum.',
    cevap: 'Alarmlarım sekmesinden artık aramadığın eski alarmları silebilir veya yöneticiyle görüşerek paket alarm limitini yükselttirebilirsin.',
  },
  {
    soru: 'Arşivdeki ilanlara yazdığım notları başkası görebilir mi?',
    cevap: 'Hayır. Kurduğun alarmlar, yakalanan ilanların, favorilerin ve araçlara düştüğün notlar yalnızca senin hesabına özeldir.',
  },
];

export default function Rehber({ git }) {
  const [acikSoru, setAcikSoru] = useState(0);

  return (
    <div className="space-y-4">
      {/* Üst Özet Kartı */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Badge tone="acc">Hızlı Başlangıç</Badge>
              <span className="text-xs text-mut">3 adımda aktif takip</span>
            </div>
            <h2 className="mt-2 text-base font-semibold tracking-tight sm:text-lg">
              Tilki Sniper Nasıl Kullanılır?
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-mut">
              Kriterlerine uyan araç ilanlarını 7/24 tarayıp saniyeler içinde Telegram’a ve paneline düşüren kişisel radarını birkaç dakikada kurabilirsin.
            </p>
          </div>
          <Button v="primary" icon="bell" onClick={() => git('alarmlar')}>
            Alarmlarıma Git
          </Button>
        </div>
      </Card>

      {/* 3 Adımda Kullanım */}
      <div className="grid gap-3 lg:grid-cols-3">
        {ADIMLAR.map((a) => (
          <Card key={a.no} className="flex flex-col p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-acc/35 bg-acc/15 font-mono text-xs font-bold text-acctx">
                {a.no}
              </span>
              <Badge tone="n">Adım {Number(a.no)}/3</Badge>
            </div>
            <h3 className="mt-3 text-sm font-semibold">{a.baslik}</h3>
            <p className="mt-1 text-xs text-mut">{a.ozet}</p>
            <ul className="mt-3 flex-1 space-y-2 border-t border-line pt-3 text-xs leading-relaxed text-tx/90">
              {a.maddeler.map((m) => (
                <li key={m} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-acc" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 pt-1">
              <Button className="w-full" onClick={() => git(a.hedef)}>
                {a.buton}
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Filtre İpuçları */}
      <Card>
        <PanelHead title="Alarm Kurarken Bilmen Gerekenler" sub="Daha isabetli bildirimler için kısa özet" />
        <div className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0">
          {KURALLAR.map((k, i) => (
            <div
              key={k.baslik}
              className={cx(
                'p-4',
                i >= 2 && 'sm:border-t sm:border-line',
                i % 2 === 1 && 'sm:border-l sm:border-line',
              )}
            >
              <p className="text-sm font-semibold">{k.baslik}</p>
              <p className="mt-1 text-xs leading-relaxed text-mut">{k.aciklama}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Sık Sorulan Sorular */}
      <Card>
        <PanelHead title="Sık Sorulan Sorular" />
        <div className="divide-y divide-line">
          {SSS.map((item, idx) => {
            const acik = acikSoru === idx;
            return (
              <div key={item.soru}>
                <button
                  type="button"
                  aria-expanded={acik}
                  onClick={() => setAcikSoru(acik ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-medium transition-colors hover:bg-raise/50"
                >
                  <span>{item.soru}</span>
                  <span className={cx('shrink-0 text-mut transition-transform duration-200', acik && 'rotate-45 text-acctx')}>
                    <Icon n="plus" size={16} />
                  </span>
                </button>
                {acik && (
                  <p className="px-4 pb-4 text-xs leading-relaxed text-mut">
                    {item.cevap}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}