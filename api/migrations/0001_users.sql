create type user_role as enum ('customer', 'pro', 'admin');

create table users (
  id uuid primary key default gen_random_uuid(),
  firebase_uid text not null unique,
  phone text not null,
  -- vazio = onboarding pendente; o app pede o nome logo após o primeiro login
  name text not null default '',
  role user_role not null default 'customer',
  created_at timestamptz not null default now()
);
