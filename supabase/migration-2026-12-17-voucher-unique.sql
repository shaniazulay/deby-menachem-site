-- Run once in Supabase → SQL Editor (17/12/2026).
-- 1) Shows codes that are already on more than one live appointment (should return no rows):
select voucher_code, count(*) from appointments
where voucher_code is not null and status <> 'cancelled'
group by voucher_code having count(*) > 1;

-- 2) The guard itself: a voucher code can sit on only one live appointment.
create unique index if not exists appointments_voucher_unique
  on appointments (voucher_code) where voucher_code is not null and status <> 'cancelled';
