-- Freemium: grátis com até 5 orçamentos por mês; Pro (R$ 19,90/mês) sem limite e sem selo.

-- 1. Período pago da assinatura (o webhook do Asaas preenche).
alter table public.subscriptions add column if not exists current_period_end timestamptz;

-- 2. Quem é Pro: assinatura ativa ou cancelando, dentro do período pago.
create or replace function public.is_pro_user(p_user_id uuid)
 returns boolean
 language sql
 stable
 security definer
 set search_path to 'public'
as $function$
  select exists (
    select 1
    from public.subscriptions s
    where s.user_id = p_user_id
      and s.status in ('active', 'canceling')
      and (s.current_period_end is null or s.current_period_end > now())
  );
$function$;

-- 3. Uso do mês. Apagar um orçamento não devolve a cota.
create table if not exists public.budget_monthly_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  month date not null,
  used integer not null default 0,
  primary key (user_id, month)
);
alter table public.budget_monthly_usage enable row level security;
drop policy if exists "usage_select_own" on public.budget_monthly_usage;
create policy "usage_select_own" on public.budget_monthly_usage for select to authenticated
  using ((select auth.uid()) = user_id);
-- Sem políticas de escrita: só o gatilho abaixo grava.

-- Conta o que já foi criado neste mês (horário de Brasília).
insert into public.budget_monthly_usage (user_id, month, used)
select b.user_id,
       (date_trunc('month', b.created_at at time zone 'America/Sao_Paulo'))::date,
       count(*)
from public.budgets b
where b.created_at >= (date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')
group by 1, 2
on conflict (user_id, month) do update
  set used = greatest(public.budget_monthly_usage.used, excluded.used);

-- 4. Gatilho: barra o 6º orçamento do mês no plano grátis.
create or replace function public.enforce_free_budget_limit()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_month date := (date_trunc('month', now() at time zone 'America/Sao_Paulo'))::date;
  v_used integer;
  v_unlimited boolean;
begin
  v_unlimited := public.is_pro_user(new.user_id)
    or coalesce((select p.is_admin from public.profiles p where p.id = new.user_id), false);

  insert into public.budget_monthly_usage (user_id, month, used)
  values (new.user_id, v_month, 0)
  on conflict (user_id, month) do nothing;

  select u.used into v_used
  from public.budget_monthly_usage u
  where u.user_id = new.user_id and u.month = v_month
  for update;

  if not v_unlimited and v_used >= 5 then
    raise exception 'LIMITE_PLANO_GRATIS'
      using hint = 'O plano grátis permite 5 orçamentos por mês.';
  end if;

  update public.budget_monthly_usage
  set used = used + 1
  where user_id = new.user_id and month = v_month;

  return new;
end;
$function$;

drop trigger if exists budgets_free_limit on public.budgets;
create trigger budgets_free_limit
  before insert on public.budgets
  for each row execute function public.enforce_free_budget_limit();

-- 5. O app pergunta o próprio plano e o uso do mês.
create or replace function public.get_my_plan()
 returns json
 language sql
 stable
 security definer
 set search_path to 'public'
as $function$
  select json_build_object(
    'is_pro', public.is_pro_user(auth.uid()),
    'used_this_month', coalesce((
      select u.used from public.budget_monthly_usage u
      where u.user_id = auth.uid()
        and u.month = (date_trunc('month', now() at time zone 'America/Sao_Paulo'))::date
    ), 0),
    'free_limit', 5,
    'status', (select s.status from public.subscriptions s where s.user_id = auth.uid()),
    'current_period_end', (select s.current_period_end from public.subscriptions s where s.user_id = auth.uid())
  );
$function$;

-- 6. Link público: diz se a empresa é Pro (o grátis mostra o selo "Feito com UltraOrça").
create or replace function public.get_public_budget(p_budget_id uuid)
 returns json
 language sql
 stable
 security definer
 set search_path to 'public'
as $function$
  select json_build_object(
    'id', b.id,
    'display_id', b.display_id,
    'client_name', b.client_name,
    'client_address', b.client_address,
    'items', b.items,
    'total', b.total,
    'validity_days', b.validity_days,
    'primary_color', b.primary_color,
    'created_at', b.created_at,
    'status', b.status,
    'is_pro', public.is_pro_user(b.user_id),
    'profiles', case when p.id is null then null else json_build_object(
      'company_name', p.company_name,
      'logo_url', p.logo_url,
      'phone', p.phone,
      'cnpj', p.cnpj,
      'address', p.address
    ) end
  )
  from public.budgets b
  left join public.profiles p on p.id = b.user_id
  where b.id = p_budget_id
    and b.is_public = true
$function$;

-- 7. Permissões
revoke execute on function public.is_pro_user(uuid) from public, anon, authenticated;
revoke execute on function public.enforce_free_budget_limit() from public, anon, authenticated;
revoke execute on function public.get_my_plan() from public, anon;
grant execute on function public.get_my_plan() to authenticated;
revoke execute on function public.get_public_budget(uuid) from public;
grant execute on function public.get_public_budget(uuid) to anon, authenticated;
