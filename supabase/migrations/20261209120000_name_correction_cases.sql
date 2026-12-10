-- Name Correction calculator cases: one row per customer, status moves automatically
-- (names checked / report created / PDF generated) and can also be changed by hand in the admin panel.

create table if not exists public.name_correction_cases (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  order_id        text,
  customer_name   text,
  phone           text,
  dob             date,
  package_label   text,
  status          text not null default 'new'
                  check (status in ('new', 'names_checked', 'report_created', 'report_shared')),
  status_history  jsonb not null default '[]'::jsonb,   -- [{ "status": "...", "at": "...", "by": "auto" | "manual" }]
  data            jsonb not null default '{}'::jsonb    -- everything needed to re-open the case in the calculator
);

create unique index if not exists name_correction_cases_order_id_uq on public.name_correction_cases (order_id) where order_id is not null;
create index if not exists name_correction_cases_status_idx  on public.name_correction_cases (status);
create index if not exists name_correction_cases_phone_idx   on public.name_correction_cases (phone);
create index if not exists name_correction_cases_updated_idx on public.name_correction_cases (updated_at desc);

create or replace function public.name_correction_cases_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists name_correction_cases_touch_trg on public.name_correction_cases;
create trigger name_correction_cases_touch_trg before update on public.name_correction_cases
  for each row execute function public.name_correction_cases_touch();

alter table public.name_correction_cases enable row level security;

drop policy if exists "Admins manage name correction cases" on public.name_correction_cases;
create policy "Admins manage name correction cases" on public.name_correction_cases
  for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));
