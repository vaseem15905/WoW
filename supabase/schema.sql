-- Words of Wisdom: run once in Supabase > SQL Editor. Safe to run again.

create table if not exists public.entries (
  id         uuid primary key default gen_random_uuid(),
  body       text not null check (char_length(body) between 1 and 5000),
  entry_at   timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists entries_entry_at_idx on public.entries (entry_at);

create table if not exists public.media (
  id         uuid primary key default gen_random_uuid(),
  entry_id   uuid not null references public.entries (id) on delete cascade,
  kind       text not null check (kind in ('image', 'video')),
  path       text not null unique,
  thumb_path text,
  width      int,
  height     int,
  bytes      int,
  duration_s numeric,
  created_at timestamptz not null default now()
);
create index if not exists media_entry_id_idx on public.media (entry_id);

create table if not exists public.login_attempts (
  id         uuid primary key default gen_random_uuid(),
  ip         text not null,
  created_at timestamptz not null default now()
);
create index if not exists login_attempts_created_idx on public.login_attempts (created_at);

-- Row level security with no policies: only the server's secret key gets in.
alter table public.entries enable row level security;
alter table public.media enable row level security;
alter table public.login_attempts enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on public.entries, public.media, public.login_attempts to service_role;

-- Private bucket, 5 MB per file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 5242880,
        array['image/webp', 'image/jpeg', 'video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
