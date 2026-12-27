-- Vendor (dropshipper) invoice and payment details for each painting order.
alter table public.painting_orders
  add column if not exists invoice_path     text,
  add column if not exists invoice_number   text,
  add column if not exists invoice_date     date,
  add column if not exists invoice_amount   numeric,
  add column if not exists invoice_due_date date,
  add column if not exists paid_on          date,
  add column if not exists payment_ref      text;

-- Private bucket: files are only reachable through short-lived links made by the server.
insert into storage.buckets (id, name, public)
values ('painting-invoices', 'painting-invoices', false)
on conflict (id) do nothing;
