create extension if not exists pgcrypto;

create table app_user (
  id uuid primary key default gen_random_uuid(),
  email varchar(254) not null unique,
  password_hash varchar(255) not null,
  display_name varchar(80) not null,
  created_at timestamptz not null default now()
);

create table shop_connection (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_user(id),
  name varchar(120) not null,
  market varchar(2) not null default 'MX',
  seller_type varchar(20) not null default 'LOCAL',
  status varchar(30) not null default 'PENDING_AUTH',
  tiktok_shop_id varchar(128),
  shop_cipher_encrypted text,
  access_token_encrypted text,
  refresh_token_encrypted text,
  token_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_shop_connection_user on shop_connection(user_id);

create table product_snapshot (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shop_connection(id),
  tiktok_product_id varchar(128) not null,
  title varchar(1000),
  status varchar(40),
  category varchar(255),
  currency varchar(10),
  price numeric(18,4),
  inventory integer,
  source_updated_at timestamptz,
  raw_payload jsonb,
  synced_at timestamptz not null default now(),
  unique(shop_id, tiktok_product_id)
);

create index idx_product_snapshot_shop_updated on product_snapshot(shop_id, source_updated_at desc);
