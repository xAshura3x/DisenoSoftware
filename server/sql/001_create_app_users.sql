create schema if not exists app_private;

revoke all on schema app_private from public, anon, authenticated;

create table if not exists app_private.app_users (
  id uuid primary key default gen_random_uuid(),
  username text not null check (char_length(username) between 3 and 32),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists app_users_username_case_insensitive_unique
  on app_private.app_users (lower(username));

alter table app_private.app_users enable row level security;
revoke all on table app_private.app_users from public, anon, authenticated;
