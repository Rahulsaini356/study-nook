-- Study Nook ♡ — Supabase PostgreSQL Schema & Row-Level Security
-- Run this script in your Supabase Project SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Study Settings (1 row per user)
create table if not exists public.study_settings (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  student_name text not null default 'CA Intermediate Aspirant',
  exam_name text not null default 'CA Intermediate — September 2027',
  exam_date date not null default '2027-09-01',
  calendar_start_date date not null default '2026-11-16',
  daily_study_goal_hours numeric(4,1) not null default 8,
  notifications jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique(user_id)
);

-- 2. Subjects
create table if not exists public.subjects (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null,
  name text not null,
  short_name text not null,
  color_key text not null check (color_key in ('lavender', 'blush', 'sage')),
  schedule_start_date date not null default '2026-11-16',
  faculty text not null default '',
  notes text not null default '',
  sort_order integer not null default 1,
  unique(user_id, slug)
);

-- 3. Chapters
create table if not exists public.chapters (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id text not null references public.subjects(id) on delete cascade,
  chapter_number text not null default '',
  name text not null,
  target_lectures integer,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  notes text not null default '',
  sort_order integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Lectures
create table if not exists public.lectures (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id text not null references public.subjects(id) on delete cascade,
  chapter_id text references public.chapters(id) on delete set null,
  chapter_name text not null default '',
  lecture_number text not null default '',
  part text not null default '',
  title text not null default '',
  topic text not null default '',
  duration_minutes integer,
  duration_label text not null default '',
  sequence_order integer not null default 1,
  lecture_schedule_day integer,
  scheduled_date date,
  original_scheduled_date date,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'skipped')),
  completed_date date,
  revision_count integer not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Weekly Tasks
create table if not exists public.weekly_tasks (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id text references public.subjects(id) on delete set null,
  week_start_date date not null,
  title text not null,
  description text not null default '',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  is_completed boolean not null default false,
  completed_date date,
  carried_from_week date,
  carry_forward_count integer not null default 0,
  sort_order integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Schedule Updates (Sunday tests, extra classes, mocks — independent of both date numbering systems)
create table if not exists public.schedule_updates (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id text references public.subjects(id) on delete set null,
  title text not null,
  update_type text not null default 'sunday_test' check (update_type in ('sunday_test', 'extra_class', 'mock_exam', 'revision_session', 'announcement')),
  event_date date not null,
  start_time text not null default '',
  duration_label text not null default '',
  syllabus text not null default '',
  status text not null default 'upcoming' check (status in ('upcoming', 'completed', 'missed', 'cancelled')),
  score text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Daily Study Logs
create table if not exists public.daily_logs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  mood text not null default '',
  study_hours numeric(4,1),
  plan_summary text not null default '',
  reflection text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, log_date)
);

-- 8. Personal Study Notes
create table if not exists public.notes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id text references public.subjects(id) on delete set null,
  chapter_id text references public.chapters(id) on delete set null,
  lecture_id text references public.lectures(id) on delete set null,
  title text not null,
  content text not null default '',
  tags text[] not null default '{}',
  is_pinned boolean not null default false,
  note_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Doubts & Questions (with 4 explicit statuses)
create table if not exists public.doubts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id text references public.subjects(id) on delete set null,
  chapter_id text references public.chapters(id) on delete set null,
  lecture_id text references public.lectures(id) on delete set null,
  title text not null,
  description text not null default '',
  topic text not null default '',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'open' check (status in ('open', 'in_review', 'clarified', 'resolved')),
  resolution text not null default '',
  raised_date date not null default current_date,
  resolved_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Single Authorised Owner Lock Table (blocks any other account at the PostgreSQL RLS layer)
create table if not exists public.authorized_owner (
  id integer primary key default 1 check (id = 1),
  owner_email text not null unique,
  owner_user_id uuid unique,
  created_at timestamptz not null default now()
);

alter table public.authorized_owner enable row level security;

