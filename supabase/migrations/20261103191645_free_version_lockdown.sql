-- Versão gratuita: fecha a leitura pública de dados pessoais e corrige os perfis.

-- 1. Link público: devolve só o orçamento pedido, com os dados de exibição da empresa.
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

-- 2. Sem leitura aberta: perfis, assinaturas e orçamentos só para o dono (ou admin).
drop policy if exists "profiles_public_read" on public.profiles;
drop policy if exists "subscriptions_public_read" on public.subscriptions;
drop policy if exists "budgets_public_anon_read" on public.budgets;

drop policy if exists "budgets_select" on public.budgets;
create policy "budgets_select" on public.budgets for select to authenticated
  using (((select auth.uid()) = user_id) or public.is_current_user_admin());

alter policy "profiles_select" on public.profiles to authenticated;
alter policy "subscriptions_select" on public.subscriptions to authenticated;

-- Logos continuam públicas pela URL; listar o bucket fica restrito à própria pasta.
drop policy if exists "Logos são públicas" on storage.objects;
create policy "Usuários podem ver suas logos" on storage.objects for select to authenticated
  using ((bucket_id = 'company-logos') and ((storage.foldername(name))[1] = (select auth.uid())::text));

-- 3. Cadastro: o perfil passa a guardar endereço e logo, e usa o WhatsApp como telefone.
create or replace function public.handle_new_user()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  insert into public.profiles (id, email, full_name, whatsapp, company_name, phone, address, logo_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'whatsapp',
    new.raw_user_meta_data->>'company_name',
    coalesce(new.raw_user_meta_data->>'phone', new.raw_user_meta_data->>'whatsapp'),
    new.raw_user_meta_data->>'address',
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

-- Contas criadas antes do gatilho ficaram sem perfil; o PDF e o link público dependem dele.
insert into public.profiles (id, email, full_name, whatsapp, company_name, phone, address, logo_url)
select
  u.id,
  u.email,
  u.raw_user_meta_data->>'full_name',
  u.raw_user_meta_data->>'whatsapp',
  u.raw_user_meta_data->>'company_name',
  coalesce(u.raw_user_meta_data->>'phone', u.raw_user_meta_data->>'whatsapp'),
  u.raw_user_meta_data->>'address',
  u.raw_user_meta_data->>'avatar_url'
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- 4. Funções: só o necessário fica exposto.
alter function public.reject_budget(uuid) set search_path to 'public';
alter function public.notify_budget_status_change() set search_path to 'public';

revoke execute on function public.get_public_budget(uuid) from public;
grant execute on function public.get_public_budget(uuid) to anon, authenticated;

revoke execute on function public.count_budgets_this_month(uuid) from public, anon, authenticated;
revoke execute on function public.get_next_display_id(uuid) from public, anon;
grant execute on function public.get_next_display_id(uuid) to authenticated;
revoke execute on function public.is_current_user_admin() from public, anon;
grant execute on function public.is_current_user_admin() to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.notify_budget_status_change() from public, anon, authenticated;
