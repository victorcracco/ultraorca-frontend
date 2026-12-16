-- Clientes, pagamento recebido e recibo.

-- 1. Clientes
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  phone text,
  email text,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists clients_user_name_idx on public.clients (user_id, lower(name));

alter table public.clients enable row level security;
drop policy if exists "clients_own" on public.clients;
create policy "clients_own" on public.clients for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 2. Orçamento: cliente vinculado e pagamento recebido
alter table public.budgets
  add column if not exists client_id uuid references public.clients (id) on delete set null,
  add column if not exists paid_at timestamptz,
  add column if not exists paid_amount numeric,
  add column if not exists payment_method text;
create index if not exists budgets_client_idx on public.budgets (client_id);
create index if not exists budgets_user_paid_idx on public.budgets (user_id, paid_at);

-- 3. Cria clientes a partir dos nomes já usados nos orçamentos
insert into public.clients (user_id, name, address)
select distinct on (b.user_id, lower(trim(b.client_name)))
  b.user_id, trim(b.client_name), b.client_address
from public.budgets b
where coalesce(trim(b.client_name), '') <> ''
  and not exists (
    select 1 from public.clients c
    where c.user_id = b.user_id and lower(c.name) = lower(trim(b.client_name))
  )
order by b.user_id, lower(trim(b.client_name)), b.created_at desc;

update public.budgets b
set client_id = c.id
from public.clients c
where b.client_id is null
  and c.user_id = b.user_id
  and lower(c.name) = lower(trim(b.client_name));
