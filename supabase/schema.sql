-- =====================================================================
-- Family Tree — Supabase schema
-- Run this entire file once in: Supabase Dashboard -> SQL Editor -> New query
-- =====================================================================

-- ---------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table if not exists people (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  nickname text,
  gender text not null default 'other' check (gender in ('male', 'female', 'other')),
  birth_date date,
  death_date date,
  photo_url text,
  biography text,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists relationships (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references people(id) on delete cascade,
  related_person_id uuid not null references people(id) on delete cascade,
  relationship_type text not null check (relationship_type in ('parent', 'spouse')),
  created_at timestamptz not null default now(),
  constraint no_self_relationship check (person_id <> related_person_id)
);

create index if not exists idx_relationships_person on relationships(person_id);
create index if not exists idx_relationships_related on relationships(related_person_id);

create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references people(id) on delete cascade,
  comment_text text not null,
  author text,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_comments_person on comments(person_id);

create table if not exists settings (
  id int primary key default 1,
  site_title text not null default 'Family Tree',
  tree_name text not null default 'Our Family',
  constraint singleton check (id = 1)
);

insert into settings (id, site_title, tree_name)
values (1, 'Family Tree', 'Our Family')
on conflict (id) do nothing;

-- Administrators: rows here mark which auth.users are allowed to edit the tree.
-- Add yourself AFTER creating your user in Supabase Auth (see README.md step 3).
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_people_updated_at on people;
create trigger trg_people_updated_at before update on people
  for each row execute function set_updated_at();

drop trigger if exists trg_comments_updated_at on comments;
create trigger trg_comments_updated_at before update on comments
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- Row Level Security
-- This is the REAL security boundary. The frontend only hides buttons for
-- convenience — every insert/update/delete is re-checked here by Postgres
-- using the caller's authenticated identity, regardless of what the
-- client-side JavaScript does or doesn't show.
-- ---------------------------------------------------------------------

alter table people enable row level security;
alter table relationships enable row level security;
alter table comments enable row level security;
alter table settings enable row level security;
alter table admins enable row level security;

-- Helper: is the current request from a logged-in admin?
create or replace function is_admin()
returns boolean as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$ language sql stable security definer set search_path = public;

-- People: anyone can read; only admins can write.
create policy "people_select_all" on people for select using (true);
create policy "people_insert_admin" on people for insert with check (is_admin());
create policy "people_update_admin" on people for update using (is_admin()) with check (is_admin());
create policy "people_delete_admin" on people for delete using (is_admin());

-- Relationships: anyone can read; only admins can write.
create policy "relationships_select_all" on relationships for select using (true);
create policy "relationships_insert_admin" on relationships for insert with check (is_admin());
create policy "relationships_update_admin" on relationships for update using (is_admin()) with check (is_admin());
create policy "relationships_delete_admin" on relationships for delete using (is_admin());

-- Comments: everyone can read PUBLIC comments; admins can read/write everything,
-- including private comments.
create policy "comments_select_public" on comments for select using (is_public = true or is_admin());
create policy "comments_insert_admin" on comments for insert with check (is_admin());
create policy "comments_update_admin" on comments for update using (is_admin()) with check (is_admin());
create policy "comments_delete_admin" on comments for delete using (is_admin());

-- Settings: anyone can read; only admins can write.
create policy "settings_select_all" on settings for select using (true);
create policy "settings_upsert_admin" on settings for insert with check (is_admin());
create policy "settings_update_admin" on settings for update using (is_admin()) with check (is_admin());

-- Admins table: a user may check their OWN row (used by the frontend to know
-- whether the logged-in user is an admin). Nobody can self-promote via the API;
-- rows must be added manually by you via the SQL editor (see README.md).
create policy "admins_select_self" on admins for select using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- Storage: a public "photos" bucket. Anyone can view photos; only admins
-- can upload/replace/delete them.
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

create policy "photos_public_read" on storage.objects
  for select using (bucket_id = 'photos');

create policy "photos_admin_insert" on storage.objects
  for insert with check (bucket_id = 'photos' and is_admin());

create policy "photos_admin_update" on storage.objects
  for update using (bucket_id = 'photos' and is_admin()) with check (bucket_id = 'photos' and is_admin());

create policy "photos_admin_delete" on storage.objects
  for delete using (bucket_id = 'photos' and is_admin());

-- =====================================================================
-- Example seed data — safe to delete from the Admin Dashboard
-- ("Settings" tab -> "Delete Example Data") once you add your real family.
-- =====================================================================

do $$
declare
  grandfather_id uuid := gen_random_uuid();
  grandmother_id uuid := gen_random_uuid();
  father_id uuid := gen_random_uuid();
  mother_id uuid := gen_random_uuid();
  son_id uuid := gen_random_uuid();
  daughter_id uuid := gen_random_uuid();
begin
  -- Only insert the example family once (skip if any example data already exists).
  if not exists (select 1 from people where is_example = true) then
    insert into people (id, full_name, gender, birth_date, biography, is_example) values
      (grandfather_id, 'Grandfather (example)', 'male', '1945-03-10', 'Example placeholder — replace with your real family.', true),
      (grandmother_id, 'Grandmother (example)', 'female', '1948-07-22', 'Example placeholder — replace with your real family.', true),
      (father_id, 'Father (example)', 'male', '1972-01-15', 'Example placeholder — replace with your real family.', true),
      (mother_id, 'Mother (example)', 'female', '1974-05-30', 'Example placeholder — replace with your real family.', true),
      (son_id, 'Son (example)', 'male', '2001-09-02', 'Example placeholder — replace with your real family.', true),
      (daughter_id, 'Daughter (example)', 'female', '2004-11-18', 'Example placeholder — replace with your real family.', true);

    insert into relationships (person_id, related_person_id, relationship_type) values
      (grandfather_id, grandmother_id, 'spouse'),
      (grandfather_id, father_id, 'parent'),
      (grandmother_id, father_id, 'parent'),
      (father_id, mother_id, 'spouse'),
      (father_id, son_id, 'parent'),
      (mother_id, son_id, 'parent'),
      (father_id, daughter_id, 'parent'),
      (mother_id, daughter_id, 'parent');

    insert into comments (person_id, comment_text, author, is_public) values
      (grandfather_id, 'This is example data. Delete it from Admin Dashboard -> Settings once you add your real family.', 'System', true);
  end if;
end $$;
