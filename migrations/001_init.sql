-- matchday: schema iniziale (account, sessioni, promemoria)
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  telegram_id bigint unique,
  telegram_username text,
  name text,
  photo_url text,
  prefs jsonb,
  prefs_updated_at timestamptz,
  telegram_notify boolean not null default true,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on sessions(user_id);

create table if not exists login_tokens (
  token_hash text primary key,
  email text not null,
  link_user_id uuid references users(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_user_idx on push_subscriptions(user_id);

create table if not exists sent_reminders (
  user_id uuid not null references users(id) on delete cascade,
  event_id text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

create table if not exists rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null
);
