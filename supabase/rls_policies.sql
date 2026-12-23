-- Tilki Sniper · rls_policies.sql  (schema.sql'den SONRA çalıştırın)
begin;

alter table public.profiles             enable row level security;
alter table public.telegram_link_tokens enable row level security;
alter table public.alerts               enable row level security;
alter table public.matched_listings     enable row level security;
alter table public.bot_health_logs      enable row level security;
alter table public.audit_logs           enable row level security;

-- ─────────────── TABLO YETKİLERİ: önce her şeyi kapat ───────────────
revoke all on public.profiles, public.telegram_link_tokens, public.alerts,
              public.matched_listings, public.bot_health_logs, public.audit_logs
  from public, anon, authenticated;

grant select, update                 on public.profiles         to authenticated;
grant select, insert, update, delete on public.alerts           to authenticated;
grant select                         on public.matched_listings to authenticated;
grant update (is_read, is_favorite, dealer_note) on public.matched_listings to authenticated;
grant select                         on public.bot_health_logs  to authenticated;
grant select                         on public.audit_logs       to authenticated;
-- telegram_link_tokens: istemciye hiçbir yetki yok (yalnızca RPC üzerinden)

grant all on public.profiles, public.telegram_link_tokens, public.alerts,
             public.matched_listings, public.bot_health_logs, public.audit_logs to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ─────────────── profiles ───────────────
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
-- Galericinin UPDATE politikası YOKTUR: role, status, limit, süre, Telegram alanları dokunulmazdır.
create policy profiles_admin_update on public.profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
-- INSERT yalnızca create-dealer Edge Function (secret key) ile yapılır.

-- ─────────────── alerts ───────────────
create policy alerts_select on public.alerts for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy alerts_dealer_insert on public.alerts for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_subscriber_active()));
create policy alerts_dealer_update on public.alerts for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and ((select public.is_subscriber_active()) or not is_active));
create policy alerts_dealer_delete on public.alerts for delete to authenticated
  using (user_id = (select auth.uid()));
create policy alerts_admin_all on public.alerts for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ─────────────── matched_listings ───────────────
create policy listings_select on public.matched_listings for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy listings_owner_update on public.matched_listings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ─────────────── loglar: yalnızca yönetici okur, kimse değiştiremez ───────────────
create policy health_admin_select on public.bot_health_logs for select to authenticated
  using ((select public.is_admin()));
create policy audit_admin_select on public.audit_logs for select to authenticated
  using ((select public.is_admin()));

-- ─────────────── FONKSİYON YETKİLERİ ───────────────
revoke execute on function
  public.tr_lower(text), public.is_admin(), public.is_subscriber_active(),
  public.touch_updated_at(), public.enforce_alert_rules(), public.guard_profile_columns(),
  public.audit_profile_change(), public.create_telegram_link_token(),
  public.consume_telegram_token(text, bigint, text),
  public.admin_extend_subscription(uuid, integer), public.admin_reset_telegram(uuid),
  public.alert_matches(public.alerts, jsonb), public.ingest_listing(jsonb),
  public.claim_notifications(integer)
from public, anon, authenticated;

grant execute on function
  public.is_admin(), public.is_subscriber_active(), public.create_telegram_link_token(),
  public.admin_extend_subscription(uuid, integer), public.admin_reset_telegram(uuid)
to authenticated;

grant execute on function
  public.tr_lower(text), public.is_admin(), public.is_subscriber_active(),
  public.consume_telegram_token(text, bigint, text),
  public.alert_matches(public.alerts, jsonb), public.ingest_listing(jsonb),
  public.claim_notifications(integer)
to service_role;

commit;
