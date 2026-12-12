-- Accesso tramite il bot Telegram (deep link t.me/<bot>?start=<token>)
create table if not exists bot_logins (
  token_hash text primary key,
  link_user_id uuid references users(id) on delete cascade,
  telegram_id bigint,
  telegram_username text,
  name text,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
