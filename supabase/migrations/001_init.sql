create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  skills text[],
  experience_summary text,
  target_roles text[]
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  title text,
  company text,
  raw_text text,
  score int,
  matched_keywords text[],
  missing_keywords text[],
  red_flags text[],
  summary text,
  status text check (status in ('saved', 'applied', 'interview', 'rejected', 'offer')) default 'saved',
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.jobs enable row level security;

create policy "Users can select their own profile"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (id = auth.uid());

create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "Users can delete their own profile"
  on public.profiles
  for delete
  to authenticated
  using (id = auth.uid());

create policy "Users can select their own jobs"
  on public.jobs
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can insert their own jobs"
  on public.jobs
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can update their own jobs"
  on public.jobs
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can delete their own jobs"
  on public.jobs
  for delete
  to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.jobs to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
