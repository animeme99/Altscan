create table if not exists symbols (
  id bigserial primary key,
  symbol text not null unique,
  base_asset text not null,
  quote_asset text not null default 'USDT',
  sector text not null default 'Unknown',
  exchange text not null default 'BINANCE',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists candles (
  symbol text not null,
  exchange text not null,
  interval text not null,
  open_time timestamptz not null,
  open numeric not null,
  high numeric not null,
  low numeric not null,
  close numeric not null,
  volume numeric not null,
  quote_volume numeric not null,
  primary key (symbol, exchange, interval, open_time)
);

create table if not exists technical_features (
  symbol text not null,
  interval text not null,
  calculated_at timestamptz not null,
  ema20 numeric,
  ema50 numeric,
  rsi14 numeric,
  atr_pct numeric,
  macd numeric,
  trend_state text,
  primary key (symbol, interval, calculated_at)
);

create table if not exists relative_strength (
  symbol text not null,
  window text not null,
  calculated_at timestamptz not null,
  rs_btc_pct numeric not null,
  rs_eth_pct numeric not null,
  rank_percentile numeric not null,
  primary key (symbol, window, calculated_at)
);

create table if not exists scores (
  symbol text not null,
  calculated_at timestamptz not null,
  action text not null,
  final_score numeric not null,
  market_permission text not null,
  breakdown jsonb not null,
  explanation jsonb not null,
  source_freshness jsonb not null,
  primary key (symbol, calculated_at)
);

create table if not exists alerts (
  id text primary key,
  timestamp timestamptz not null,
  type text not null,
  symbol text,
  action text not null,
  score numeric,
  reason text not null,
  risk_flags text[] not null default '{}',
  detail_url text not null
);

create table if not exists journal_signals (
  id text primary key,
  timestamp timestamptz not null,
  symbol text not null,
  signal_type text not null,
  action text not null,
  score numeric not null,
  market_regime text not null,
  macro_risk text not null,
  entry_price numeric not null,
  risk_flags text[] not null default '{}',
  snapshot jsonb not null
);

create table if not exists journal_outcomes (
  signal_id text primary key references journal_signals(id) on delete cascade,
  mfe_1h_pct numeric,
  mae_1h_pct numeric,
  mfe_4h_pct numeric,
  mae_4h_pct numeric,
  mfe_24h_pct numeric,
  mae_24h_pct numeric,
  outcome text not null,
  notes text,
  evaluated_at timestamptz not null default now()
);

create table if not exists data_source_status (
  key text primary key,
  source text not null,
  display_name text not null,
  category text not null,
  status text not null,
  last_updated_at timestamptz not null,
  latency_ms integer,
  disabled_reason text,
  message text not null
);

create table if not exists coinglass_endpoint_status (
  key text primary key,
  priority text not null,
  status text not null,
  last_probe_at timestamptz not null,
  cadence_seconds integer not null,
  degraded_behavior text not null,
  message text not null
);

create index if not exists candles_symbol_interval_time_idx on candles (symbol, interval, open_time desc);
create index if not exists scores_symbol_time_idx on scores (symbol, calculated_at desc);
create index if not exists alerts_timestamp_idx on alerts (timestamp desc);
