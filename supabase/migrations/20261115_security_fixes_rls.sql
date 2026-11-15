-- =============================================================================
-- MIGRATION: 20261115_security_fixes_rls.sql
-- DESCRIPTION: Fixes critical RLS security flaws (SEC-003 & SEC-005)
-- =============================================================================

-- 1. Secure Profiles Table (Lock down customer PII)
DROP POLICY IF EXISTS "Public profiles read" ON public.profiles;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;

CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- 2. Secure User Reward Vouchers Table (Prevent arbitrary voucher creation/tampering)
DROP POLICY IF EXISTS "Users can insert or update own reward vouchers" ON public.user_reward_vouchers;
DROP POLICY IF EXISTS "Users can view own reward vouchers" ON public.user_reward_vouchers;

CREATE POLICY "Users can view own reward vouchers"
  ON public.user_reward_vouchers FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Only allow insert if user_id matches authenticated session
CREATE POLICY "Users can insert own reward vouchers"
  ON public.user_reward_vouchers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 3. Secure Referral Redemptions Table (Prevent tampering with referral tracking)
DROP POLICY IF EXISTS "Authenticated users or admin can update redemptions" ON public.referral_redemptions;
DROP POLICY IF EXISTS "Users can view own redemptions" ON public.referral_redemptions;

CREATE POLICY "Users can view own redemptions"
  ON public.referral_redemptions FOR SELECT
  TO authenticated
  USING (auth.uid() = referrer_id OR auth.uid() = referee_id);
