-- Tilki Sniper · schema.sql
-- Supabase SQL Editor'de BİR KEZ, rls_policies.sql'den ÖNCE çalıştırın.
begin;

-- ───────────────────────── TABLOLAR ─────────────────────────
create table public.profiles (
  id                   uuid primary key references auth.users(id) on delete cascade,
  role                 text not null default 'dealer' check (role in ('dealer','admin')),
  status               text not null default 'active' check (status in ('active','suspended')),
  full_name            text not null check (char_length(full_name) between 1 and 120),
  phone                text not null default '' check (char_length(phone) <= 30),
  username             text not null unique check (username = lower(username)),
  alert_limit          integer not null default 5 check (alert_limit between 1 and 500),
  subscription_ends_at timestamptz not null default now(),
  telegram_chat_id     bigint unique,   -- bir Telegram hesabı yalnızca tek galericiye bağlanabilir
  telegram_username    text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create table public.telegram_link_tokens (
  token_hash  text primary key,         -- ham token saklanmaz, yalnızca SHA-256 özeti
  user_id     uuid not null references public.profiles(id) on delete cascade,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);

create table public.alerts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  name             text not null check (char_length(name) between 1 and 40),
  category         text not null default 'Otomobil' check (category in ('Otomobil','SUV & Arazi','Ticari')),
  brand            text not null check (char_length(brand) between 1 and 80),
  model            text not null default '' check (char_length(model) <= 120),
  trim_level       text not null default '' check (char_length(trim_level) <= 80),
  year_min         integer check (year_min between 1950 and 2100),
  year_max         integer check (year_max between 1950 and 2100),
  km_min           bigint check (km_min >= 0),
  km_max           bigint check (km_max >= 0),
  price_min        bigint check (price_min >= 0),
  price_max        bigint check (price_max >= 0),
  transmission     text check (transmission in ('Otomatik','Manuel')),
  fuel             text check (fuel in ('Benzin','Dizel','Hibrit','Elektrik')),
  color            text,
  cities           text[] not null default '{}' check (cardinality(cities) <= 81),
  no_heavy_damage  boolean not null default true,
  private_only     boolean not null default false,
  notify_price_drop boolean not null default true,
  include_keywords text[] not null default '{}' check (cardinality(include_keywords) <= 20),
  exclude_keywords text[] not null default '{}' check (cardinality(exclude_keywords) <= 20),
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (year_min is null or year_max is null or year_min <= year_max),
  check (km_min is null or km_max is null or km_min <= km_max),
  check (price_min is null or price_max is null or price_min <= price_max)
);

create table public.matched_listings (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles(id) on delete cascade,
  alert_id          uuid references public.alerts(id) on delete set null,
  alert_name        text not null,
  external_id       text not null check (char_length(external_id) between 1 and 80),
  title             text not null check (char_length(title) between 1 and 200),
  year              integer not null,
  km                bigint not null check (km >= 0),
  price             bigint not null check (price > 0),
  city              text not null,
  district          text not null default '',
  url               text not null check (url ~ '^https://'),
  price_drop_amount bigint not null default 0,
  below_market      boolean not null default false,
  is_read           boolean not null default false,
  is_favorite       boolean not null default false,
  dealer_note       text not null default '' check (char_length(dealer_note) <= 140),
  found_at          timestamptz not null default now(),
  queued_at         timestamptz not null default now(),  -- bildirim kuyruğuna giriş
  claimed_at        timestamptz,
  notified_at       timestamptz,
  notify_attempts   integer not null default 0,
  notify_error      text,
  unique (user_id, external_id)
);

create table public.bot_health_logs (
  id         bigint generated always as identity primary key,
  level      text not null check (level in ('success','warning','error')),
  type       text not null,
  source     text not null,
  message    text not null check (char_length(message) <= 500),
  metrics    jsonb,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id         bigint generated always as identity primary key,
  actor_id   uuid references auth.users(id) on delete set null,
  action     text not null,
  target_id  uuid,
  old_data   jsonb,
  new_data   jsonb,
  created_at timestamptz not null default now()
);

-- ───────────────────────── İNDEKSLER ─────────────────────────
create index profiles_role_idx        on public.profiles (role, status, subscription_ends_at);
create index tokens_user_idx          on public.telegram_link_tokens (user_id, created_at desc);
create index alerts_user_idx          on public.alerts (user_id);
create index alerts_active_idx        on public.alerts (category) where is_active;
create index listings_user_idx        on public.matched_listings (user_id, found_at desc);
create index listings_alert_idx       on public.matched_listings (alert_id);
create index listings_pending_idx     on public.matched_listings (queued_at) where notified_at is null;
create index health_created_idx       on public.bot_health_logs (created_at desc);
create index audit_created_idx        on public.audit_logs (created_at desc);
create index audit_actor_idx          on public.audit_logs (actor_id, action, created_at desc);

