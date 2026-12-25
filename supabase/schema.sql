-- 합주곡 정해봐요 (Band Jam Planner) Supabase SQL Schema
-- Supabase 대시보드 -> SQL Editor 에서 전체 복사 후 Run 을 눌러 실행하세요.

-- 1. 멤버 테이블 (이름 + 비밀번호 해시)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- 2. 합주곡 테이블
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text not null default '',
  youtube_url text not null default '',
  memo text not null default '',
  status text not null default 'recruiting' check (status in ('recruiting', 'confirmed')),
  created_by uuid references public.members(id) on delete set null,
  created_by_name text not null,
  created_at timestamptz not null default now()
);

-- 3. 곡별 세션 슬롯 테이블
create table if not exists public.song_sessions (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  name text not null,
  allow_duplicate boolean not null default false,
  sort_order integer not null default 0,
  applicant_id uuid references public.members(id) on delete set null,
  applicant_name text
);

create index if not exists idx_song_sessions_song_id on public.song_sessions(song_id);

-- 4. 세션 줄서기(대기) 테이블
create table if not exists public.session_waitlist (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.song_sessions(id) on delete cascade,
  member_id uuid references public.members(id) on delete cascade,
  member_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_session_waitlist_session_id on public.session_waitlist(session_id);

-- 친구들끼리 간편하게 사용하는 용도이므로 권한 허용
grant usage on schema public to anon, authenticated;
grant all on table public.members, public.songs, public.song_sessions, public.session_waitlist to anon, authenticated;

alter table public.members disable row level security;
alter table public.songs disable row level security;
alter table public.song_sessions disable row level security;
alter table public.session_waitlist disable row level security;
