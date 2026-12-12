-- Run in Supabase Dashboard > SQL Editor, THEN run seed.sql
create table if not exists profiles (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}', updated_at timestamptz default now());
create table if not exists scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  name text not null, level int not null, score int not null,
  mode text not null default 'campaign', created_at timestamptz default now());
create table if not exists catalog_brawlers (
  id text primary key, name text not null, role text, cls text not null, weapon text, hp int, speed real, rate real,
  dmg real, cost int default 0, descr text, sup text, supd text, active boolean default true, extra jsonb default '{}');
create table if not exists catalog_skins (
  id text primary key, name text not null, color text not null, hat text default 'none', glow int default 0,
  cape int default 0, cost int default 0, rarity text default 'common', active boolean default true);

alter table profiles enable row level security;
alter table scores enable row level security;
alter table catalog_brawlers enable row level security;
alter table catalog_skins enable row level security;
-- profiles: strictly private to the owner
create policy "profile read own" on profiles for select using (auth.uid() = user_id);
create policy "profile insert own" on profiles for insert with check (auth.uid() = user_id);
create policy "profile update own" on profiles for update using (auth.uid() = user_id);
-- scores: public leaderboard, insert as yourself
create policy "scores public read" on scores for select using (true);
create policy "scores own insert" on scores for insert with check (auth.uid() = user_id);
-- catalog: world-readable, writable only via dashboard/service role (no write policy)
create policy "catalog b read" on catalog_brawlers for select using (true);
create policy "catalog s read" on catalog_skins for select using (true);

insert into storage.buckets (id, name, public) values ('assets','assets',true) on conflict do nothing;
create policy "assets public read" on storage.objects for select using (bucket_id='assets');
create policy "assets own upload" on storage.objects for insert to authenticated
  with check (bucket_id='assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "assets own update" on storage.objects for update to authenticated
  using (bucket_id='assets' and (storage.foldername(name))[1] = auth.uid()::text);
