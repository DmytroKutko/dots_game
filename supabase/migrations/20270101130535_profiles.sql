-- The only thing an account holds: the player's name. A row appears when the player first chooses one.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  -- Names that differ only in capital letters or in the way a letter is encoded are the same name.
  name_key text not null generated always as (lower(normalize(name, nfkc) collate "und-x-icu")) stored,
  created_at timestamptz not null default now(),
  constraint profiles_name_taken unique (name_key)
);

alter table public.profiles enable row level security;

-- New tables are open to everybody by default, so take everything away first.
revoke all on public.profiles from anon, authenticated, service_role;
grant select (id, name, created_at) on public.profiles to authenticated;
grant select, insert, update on public.profiles to service_role;

create policy "a player reads their own profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- There is no policy for writing: names are set only by the `profile` function, which tidies them.
