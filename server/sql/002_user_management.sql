create table if not exists app_private.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  created_at timestamptz not null default now()
);

create unique index if not exists teams_name_case_insensitive_unique
  on app_private.teams (lower(name));

alter table app_private.app_users
  add column if not exists status text not null default 'active';

alter table app_private.app_users
  add column if not exists role text not null default 'member';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'app_users_status_check'
      and conrelid = 'app_private.app_users'::regclass
  ) then
    alter table app_private.app_users
      add constraint app_users_status_check check (status in ('active', 'inactive'));
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'app_users_role_check'
      and conrelid = 'app_private.app_users'::regclass
  ) then
    alter table app_private.app_users
      add constraint app_users_role_check check (role in ('member', 'admin'));
  end if;
end
$$;

alter table app_private.app_users
  add column if not exists team_id uuid references app_private.teams(id) on delete set null;

create table if not exists app_private.user_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_private.app_users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  created_at timestamptz not null default now()
);

create index if not exists user_tasks_user_created_idx
  on app_private.user_tasks (user_id, created_at desc);

alter table app_private.teams enable row level security;
alter table app_private.user_tasks enable row level security;
revoke all on table app_private.teams, app_private.user_tasks from public, anon, authenticated;
