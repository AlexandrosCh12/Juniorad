create table public.companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  name text,
  name_normalized text,
  hires_juniors text check (hires_juniors in ('yes', 'sometimes', 'rarely', 'unknown')) default 'unknown',
  portfolio_over_experience boolean default false,
  flexible_start_salary text check (flexible_start_salary in ('yes', 'maybe', 'no', 'unknown')) default 'unknown',
  offers_internships boolean default false,
  source text,
  notes text,
  created_at timestamptz default now(),
  unique (user_id, name_normalized)
);

alter table public.companies enable row level security;

create policy "Users can select their own companies"
  on public.companies
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can insert their own companies"
  on public.companies
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can update their own companies"
  on public.companies
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can delete their own companies"
  on public.companies
  for delete
  to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.companies to authenticated;
