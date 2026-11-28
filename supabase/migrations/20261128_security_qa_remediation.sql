-- =============================================================================
-- FASOO SECURITY QA REMEDIATION MIGRATION
-- Addresses:
--   A-03: Hardcode 'customer' role in handle_new_user() signup trigger
--   B-02: Atomic single-use coupon enforcement (anti-TOCTOU advisory lock trigger)
--   B-04: Unique razorpay_payment_id constraint (anti-replay)
--   C-03: Validate profile avatar_url protocol on customer updates
-- Safe & idempotent for Supabase SQL Editor.
-- =============================================================================

begin;

-- 1. Fix A-03: Never trust raw_user_meta_data->>'role' during public user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, phone_number, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'phone', new.phone),
    coalesce(new.raw_user_meta_data->>'full_name', 'FASOO Foodie'),
    new.email,
    'customer'::public.user_role
  )
  on conflict (id) do update set
    phone_number = excluded.phone_number,
    full_name = excluded.full_name,
    email = excluded.email,
    updated_at = now();
  return new;
end;
$$;

-- 2. Fix C-03: Enforce safe avatar_url schemes on direct client profile updates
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
    if new.avatar_url is not null and new.avatar_url <> '' then
      if new.avatar_url !~* '^(https://|/assets/)' then
        raise exception 'Invalid avatar URL scheme';
      end if;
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

-- 3. Fix B-04: Prevent duplicate Razorpay payment_id replay on new orders
do $$
begin
  execute 'create unique index if not exists idx_orders_unique_razorpay_payment_id on public.orders (razorpay_payment_id) where razorpay_payment_id is not null';
exception when unique_violation then
  raise notice 'Skipping idx_orders_unique_razorpay_payment_id due to historical duplicate payment IDs: %', sqlerrm;
end $$;

-- 4. Fix B-02: Serialize & enforce single-use coupon redemption per user atomically
create or replace function public.enforce_single_use_order_coupon()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  normalized_code text;
begin
  if new.applied_coupon_code is null or trim(new.applied_coupon_code) = '' then
    return new;
  end if;

  normalized_code := upper(trim(new.applied_coupon_code));
  new.applied_coupon_code := normalized_code;

  -- Serialize concurrent checkouts by the same user for the same promo/voucher code
  perform pg_advisory_xact_lock(hashtext(new.user_id::text || ':' || normalized_code));

  if exists (
    select 1
    from public.orders o
    where o.user_id = new.user_id
      and upper(trim(o.applied_coupon_code)) = normalized_code
      and o.status::text <> 'cancelled'
  ) then
    raise exception 'Coupon "%" has already been redeemed on your account', normalized_code
      using errcode = '23505';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_single_use_order_coupon() from public, anon, authenticated;

drop trigger if exists enforce_single_use_order_coupon on public.orders;
create trigger enforce_single_use_order_coupon
before insert on public.orders
for each row execute function public.enforce_single_use_order_coupon();

commit;