-- ───────────────────────── YARDIMCILAR ─────────────────────────
create function public.tr_lower(t text) returns text
language sql immutable set search_path = '' as $$
  select lower(translate(coalesce(t,''), 'İI', 'iı'))
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'admin' and status = 'active')
$$;

create function public.is_subscriber_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'dealer' and status = 'active'
                   and subscription_ends_at >= now())
$$;

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger alerts_touch   before update on public.alerts   for each row execute function public.touch_updated_at();

-- ─────────────── ALARM LİMİTİ VE KİLİT (veritabanı seviyesinde) ───────────────
create function public.enforce_alert_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p public.profiles; n integer;
begin
  if auth.uid() is not null and new.user_id <> auth.uid() and not public.is_admin() then
    raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501';
  end if;

  -- Profil satırı kilitlenir: eşzamanlı eklemeler limiti aşamaz.
  select * into p from public.profiles where id = new.user_id for update;
  if not found or p.role <> 'dealer' then
    raise exception 'Alarm yalnızca galerici hesabına tanımlanabilir.';
  end if;

  if tg_op = 'INSERT' then
    -- Pasifler dahil TOPLAM kurulu alarm
    select count(*) into n from public.alerts where user_id = new.user_id;
    if n >= p.alert_limit then
      raise exception 'Paket limitiniz dolu (% alarm).', p.alert_limit;
    end if;
  else
    if new.user_id <> old.user_id then raise exception 'Alarm sahibi değiştirilemez.'; end if;
    if new.is_active and not old.is_active then
      select count(*) into n from public.alerts where user_id = new.user_id and is_active;
      if n >= p.alert_limit then raise exception 'Paket limitiniz % aktif alarm.', p.alert_limit; end if;
    end if;
    -- Kilitli galerici yalnızca alarmı duraklatabilir.
    if auth.uid() = new.user_id and not public.is_subscriber_active() then
      if new.is_active or (to_jsonb(new) - array['is_active','updated_at'])
                       <> (to_jsonb(old) - array['is_active','updated_at']) then
        raise exception 'Hesabınız kilitli. Alarm işlemleri için yöneticinizle görüşün.';
      end if;
    end if;
  end if;
  return new;
end $$;

create trigger alerts_rules before insert or update on public.alerts
for each row execute function public.enforce_alert_rules();

