-- Vastu painting orders coming from the Shopify store.
create table if not exists public.painting_orders (
  shopify_order_id text primary key,
  order_name       text,
  ordered_at       timestamptz not null default now(),
  customer_name    text,
  phone            text,
  email            text,
  address          text,
  payment_mode     text,
  amount           numeric,
  items            jsonb not null default '[]'::jsonb,  -- painting name, image, size, type, qty
  status           text not null default 'new'
                   check (status in ('new', 'dispatched', 'out_for_delivery', 'delivered', 'cancelled')),
  courier          text,
  tracking_number  text,
  tracking_url     text,
  dispatched_at    timestamptz,
  expected_at      date,
  delivered_at     timestamptz,
  cancelled_at     timestamptz,
  updated_at       timestamptz not null default now()
);

-- No policies on purpose: only the server (service role) reads or writes, after checking module access.
alter table public.painting_orders enable row level security;
