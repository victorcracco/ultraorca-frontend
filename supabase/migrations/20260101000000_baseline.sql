-- Estrutura do banco de produção do UltraOrça (projeto ixaggpnuhtlcnrxlbuiy),
-- reconstruída a partir do catálogo em 02/11/2026, antes da versão gratuita. Não contém dados.
--
-- A produção não foi criada por este arquivo. Ele serve para subir um banco local
-- idêntico (supabase start). Antes de usar "supabase db push" na produção, marque-o
-- como aplicado com "supabase migration repair 20260101000000 --status applied".

create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;

create sequence if not exists public.budgets_seq start with 1000 increment by 1;

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  whatsapp text,
  plan_type text default 'free',
  created_at timestamptz not null default timezone('utc', now()),
  company_name text,
  address text,
  phone text,
  default_validity integer default 15,
  primary_color text default '#2563eb',
  logo_url text,
  updated_at timestamptz,
  cnpj text,
  cep text,
  street text,
  number text,
  neighborhood text,
  city text,
  state text,
  current_period_usage integer default 0,
  last_reset_date timestamptz default now(),
  is_admin boolean not null default false,
  onboarding_completed boolean not null default false
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id),
  client_name text not null,
  client_address text,
  items jsonb default '[]'::jsonb,
  total numeric default 0,
  layout text default 'modern',
  primary_color text default '#2563eb',
  validity_days integer default 15,
  created_at timestamptz not null default timezone('utc', now()),
  display_id bigint default nextval('public.budgets_seq'),
  is_public boolean not null default false,
  updated_at timestamptz default now(),
  status text not null default 'pending'
    check (status = any (array['pending', 'accepted', 'rejected', 'in_negotiation']))
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id),
  customer_id text,
  subscription_id text,
  status text default 'free',
  plan_type text default 'free',
  created_at timestamptz default timezone('utc', now()),
  updated_at timestamptz default timezone('utc', now()),
  provider text
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  price numeric not null default 0,
  type text not null default 'service' check (type = any (array['service', 'product'])),
  created_at timestamptz default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null,
  message text not null,
  budget_id uuid references public.budgets (id) on delete cascade,
  read boolean default false,
  created_at timestamptz default now()
);

create index idx_budgets_items_gin on public.budgets using gin (items);
create index idx_budgets_public on public.budgets using btree (id) where (is_public = true);
create index idx_budgets_status on public.budgets using btree (status);
create index idx_budgets_user_created on public.budgets using btree (user_id, created_at desc);
create index idx_budgets_user_id on public.budgets using btree (user_id);
create index idx_products_user_id on public.products using btree (user_id);
create index idx_profiles_is_admin on public.profiles using btree (is_admin) where (is_admin = true);
create index idx_subscriptions_status on public.subscriptions using btree (status);
create index idx_subscriptions_user_id on public.subscriptions using btree (user_id);

alter table public.profiles enable row level security;
alter table public.budgets enable row level security;
alter table public.subscriptions enable row level security;
alter table public.products enable row level security;
alter table public.notifications enable row level security;

-- ---------------------------------------------------------------------------
-- Funções
-- ---------------------------------------------------------------------------

create or replace function public.accept_budget(budget_id uuid)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  update public.budgets
  set status = 'accepted', updated_at = now()
  where id = budget_id
    and is_public = true
    and status = 'pending';

  return found;
end;
$function$;

create or replace function public.reject_budget(budget_id uuid)
 returns boolean
 language plpgsql
 security definer
as $function$
begin
  update budgets
  set status = 'rejected'
  where id = budget_id and is_public = true and status != 'accepted';

  return found;
end;
$function$;

create or replace function public.count_budgets_this_month(user_uuid uuid)
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  return (
    select count(*)
    from public.budgets
    where user_id = user_uuid
      and created_at >= date_trunc('month', now())
  );
end;
$function$;