-- Read-only RLS policy: only a signed-in user matching owner_email can see the row;
-- nobody can insert/update/delete via the API, and non-owners see zero rows.
drop policy if exists "Owner can verify own email" on public.authorized_owner;
create policy "Owner can verify own email"
  on public.authorized_owner
  for select
  to authenticated
  using (
    lower(owner_email) = lower(coalesce(auth.jwt()->>'email', ''))
    and (owner_user_id is null or owner_user_id = auth.uid())
  );

-- Helper function (SECURITY INVOKER) used in all RLS policies below.
-- Once you insert your owner email into public.authorized_owner, NO other user can read/write any row.
create or replace function public.is_authorized_owner()
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1
    from public.authorized_owner ao
    where lower(ao.owner_email) = lower(coalesce(auth.jwt()->>'email', ''))
      and (ao.owner_user_id is null or ao.owner_user_id = auth.uid())
  );
$$;

revoke all on function public.is_authorized_owner() from public, anon;
grant execute on function public.is_authorized_owner() to authenticated;

-- Enable Row-Level Security on all tables
alter table public.study_settings enable row level security;
alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.lectures enable row level security;
alter table public.weekly_tasks enable row level security;
alter table public.schedule_updates enable row level security;
alter table public.daily_logs enable row level security;
alter table public.notes enable row level security;
alter table public.doubts enable row level security;

-- RLS Policies: Strictly single authorised owner only
drop policy if exists "Own study_settings" on public.study_settings;
create policy "Own study_settings" on public.study_settings
  for all using (auth.uid() = user_id and public.is_authorized_owner())
  with check (auth.uid() = user_id and public.is_authorized_owner());

drop policy if exists "Own subjects" on public.subjects;
create policy "Own subjects" on public.subjects
  for all using (auth.uid() = user_id and public.is_authorized_owner())
  with check (auth.uid() = user_id and public.is_authorized_owner());

drop policy if exists "Own chapters" on public.chapters;
create policy "Own chapters" on public.chapters
  for all using (auth.uid() = user_id and public.is_authorized_owner())
  with check (auth.uid() = user_id and public.is_authorized_owner());

drop policy if exists "Own lectures" on public.lectures;
create policy "Own lectures" on public.lectures
  for all using (auth.uid() = user_id and public.is_authorized_owner())
  with check (auth.uid() = user_id and public.is_authorized_owner());

drop policy if exists "Own weekly_tasks" on public.weekly_tasks;
create policy "Own weekly_tasks" on public.weekly_tasks
  for all using (auth.uid() = user_id and public.is_authorized_owner())
  with check (auth.uid() = user_id and public.is_authorized_owner());

drop policy if exists "Own schedule_updates" on public.schedule_updates;
create policy "Own schedule_updates" on public.schedule_updates
  for all using (auth.uid() = user_id and public.is_authorized_owner())
  with check (auth.uid() = user_id and public.is_authorized_owner());

drop policy if exists "Own daily_logs" on public.daily_logs;
create policy "Own daily_logs" on public.daily_logs
  for all using (auth.uid() = user_id and public.is_authorized_owner())
  with check (auth.uid() = user_id and public.is_authorized_owner());

drop policy if exists "Own notes" on public.notes;
create policy "Own notes" on public.notes
  for all using (auth.uid() = user_id and public.is_authorized_owner())
  with check (auth.uid() = user_id and public.is_authorized_owner());

drop policy if exists "Own doubts" on public.doubts;
create policy "Own doubts" on public.doubts
  for all using (auth.uid() = user_id and public.is_authorized_owner())
  with check (auth.uid() = user_id and public.is_authorized_owner());

-- REQUIRED STEP AFTER RUNNING THIS SCRIPT:
-- Replace with your single authorised owner email and run once:
-- insert into public.authorized_owner (owner_email) values ('your-owner-email@example.com') on conflict (id) do update set owner_email = excluded.owner_email;

-- Helpful indexes
create index if not exists idx_lectures_user_subject on public.lectures(user_id, subject_id, sequence_order);
create index if not exists idx_lectures_user_date on public.lectures(user_id, scheduled_date);
create index if not exists idx_weekly_tasks_user_week on public.weekly_tasks(user_id, week_start_date);
create index if not exists idx_schedule_updates_user_date on public.schedule_updates(user_id, event_date);
create index if not exists idx_doubts_user_status on public.doubts(user_id, status);
