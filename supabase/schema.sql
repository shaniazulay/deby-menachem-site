-- Debi Menachem booking – Supabase schema.
-- Run once in Supabase → SQL Editor. All access goes through the Vercel API with the service key;
-- RLS is enabled with NO policies, so the public anon key cannot read or write anything.

create table if not exists settings (
  key   text primary key,
  value jsonb not null
);

create table if not exists services (
  id           text primary key,          -- reflex | massage | stones | cupping
  name         text not null,
  duration_min int  not null default 60,
  price        int,
  active       boolean not null default true,
  sort         int not null default 0,
  blurb        text,
  image        text,
  note         text                         -- conditional note shown when this treatment is chosen
);

create table if not exists blocks (
  id         uuid primary key default gen_random_uuid(),
  date_from  date not null,
  date_to    date not null,
  start_min  int,                           -- null = whole day
  end_min    int,
  note       text
);

create table if not exists extra_slots (
  id        uuid primary key default gen_random_uuid(),
  date      date not null,
  start_min int  not null
);

create table if not exists appointments (
  id            uuid primary key default gen_random_uuid(),
  token         text not null unique,
  service_id    text not null,
  service_name  text not null,
  date          date not null,
  start_min     int  not null,
  duration_min  int  not null,
  name          text not null,
  phone         text not null,
  voucher_code  text,
  price         int,
  status        text not null default 'confirmed' check (status in ('confirmed','cancelled','no_show')),
  source        text not null default 'customer' check (source in ('customer','admin')),
  note          text,
  gcal_event_id text,
  created_at    timestamptz not null default now(),
  cancelled_at  timestamptz
);
-- Two confirmed appointments can never share the same start (race-safe double booking guard).
create unique index if not exists appointments_slot_unique on appointments (date, start_min) where status = 'confirmed';
create index if not exists appointments_phone on appointments (phone, date);
-- A voucher code can sit on only one live (not cancelled) appointment – the last guard against using a voucher twice.
create unique index if not exists appointments_voucher_unique on appointments (voucher_code) where voucher_code is not null and status <> 'cancelled';

create table if not exists vouchers (
  code           text primary key,          -- DEBI-XXXXXX
  service_id     text,                      -- null = any treatment
  recipient      text,
  note           text,
  expires_on     date,
  status         text not null default 'active' check (status in ('active','redeemed','expired','cancelled')),
  appointment_id uuid references appointments(id),
  created_at     timestamptz not null default now(),
  redeemed_at    timestamptz
);

create table if not exists rate_hits (
  key text not null,                        -- hashed IP / phone, never the raw value
  at  timestamptz not null default now()
);
create index if not exists rate_hits_key_at on rate_hits (key, at);

alter table settings     enable row level security;
alter table services     enable row level security;
alter table blocks       enable row level security;
alter table extra_slots  enable row level security;
alter table appointments enable row level security;
alter table vouchers     enable row level security;
alter table rate_hits    enable row level security;

-- Only the server (service_role key, kept in Vercel) may touch the data. anon/authenticated get nothing.
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Initial treatments (prices/notes can be edited later from the admin screen).
insert into services (id, name, duration_min, price, sort, blurb, image, note) values
 ('reflex','רפלקסולוגיה',60,250,1,'לחיצות מדויקות על נקודות בכפות הרגליים, שמסייעות להפיג מתחים ולהחזיר תחושה של איזון.','svc-reflex.webp','בהריון – חשוב לעדכן אותי מראש, כדי שאתאים את הטיפול לשלב שבו את נמצאת.'),
 ('massage','עיסוי משולב',60,250,2,'כמה טכניקות עיסוי בטיפול אחד – לרוגע, לשחרור שרירים ולתחושת זרימה בגוף.','svc-massage.webp','יש פציעה, ניתוח לאחרונה או כאב מסוים? ספרי לי כשנפגש, ונתאים את העיסוי.'),
 ('stones','אבנים חמות',60,250,3,'אבני בזלת מחוממות לאורך הגוף, שהחום שלהן חודר לעומק השרירים ומשחרר מתחים עמוקים.','svc-stones.webp','לא מומלץ בהריון, עם לחץ דם גבוה או בעיות בכלי הדם. רגישה לחום? ספרי לי מראש.'),
 ('cupping','כוסות רוח',60,250,4,'שיטה מסורתית להקלה על כאבי שרירים, לשחרור נקודות תפוסות ולשיפור זרימת הדם.','svc-cupping.webp','לא מומלץ בהריון, על עור פגוע או עם נטילת מדללי דם. אחרי הטיפול ייתכנו סימנים עגולים על העור לכמה ימים.')
on conflict (id) do nothing;
