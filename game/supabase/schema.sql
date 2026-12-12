-- Run in Supabase Dashboard > SQL Editor
create table if not exists characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null unique,
  name text not null, cls text not null default 'ranger',
  color text not null default '#4aa8ff', hat text not null default 'none',
  avatar_url text, updated_at timestamptz default now());
create table if not exists scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  name text not null, level int not null, score int not null,
  created_at timestamptz default now());
alter table characters enable row level security;
alter table scores enable row level security;
create policy "own character read" on characters for select using (auth.uid() = user_id);
create policy "own character write" on characters for insert with check (auth.uid() = user_id);
create policy "own character update" on characters for update using (auth.uid() = user_id);
create policy "scores public read" on scores for select using (true);
create policy "scores own insert" on scores for insert with check (auth.uid() = user_id);
insert into storage.buckets (id, name, public) values ('assets','assets',true) on conflict do nothing;
create policy "assets public read" on storage.objects for select using (bucket_id='assets');
create policy "assets own upload" on storage.objects for insert to authenticated
  with check (bucket_id='assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "assets own update" on storage.objects for update to authenticated
  using (bucket_id='assets' and (storage.foldername(name))[1] = auth.uid()::text);
