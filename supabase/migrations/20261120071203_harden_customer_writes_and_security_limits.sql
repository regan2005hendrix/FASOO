-- Validated application routes use service_role. Customers retain owned reads.
begin;

create or replace function public.protect_profile_privileges()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') then
    if (select auth.uid()) is distinct from new.id then
      raise insufficient_privilege using message = 'You can only edit your own profile';
    end if;
    if tg_op = 'INSERT' then
      if new.role::text is distinct from 'customer' or new.is_gold_member is distinct from false then
        raise insufficient_privilege using message = 'Profile privileges are managed by the server';
      end if;
    elsif new.id is distinct from old.id or new.role is distinct from old.role
       or new.is_gold_member is distinct from old.is_gold_member then
      raise insufficient_privilege using message = 'Profile privileges are managed by the server';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.protect_profile_privileges() from public, anon, authenticated;
create trigger protect_profile_privileges before insert or update on public.profiles
for each row execute function public.protect_profile_privileges();

drop policy if exists "Enable insert for profiles" on public.profiles;
create policy "Customers create own standard profile" on public.profiles for insert to authenticated
with check ((select auth.uid()) = id and role::text = 'customer' and is_gold_member = false);
alter policy "Users update own profile" on public.profiles to authenticated
using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke insert, update, delete, truncate, references, trigger on public.profiles from anon;

drop policy if exists "Users create own orders" on public.orders;
drop policy if exists "Users insert own order items" on public.order_items;
drop policy if exists "Users can insert own reward vouchers" on public.user_reward_vouchers;
drop policy if exists "Users can insert referral redemption" on public.referral_redemptions;
drop policy if exists "Users can create own referral code" on public.user_referrals;
drop policy if exists "Users can update own referral stats" on public.user_referrals;
drop policy if exists "Public can check referral codes" on public.user_referrals;
create policy "Users view own referral code" on public.user_referrals for select to authenticated
using ((select auth.uid()) = user_id);

revoke insert, update, delete, truncate, references, trigger on
public.orders, public.order_items, public.user_reward_vouchers, public.referral_redemptions,
public.user_referrals from public, anon, authenticated;
-- Remove any column-level grants too; table revokes alone do not override them.
do $$ declare r record; begin
  for r in select table_name,column_name,privilege_type,grantee from information_schema.column_privileges
    where table_schema='public' and table_name in
      ('orders','order_items','user_reward_vouchers','referral_redemptions','user_referrals')
      and grantee in ('anon','authenticated','PUBLIC') and privilege_type in ('INSERT','UPDATE','REFERENCES')
  loop
    execute format('revoke %s (%I) on public.%I from %s',r.privilege_type,r.column_name,r.table_name,
      case when r.grantee='PUBLIC' then 'public' else quote_ident(r.grantee) end);
  end loop;
end $$;

alter function public.get_or_create_referral_code(uuid) security invoker;
alter function public.get_or_create_referral_code(uuid) set search_path = pg_catalog;
revoke all on function public.get_or_create_referral_code(uuid) from public, anon, authenticated;
grant execute on function public.get_or_create_referral_code(uuid) to service_role;
revoke execute on function public.handle_new_user(), public.recalculate_delivery_partner_rating()
from public, anon, authenticated;

-- PostGIS owns this reference table; preserve read access without changing the extension.
revoke insert, update, delete, truncate, references, trigger on public.spatial_ref_sys
from public, anon, authenticated;
commit;