create or replace function public.get_next_display_id(user_uuid uuid)
 returns bigint
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  next_id bigint;
begin
  select coalesce(max(display_id), 0) + 1
  into next_id
  from public.budgets
  where user_id = user_uuid;
  return next_id;
end;
$function$;

create or replace function public.is_current_user_admin()
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select coalesce(
    (select is_admin from public.profiles where id = auth.uid()),
    false
  )
$function$;

create or replace function public.handle_new_user()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  insert into public.profiles (
    id,
    email,
    full_name,
    whatsapp,
    company_name,
    phone
  )
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'whatsapp',
    new.raw_user_meta_data->>'company_name',
    new.raw_user_meta_data->>'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

create or replace function public.notify_budget_status_change()
 returns trigger
 language plpgsql
 security definer
as $function$
begin
  if new.status in ('accepted', 'rejected') and old.status is distinct from new.status then
    insert into notifications (user_id, type, message, budget_id)
    values (
      new.user_id,
      case when new.status = 'accepted' then 'budget_accepted' else 'budget_rejected' end,
      case when new.status = 'accepted'
        then 'Orçamento #' || new.display_id || ' para ' || new.client_name || ' foi aceito!'
        else 'Orçamento #' || new.display_id || ' para ' || new.client_name || ' foi recusado.'
      end,
      new.id
    );
  end if;
  return new;
end;
$function$;

create trigger budget_status_notification
  after update of status on public.budgets
  for each row execute function public.notify_budget_status_change();

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Políticas (RLS)
-- ---------------------------------------------------------------------------

create policy "budgets_delete" on public.budgets for delete
  using ((select auth.uid()) = user_id);
create policy "budgets_insert" on public.budgets for insert
  with check ((select auth.uid()) = user_id);
create policy "budgets_public_anon_read" on public.budgets for select to anon
  using (is_public = true);
create policy "budgets_select" on public.budgets for select
  using (((select auth.uid()) = user_id) or (is_public = true) or public.is_current_user_admin());
create policy "budgets_update" on public.budgets for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "notifications_own" on public.notifications for all
  using (auth.uid() = user_id);

create policy "products_all" on public.products for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "profiles_insert" on public.profiles for insert
  with check ((select auth.uid()) = id);
create policy "profiles_public_read" on public.profiles for select to anon
  using (true);
create policy "profiles_select" on public.profiles for select
  using (((select auth.uid()) = id) or public.is_current_user_admin());
create policy "profiles_update" on public.profiles for update
  using ((select auth.uid()) = id)
  with check (
    ((select auth.uid()) = id)
    and ((is_admin = false) or public.is_current_user_admin())
    and ((plan_type is null) or (plan_type = 'free') or (plan_type = 'starter')
         or (plan_type = 'pro') or (plan_type = 'annual'))
  );

create policy "subscriptions_public_read" on public.subscriptions for select to anon
  using (true);
create policy "subscriptions_select" on public.subscriptions for select
  using (((select auth.uid()) = user_id) or public.is_current_user_admin());

-- ---------------------------------------------------------------------------
-- Realtime e Storage
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table public.notifications;

insert into storage.buckets (id, name, public)
values ('company-logos', 'company-logos', true), ('carousels', 'carousels', true)
on conflict (id) do nothing;

create policy "Logos são públicas" on storage.objects for select
  using (bucket_id = 'company-logos');
create policy "Usuários podem fazer upload de logos" on storage.objects for insert
  with check ((bucket_id = 'company-logos') and ((storage.foldername(name))[1] = (auth.uid())::text));
create policy "Usuários podem atualizar suas logos" on storage.objects for update
  using ((bucket_id = 'company-logos') and ((storage.foldername(name))[1] = (auth.uid())::text));
create policy "Usuários podem deletar suas logos" on storage.objects for delete
  using ((bucket_id = 'company-logos') and ((storage.foldername(name))[1] = (auth.uid())::text));
