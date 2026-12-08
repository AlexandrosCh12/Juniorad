alter table public.jobs
  add column recommendation text check (recommendation in ('apply', 'maybe', 'skip')),
  add column signals jsonb;
