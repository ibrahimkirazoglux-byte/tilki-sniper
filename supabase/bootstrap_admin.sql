-- İlk yönetici:
-- 1) Dashboard → Authentication → Users → Add user → admin@tilki.local + güçlü şifre ("Auto Confirm User" açık)
-- 2) Bu dosyayı SQL Editor'de çalıştırın. Uygulamaya "admin" kullanıcı adıyla girersiniz.
insert into public.profiles (id, role, full_name, username, alert_limit, subscription_ends_at)
select id, 'admin', 'Sistem Yöneticisi', 'admin', 1, now() + interval '100 years'
from auth.users where email = 'admin@tilki.local'
returning username, role;
