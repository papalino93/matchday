-- Accesso email anche da un'altra app (es. app installata su iPhone):
-- codice di 6 cifre da digitare + attesa che il link venga confermato altrove.
alter table login_tokens add column if not exists poll_hash text;
alter table login_tokens add column if not exists code_hash text;
alter table login_tokens add column if not exists attempts int not null default 0;
alter table login_tokens add column if not exists confirmed_user_id uuid references users(id) on delete cascade;
alter table login_tokens add column if not exists claimed_at timestamptz;
create unique index if not exists login_tokens_poll_idx on login_tokens (poll_hash);
alter table login_tokens add column if not exists requested_from text;