-- ─────────────── PROFİL KORUMASI (RLS'e ek ikinci katman) ───────────────
create function public.guard_profile_columns() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;  -- sunucu (secret key) / SQL Editor
  if new.id <> old.id or new.role <> old.role or new.username <> old.username then
    raise exception 'Bu alan uygulama üzerinden değiştirilemez.' using errcode = '42501';
  end if;
  if not public.is_admin() and (
       new.status is distinct from old.status
    or new.alert_limit is distinct from old.alert_limit
    or new.subscription_ends_at is distinct from old.subscription_ends_at
    or new.telegram_chat_id is distinct from old.telegram_chat_id
    or new.telegram_username is distinct from old.telegram_username) then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
for each row execute function public.guard_profile_columns();

-- ─────────────── DENETİM KAYDI ───────────────
create function public.audit_profile_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare eylem text; mesaj text; seviye text := 'success';
begin
  if auth.uid() is null or not public.is_admin() then return new; end if;
  if new.status <> old.status then
    eylem := case new.status when 'suspended' then 'suspend' else 'activate' end;
    mesaj := new.full_name || case new.status when 'suspended' then ' hesabı donduruldu.' else ' hesabı aktifleştirildi.' end;
    if new.status = 'suspended' then seviye := 'warning'; end if;
  elsif new.alert_limit <> old.alert_limit then
    eylem := 'set_limit'; mesaj := new.full_name || ' alarm limiti ' || new.alert_limit || ' olarak güncellendi.';
  elsif new.subscription_ends_at <> old.subscription_ends_at then
    eylem := 'extend_subscription'; mesaj := new.full_name || ' abonelik bitişi güncellendi.';
  elsif new.telegram_chat_id is distinct from old.telegram_chat_id then
    eylem := 'reset_telegram'; mesaj := new.full_name || ' Telegram kilidi sıfırlandı.'; seviye := 'warning';
  else
    eylem := 'update_profile'; mesaj := new.full_name || ' profili güncellendi.';
  end if;
  insert into public.audit_logs (actor_id, action, target_id, old_data, new_data)
  values (auth.uid(), eylem, new.id, to_jsonb(old), to_jsonb(new));
  insert into public.bot_health_logs (level, type, source, message)
  values (seviye, 'Sistem', 'Yönetici', mesaj);
  return new;
end $$;

create trigger profiles_audit after update on public.profiles
for each row execute function public.audit_profile_change();

-- ─────────────── TELEGRAM BAĞLAMA ───────────────
create function public.create_telegram_link_token() returns json
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); p public.profiles; t text; son timestamptz := now() + interval '10 minutes';
begin
  select * into p from public.profiles where id = uid for update;
  if not found or p.role <> 'dealer' then raise exception 'Yetkiniz yok.' using errcode = '42501'; end if;
  if p.telegram_chat_id is not null then
    raise exception 'Telegram zaten bağlı. Sıfırlama için yöneticinize başvurun.';
  end if;
  if (select count(*) from public.telegram_link_tokens
      where user_id = uid and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Çok fazla kod ürettiniz. 10 dakika sonra tekrar deneyin.';
  end if;
  update public.telegram_link_tokens set used_at = now() where user_id = uid and used_at is null;
  t := 'TLK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));  -- 48 bit rastgele
  insert into public.telegram_link_tokens (token_hash, user_id, expires_at)
  values (encode(sha256(convert_to(t, 'utf8')), 'hex'), uid, son);
  return json_build_object('token', t, 'expires_at', son);
end $$;

-- Yalnızca telegram-webhook (secret key) çağırır. Tek işlemde doğrular ve kilitler.
create function public.consume_telegram_token(p_token text, p_chat_id bigint, p_username text) returns text
language plpgsql security definer set search_path = '' as $$
declare t public.telegram_link_tokens; p public.profiles;
begin
  select * into t from public.telegram_link_tokens
  where token_hash = encode(sha256(convert_to(p_token, 'utf8')), 'hex') for update;
  if not found then return 'invalid'; end if;
  if t.used_at is not null then return 'used'; end if;
  if t.expires_at < now() then return 'expired'; end if;

  select * into p from public.profiles where id = t.user_id for update;
  if p.telegram_chat_id is not null then return 'already_linked'; end if;

  begin
    update public.profiles set telegram_chat_id = p_chat_id, telegram_username = p_username where id = p.id;
  exception when unique_violation then
    return 'chat_in_use';
  end;
  update public.telegram_link_tokens set used_at = now() where token_hash = t.token_hash;
  insert into public.bot_health_logs (level, type, source, message)
  values ('success', 'Telegram', 'Bot', p.full_name || ' Telegram hesabını bağladı.');
  insert into public.audit_logs (actor_id, action, target_id) values (p.id, 'link_telegram', p.id);
  return 'ok';
end $$;

-- ─────────────── YÖNETİCİ İŞLEMLERİ ───────────────
create function public.admin_extend_subscription(p_user uuid, p_days integer default 30) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Yönetici yetkisi gerekir.' using errcode = '42501'; end if;
  if p_days not between 1 and 366 then raise exception 'Geçersiz gün sayısı.'; end if;
  update public.profiles set subscription_ends_at =
    (((greatest(subscription_ends_at, now()) at time zone 'Europe/Istanbul')::date + p_days) + time '23:59')
      at time zone 'Europe/Istanbul'
  where id = p_user and role = 'dealer';
  if not found then raise exception 'Galerici bulunamadı.'; end if;
end $$;

create function public.admin_reset_telegram(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Yönetici yetkisi gerekir.' using errcode = '42501'; end if;
  update public.profiles set telegram_chat_id = null, telegram_username = null
  where id = p_user and role = 'dealer';
  if not found then raise exception 'Galerici bulunamadı.'; end if;
  update public.telegram_link_tokens set used_at = now() where user_id = p_user and used_at is null;
end $$;

-- ─────────────── EŞLEŞTİRME VE BİLDİRİM KUYRUĞU ───────────────
-- Marka/model alanında "/" veya "," ile birden çok değer verilebilir.
-- Dahil kelimelerin TÜMÜ geçmeli, hariç kelimelerin HİÇBİRİ geçmemeli.
create function public.alert_matches(a public.alerts, p jsonb) returns boolean
language sql stable set search_path = '' as $$
  select
        a.category = p->>'category'
    and exists (select 1 from regexp_split_to_table(a.brand, '[,/]') x
                where public.tr_lower(btrim(x)) = public.tr_lower(p->>'brand'))
    and (a.model = '' or exists (select 1 from regexp_split_to_table(a.model, '[,/]') x
                where public.tr_lower(btrim(x)) = public.tr_lower(p->>'model')))
    and (a.trim_level = '' or strpos(public.tr_lower(concat_ws(' ', p->>'trim', p->>'title')), public.tr_lower(a.trim_level)) > 0)
    and (a.year_min  is null or (p->>'year')::int    >= a.year_min)
    and (a.year_max  is null or (p->>'year')::int    <= a.year_max)
    and (a.km_min    is null or (p->>'km')::bigint   >= a.km_min)
    and (a.km_max    is null or (p->>'km')::bigint   <= a.km_max)
    and (a.price_min is null or (p->>'price')::bigint >= a.price_min)
    and (a.price_max is null or (p->>'price')::bigint <= a.price_max)
    and (a.transmission is null or a.transmission = p->>'transmission')
    and (a.fuel  is null or a.fuel  = p->>'fuel')
    and (a.color is null or a.color = p->>'color')
    and (cardinality(a.cities) = 0 or p->>'city' = any(a.cities))
    and (not a.no_heavy_damage or coalesce((p->>'heavy_damage')::boolean, true) = false)
    and (not a.private_only    or coalesce((p->>'from_owner')::boolean, false))
    and not exists (select 1 from unnest(a.include_keywords) k
          where strpos(public.tr_lower(concat_ws(' ', p->>'title', p->>'description')), public.tr_lower(k)) = 0)
    and not exists (select 1 from unnest(a.exclude_keywords) k
          where strpos(public.tr_lower(concat_ws(' ', p->>'title', p->>'description')), public.tr_lower(k)) > 0)
$$;

create function public.ingest_listing(p jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare a public.alerts; old public.matched_listings; n integer := 0; fiyat bigint := (p->>'price')::bigint;
begin
  -- Aynı ilanın eşzamanlı işlenmesini sıraya sokar
  perform pg_advisory_xact_lock(hashtext(p->>'external_id'));

  -- Daha önce yakalanmış ilanlarda fiyat düşüşü
  for old in select * from public.matched_listings
             where external_id = p->>'external_id' and fiyat < price for update loop
    update public.matched_listings m set
      price = fiyat,
      price_drop_amount = m.price_drop_amount + (m.price - fiyat)
    where m.id = old.id;
    update public.matched_listings m set is_read = false, queued_at = now(), notified_at = null,
           claimed_at = null, notify_attempts = 0
    where m.id = old.id
      and exists (select 1 from public.alerts x where x.id = m.alert_id and x.is_active and x.notify_price_drop);
    n := n + 1;
  end loop;

  -- Yeni eşleşmeler: galerici başına tek kayıt
  for a in
    select distinct on (al.user_id) al.* from public.alerts al
    join public.profiles pr on pr.id = al.user_id
    where al.is_active and pr.role = 'dealer' and pr.status = 'active' and pr.subscription_ends_at >= now()
      and public.alert_matches(al, p)
    order by al.user_id, al.created_at
  loop
    insert into public.matched_listings
      (user_id, alert_id, alert_name, external_id, title, year, km, price, city, district, url, below_market)
    values (a.user_id, a.id, a.name, p->>'external_id', p->>'title', (p->>'year')::int, (p->>'km')::bigint, fiyat,
            p->>'city', coalesce(p->>'district',''), p->>'url', coalesce((p->>'below_market')::boolean, false))
    on conflict (user_id, external_id) do nothing;
    if found then n := n + 1; end if;
  end loop;
  return n;
end $$;

create function public.claim_notifications(p_limit integer default 25)
returns table (listing_id uuid, chat_id bigint, title text, year integer, km bigint, price bigint,
               city text, district text, url text, alert_name text, drop_amount bigint)
language sql security definer set search_path = '' as $$
  with secilen as (
    select m.id from public.matched_listings m
    join public.profiles p on p.id = m.user_id
    where m.notified_at is null and m.notify_attempts < 5
      and m.queued_at > now() - interval '24 hours'
      and (m.claimed_at is null or m.claimed_at < now() - interval '1 minute')
      and p.telegram_chat_id is not null and p.status = 'active' and p.subscription_ends_at >= now()
    order by m.queued_at
    limit p_limit
    for update of m skip locked
  )
  update public.matched_listings m
     set claimed_at = now(), notify_attempts = m.notify_attempts + 1
    from secilen s, public.profiles p
   where m.id = s.id and p.id = m.user_id
  returning m.id, p.telegram_chat_id, m.title, m.year, m.km, m.price, m.city, m.district, m.url,
            m.alert_name, m.price_drop_amount
$$;

-- ─────────────── REALTIME ───────────────
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.profiles, public.matched_listings, public.alerts;
  end if;
end $$;

commit;
