create table if not exists public.c_section_cases (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  order_id      text,
  customer_name text,
  phone         text,
  status        text not null default 'new'
                check (status in ('new', 'dates_calculated', 'report_created', 'report_shared')),
  data          jsonb not null default '{}'::jsonb,
  hidden        boolean not null default false  -- "deleted" cases stay, so their order is not added again
);

create unique index if not exists c_section_cases_order_id_uq on public.c_section_cases (order_id) where order_id is not null;

create or replace function public.c_section_cases_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists c_section_cases_touch_trg on public.c_section_cases;
create trigger c_section_cases_touch_trg before update on public.c_section_cases
  for each row execute function public.c_section_cases_touch();

alter table public.c_section_cases enable row level security;

drop policy if exists "Admins manage c section cases" on public.c_section_cases;
create policy "Admins manage c section cases" on public.c_section_cases
  for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));
