export const KATEGORILER = [
  'Otomobil',
  'Arazi, SUV & Pickup',
  'Elektrikli Araçlar',
  'Motosiklet',
  'Minivan & Panelvan',
  'Ticari Araçlar',
  'Hasarlı Araçlar',
  'Klasik Araçlar',
  'ATV',
  'UTV',
  'Engelli Plakalı Araçlar',
];

export const MARKALAR = {
  Otomobil: [
    'Abarth', 'Aion', 'Alfa Romeo', 'Alpine', 'Anadol', 'Arora', 'Aston Martin', 'Audi',
    'Bajaj', 'Bentley', 'BMW', 'Buick', 'BYD', 'Cadillac', 'Chery', 'Chevrolet',
    'Chrysler', 'Citroen', 'Cupra', 'Dacia', 'Daewoo', 'Daihatsu', 'Dodge', 'DS Automobiles',
    'Eagle', 'Ferrari', 'Fiat', 'Ford', 'Forever', 'Geely', 'Honda', 'Hyundai',
    'I-GO', 'Ikco', 'Infiniti', 'Isuzu', 'Jaguar', 'Jinpeng', 'Karea', 'Kia',
    'Kuba', 'Lada', 'Lamborghini', 'Lancia', 'Leapmotor', 'Lexus', 'Lincoln', 'Lotus',
    'Luqi', 'Marcos', 'Maserati', 'Mazda', 'McLaren', 'Mercedes-Benz', 'Mercury', 'MG',
    'Micro', 'Mini', 'Mitsubishi', 'Morgan', 'Motolux', 'Nieve', 'Niğmer', 'Nissan',
    'Opel', 'Ortimobil', 'Peugeot', 'Plymouth', 'Polestar', 'Pontiac', 'Porsche', 'Proton',
    'Rainwoll', 'Reeder', 'Regal Raptor', 'Relive', 'Renault', 'RKS', 'Rolls-Royce', 'Rover',
    'Saab', 'Seat', 'Skoda', 'Smart', 'Subaru', 'Suzuki', 'Tata', 'Tesla',
    'The London Taxi', 'Tofaş', 'TOGG', 'Toyota', 'Vanderhall', 'Volkswagen', 'Volta', 'Volvo',
    'XEV', 'Yuki', 'Zlin Motors',
  ],
};

export const MODELLER = {
  Otomobil: {
    BMW: [
      '1 Serisi',
      '2 Serisi',
      '3 Serisi',
      '4 Serisi',
      '5 Serisi',
      '6 Serisi',
      '7 Serisi',
      '8 Serisi',
      'i Serisi',
      'M Serisi',
      'Z Serisi',
    ],
  },
};

export const ILLER = 'Adana,Adıyaman,Afyonkarahisar,Ağrı,Aksaray,Amasya,Ankara,Antalya,Ardahan,Artvin,Aydın,Balıkesir,Bartın,Batman,Bayburt,Bilecik,Bingöl,Bitlis,Bolu,Burdur,Bursa,Çanakkale,Çankırı,Çorum,Denizli,Diyarbakır,Düzce,Edirne,Elazığ,Erzincan,Erzurum,Eskişehir,Gaziantep,Giresun,Gümüşhane,Hakkari,Hatay,Iğdır,Isparta,İstanbul,İzmir,Kahramanmaraş,Karabük,Karaman,Kars,Kastamonu,Kayseri,Kilis,Kırıkkale,Kırklareli,Kırşehir,Kocaeli,Konya,Kütahya,Malatya,Manisa,Mardin,Mersin,Muğla,Muş,Nevşehir,Niğde,Ordu,Osmaniye,Rize,Sakarya,Samsun,Şanlıurfa,Siirt,Sinop,Sivas,Şırnak,Tekirdağ,Tokat,Trabzon,Tunceli,Uşak,Van,Yalova,Yozgat,Zonguldak'.split(',');

export const bosAlarm = {
  ad: '', kategori: 'Otomobil', marka: '', model: '', paket: '',
  yilMin: '', yilMax: '', kmMin: '', kmMax: '', fiyatMin: '', fiyatMax: '',
  vites: 'Tümü', yakit: 'Tümü', renk: '', iller: [],
  hasarsiz: true, sahibinden: false, fiyatDususu: true, dahil: [], haric: [], aktif: true,
};