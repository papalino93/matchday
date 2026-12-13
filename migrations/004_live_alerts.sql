-- Avvisi in diretta (sci, scherma): ogni avviso parte una volta sola per evento.
create table if not exists live_alerts (
  event_id text not null,
  key text not null,
  sent_at timestamptz not null default now(),
  primary key (event_id, key)
);
