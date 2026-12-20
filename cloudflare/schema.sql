-- Booking system – Cloudflare D1 (SQLite) schema. Same tables as supabase/schema.sql.
-- Run once per customer database:
--   npx wrangler d1 execute <database-name> --remote --file=cloudflare/schema.sql
-- Only the Worker (binding DB) can reach the database; it is never exposed to the browser.
-- Dates are 'YYYY-MM-DD' text, timestamps are ISO-8601 UTC text, ids are UUID text made by the Worker.

create table if not exists settings (
  key   text primary key,
  value text not null                       -- JSON
);

create table if not exists services (
  id           text primary key,
  name         text not null,
  duration_min integer not null default 60,
  price        integer,
  active       integer not null default 1,  -- 0 / 1
  sort         integer not null default 0,
  blurb        text,
  image        text,
  note         text
);

create table if not exists blocks (
  id         text primary key,
  date_from  text not null,
  date_to    text not null,
  start_min  integer,                       -- null = whole day
  end_min    integer,
  note       text
);

create table if not exists extra_slots (
  id        text primary key,
  date      text not null,
  start_min integer not null
);

create table if not exists appointments (
  id            text primary key,
  token         text not null unique,
  service_id    text not null,
  service_name  text not null,
  date          text not null,
  start_min     integer not null,
  duration_min  integer not null,
  name          text not null,
  phone         text not null,
  voucher_code  text,
  price         integer,
  status        text not null default 'confirmed' check (status in ('confirmed','cancelled','no_show')),
  source        text not null default 'customer' check (source in ('customer','admin')),
  note          text,
  gcal_event_id text,
  created_at    text not null,
  cancelled_at  text
);
-- Two confirmed appointments can never share the same start (race-safe double booking guard).
create unique index if not exists appointments_slot_unique on appointments (date, start_min) where status = 'confirmed';
create index if not exists appointments_phone on appointments (phone, date);
-- A voucher code can sit on only one live (not cancelled) appointment.
create unique index if not exists appointments_voucher_unique on appointments (voucher_code) where voucher_code is not null and status <> 'cancelled';

create table if not exists vouchers (
  code           text primary key,
  service_id     text,                      -- null = any treatment
  recipient      text,
  note           text,
  expires_on     text,
  status         text not null default 'active' check (status in ('active','redeemed','expired','cancelled')),
  appointment_id text references appointments(id),
  created_at     text not null,
  redeemed_at    text
);

create table if not exists rate_hits (
  key text not null,                        -- hashed IP / phone, never the raw value
  at  integer not null                      -- epoch milliseconds
);
create index if not exists rate_hits_key_at on rate_hits (key, at);
