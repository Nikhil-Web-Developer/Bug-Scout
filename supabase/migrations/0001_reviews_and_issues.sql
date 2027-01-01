create extension if not exists pgcrypto;

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text,
  source_type text not null check (source_type in ('paste', 'upload')),
  language text not null,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'completed', 'failed')),
  source_code text not null,
  stage1_result jsonb,
  stage2_result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.issues (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete cascade,
  user_id text not null,
  stage smallint not null check (stage in (1, 2)),
  severity text not null check (severity in ('critical', 'warning', 'info')),
  category text not null,
  title text not null,
  description text not null,
  file_path text,
  line_start integer check (line_start is null or line_start > 0),
  line_end integer check (line_end is null or line_end > 0),
  suggestion text,
  created_at timestamptz not null default now(),
  check (line_start is null or line_end is null or line_end >= line_start)
);

create index reviews_user_created_idx on public.reviews (user_id, created_at desc);
create index reviews_user_status_idx on public.reviews (user_id, status);
create index issues_review_severity_idx on public.issues (review_id, severity);
create index issues_user_created_idx on public.issues (user_id, created_at desc);

alter table public.reviews enable row level security;
alter table public.issues enable row level security;

-- Clerk authentication is verified by the Next.js server. Keep these tables
-- inaccessible to anonymous Supabase clients; server access uses the service role.
revoke all on public.reviews, public.issues from anon, authenticated;
grant all on public.reviews, public.issues to service_role;
