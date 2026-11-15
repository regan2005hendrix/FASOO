-- ==============================================================================
-- FASOO GOURMET KITCHENS: COMPREHENSIVE SECURITY & RLS HARDENING SCRIPT
-- Migration: 20261115_security_fixes_rls.sql
-- Description: Self-contained & idempotent. Creates required referral tables if
--              missing, secures customer PII, and applies strict RLS policies.
-- ==============================================================================

-- -----------------------------------------------------------------------------
-- 1. SECURE CUSTOMER PROFILES (Lock down customer PII - SEC-005)
-- -----------------------------------------------------------------------------
ALTER TABLE IF EXISTS public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profiles read" ON public.profiles;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;

CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);


-- -----------------------------------------------------------------------------
-- 2. USER REFERRALS TABLE & SECURE POLICIES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code TEXT UNIQUE NOT NULL,
  total_invited INT NOT NULL DEFAULT 0,
  total_earned INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT user_referrals_user_id_key UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_referrals_code ON public.user_referrals (UPPER(referral_code));
CREATE INDEX IF NOT EXISTS idx_user_referrals_user ON public.user_referrals (user_id);

ALTER TABLE public.user_referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own referral code" ON public.user_referrals;
DROP POLICY IF EXISTS "Public can check referral codes" ON public.user_referrals;

CREATE POLICY "Public can check referral codes"
  ON public.user_referrals FOR SELECT
  TO authenticated, anon
  USING (true);

DROP POLICY IF EXISTS "Users can create own referral code" ON public.user_referrals;
CREATE POLICY "Users can create own referral code"
  ON public.user_referrals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own referral stats" ON public.user_referrals;
CREATE POLICY "Users can update own referral stats"
  ON public.user_referrals FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);


-- -----------------------------------------------------------------------------
-- 3. REFERRAL REDEMPTIONS TABLE & SECURE POLICIES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.referral_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referee_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  referral_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'rewarded', 'cancelled')),
  reward_voucher_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  rewarded_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_referral_redemptions_referrer ON public.referral_redemptions (referrer_id);
CREATE INDEX IF NOT EXISTS idx_referral_redemptions_referee ON public.referral_redemptions (referee_id);
CREATE INDEX IF NOT EXISTS idx_referral_redemptions_order ON public.referral_redemptions (order_id);

ALTER TABLE public.referral_redemptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users or admin can update redemptions" ON public.referral_redemptions;
DROP POLICY IF EXISTS "Users can view redemptions involving them" ON public.referral_redemptions;
DROP POLICY IF EXISTS "Users can view own redemptions" ON public.referral_redemptions;

CREATE POLICY "Users can view own redemptions"
  ON public.referral_redemptions FOR SELECT
  TO authenticated
  USING (auth.uid() = referrer_id OR auth.uid() = referee_id);

DROP POLICY IF EXISTS "Users can insert referral redemption" ON public.referral_redemptions;
CREATE POLICY "Users can insert referral redemption"
  ON public.referral_redemptions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = referee_id);


-- -----------------------------------------------------------------------------
-- 4. USER REWARD VOUCHERS TABLE & SECURE POLICIES (SEC-003)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_reward_vouchers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL,
  discount_amount INT NOT NULL DEFAULT 150,
  min_order INT NOT NULL DEFAULT 450,
  is_used BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  used_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_user_reward_vouchers_user ON public.user_reward_vouchers (user_id);
CREATE INDEX IF NOT EXISTS idx_user_reward_vouchers_code ON public.user_reward_vouchers (UPPER(code));

ALTER TABLE public.user_reward_vouchers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert or update own reward vouchers" ON public.user_reward_vouchers;
DROP POLICY IF EXISTS "Users can view own reward vouchers" ON public.user_reward_vouchers;
DROP POLICY IF EXISTS "Users can insert own reward vouchers" ON public.user_reward_vouchers;

CREATE POLICY "Users can view own reward vouchers"
  ON public.user_reward_vouchers FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own reward vouchers"
  ON public.user_reward_vouchers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);


-- -----------------------------------------------------------------------------
-- 5. HELPER FUNCTION TO GENERATE UNIQUE REFERRAL CODE
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_or_create_referral_code(target_user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  existing_code TEXT;
  new_code TEXT;
  user_full_name TEXT;
  clean_name TEXT;
  random_num INT;
BEGIN
  -- Check if already exists
  SELECT referral_code INTO existing_code
  FROM public.user_referrals
  WHERE user_id = target_user_id
  LIMIT 1;

  IF existing_code IS NOT NULL THEN
    RETURN existing_code;
  END IF;

  -- Generate clean code e.g. FASOO-XXXX or NAME150
  SELECT raw_user_meta_data->>'full_name' INTO user_full_name
  FROM auth.users
  WHERE id = target_user_id;

  clean_name := UPPER(REGEXP_REPLACE(COALESCE(user_full_name, 'FASOO'), '[^a-zA-Z]', '', 'g'));
  IF LENGTH(clean_name) < 3 THEN
    clean_name := 'FASOO';
  END IF;
  clean_name := SUBSTRING(clean_name FROM 1 FOR 6);

  random_num := FLOOR(100 + RANDOM() * 900)::INT;
  new_code := clean_name || random_num::TEXT;

  -- Ensure uniqueness
  WHILE EXISTS (SELECT 1 FROM public.user_referrals WHERE referral_code = new_code) LOOP
    random_num := FLOOR(1000 + RANDOM() * 9000)::INT;
    new_code := clean_name || random_num::TEXT;
  END LOOP;

  INSERT INTO public.user_referrals (user_id, referral_code, total_invited, total_earned)
  VALUES (target_user_id, new_code, 0, 0)
  ON CONFLICT (user_id) DO UPDATE SET referral_code = EXCLUDED.referral_code
  RETURNING referral_code INTO existing_code;

  RETURN existing_code;
END;
$$;
