-- Validated application routes use service_role. Customers retain owned reads.
-- Safe & idempotent for Supabase SQL Editor.
begin;

-- 1. Protect profile privilege columns (id, role, is_gold_member)
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if (select auth.uid()) is distinct from new.id then
      raise insufficient_privilege using message = 'You can only edit your own profile';
    end if;
    if tg_op = 'INSERT' then
      if new.role::text is distinct from 'customer' or new.is_gold_member is distinct from false then
        raise insufficient_privilege using message = 'Profile privileges are managed by the server';
      end if;
    elsif new.id is distinct from old.id
       or new.role is distinct from old.role
       or new.is_gold_member is distinct from old.is_gold_member then
      raise insufficient_privilege using message = 'Profile privileges are managed by the server';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.protect_profile_privileges() from public, anon, authenticated;

drop trigger if exists protect_profile_privileges on public.profiles;
create trigger protect_profile_privileges
before insert or update on public.profiles
for each row execute function public.protect_profile_privileges();

-- 2. Harden public.profiles policies
drop policy if exists "Enable insert for profiles" on public.profiles;
drop policy if exists "Customers create own standard profile" on public.profiles;
create policy "Customers create own standard profile"
on public.profiles
for insert to authenticated
with check ((select auth.uid()) = id and role::text = 'customer' and is_gold_member = false);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
on public.profiles
for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

revoke insert, update, delete, truncate, references, trigger on public.profiles from anon;

-- 3. Drop permissive customer write & public referral-read policies
drop policy if exists "Users create own orders" on public.orders;
drop policy if exists "Users insert own order items" on public.order_items;
drop policy if exists "Users can insert own reward vouchers" on public.user_reward_vouchers;
drop policy if exists "Users can insert or update own reward vouchers" on public.user_reward_vouchers;
drop policy if exists "Users can insert referral redemption" on public.referral_redemptions;
drop policy if exists "Authenticated users or admin can update redemptions" on public.referral_redemptions;
drop policy if exists "Users can create own referral code" on public.user_referrals;
drop policy if exists "Users can update own referral stats" on public.user_referrals;
drop policy if exists "Users can read own referral code" on public.user_referrals;
drop policy if exists "Public can check referral codes" on public.user_referrals;
drop policy if exists "Users view own referral code" on public.user_referrals;

create policy "Users view own referral code"
on public.user_referrals
for select to authenticated
using ((select auth.uid()) = user_id);

-- 4. Revoke direct table and column-level write grants from public/anon/authenticated
revoke insert, update, delete, truncate, references, trigger on
  public.orders,
  public.order_items,
  public.user_reward_vouchers,
  public.referral_redemptions,
  public.user_referrals
from public, anon, authenticated;

do $$
declare
  r record;
begin
  for r in
    select table_name, column_name, privilege_type, grantee
    from information_schema.column_privileges
    where table_schema = 'public'
      and table_name in ('orders', 'order_items', 'user_reward_vouchers', 'referral_redemptions', 'user_referrals')
      and grantee in ('anon', 'authenticated', 'PUBLIC')
      and privilege_type in ('INSERT', 'UPDATE', 'REFERENCES')
  loop
    execute format(
      'revoke %s (%I) on public.%I from %s',
      r.privilege_type,
      r.column_name,
      r.table_name,
      case when r.grantee = 'PUBLIC' then 'public' else quote_ident(r.grantee) end
    );
  end loop;
end $$;

-- 5. Lock down RPC functions safely (ignore if missing or extension/owner restricted)
do $$
begin
  execute 'alter function public.get_or_create_referral_code(uuid) security invoker';
  execute 'alter function public.get_or_create_referral_code(uuid) set search_path = pg_catalog';
  execute 'revoke all on function public.get_or_create_referral_code(uuid) from public, anon, authenticated';
  execute 'grant execute on function public.get_or_create_referral_code(uuid) to service_role';
exception when undefined_function or insufficient_privilege then
  raise notice 'Skipping get_or_create_referral_code adjustment: %', sqlerrm;
end $$;

do $$
begin
  execute 'revoke execute on function public.handle_new_user() from public, anon, authenticated';
exception when undefined_function or insufficient_privilege then
  raise notice 'Skipping handle_new_user revoke: %', sqlerrm;
end $$;

do $$
begin
  execute 'revoke execute on function public.recalculate_delivery_partner_rating() from public, anon, authenticated';
exception when undefined_function or insufficient_privilege then
  raise notice 'Skipping recalculate_delivery_partner_rating revoke: %', sqlerrm;
end $$;

-- 6. PostGIS owns spatial_ref_sys (typically supabase_admin); attempt safely without aborting transaction
do $$
begin
  execute 'revoke insert, update, delete, truncate, references, trigger on public.spatial_ref_sys from public, anon, authenticated';
exception when undefined_table or insufficient_privilege then
  raise notice 'Skipping spatial_ref_sys revoke (PostGIS extension-owned): %', sqlerrm;
end $$;

commit;
