-- Run this in your Supabase SQL Editor to enable saved analyses and analytics events.
-- The app also works without Supabase configured (falls back to in-memory/local demo storage).

create table if not exists public.analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  user_email text,
  site_id text not null,
  site_name text not null,
  report_filename text not null,
  compliance_score integer not null check (compliance_score >= 0 and compliance_score <= 100),
  verified_count integer not null default 0,
  inconsistent_count integer not null default 0,
  cannot_verify_count integer not null default 0,
  claims jsonb not null default '[]'::jsonb,
  summary text not null default '',
  mode text not null default 'gemini',
  created_at timestamptz not null default now()
);

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  user_email text,
  event_name text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.analyses enable row level security;
alter table public.analytics_events enable row level security;

create policy "Users can view own analyses or demo"
  on public.analyses for select
  using (auth.uid() = user_id or user_email = 'demo@mineverse.ai');

create policy "Users can insert own analyses"
  on public.analyses for insert
  with check (auth.uid() = user_id or user_email = 'demo@mineverse.ai');

create policy "Anyone can insert analytics events"
  on public.analytics_events for insert
  with check (true);
