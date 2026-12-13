create table if not exists public.studio_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null default 'AI Development Run',
  platform text not null default 'web',
  status text not null default 'planning'
    check (status in ('planning','generating','generated','building','testing','ready','failed')),
  architecture jsonb not null default '{}'::jsonb,
  commands jsonb not null default '[]'::jsonb,
  notes jsonb not null default '[]'::jsonb,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.studio_files (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.studio_runs(id) on delete cascade,
  path text not null,
  content text not null default '',
  language text not null default 'text',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(run_id, path)
);

create index if not exists studio_runs_project_created_idx
  on public.studio_runs(project_id, created_at desc);

create index if not exists studio_files_run_path_idx
  on public.studio_files(run_id, path);

alter table public.studio_runs enable row level security;
alter table public.studio_files enable row level security;

-- Access is performed by the server using the Supabase service key.
-- Do not add public client-side access policies to these tables.
