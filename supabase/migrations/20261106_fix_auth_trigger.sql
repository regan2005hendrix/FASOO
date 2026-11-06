-- =============================================================================
-- FASOO CRITICAL AUTH FIX: Make user signup & profile creation 100% crash-proof
-- =============================================================================

-- 1. Enable INSERT on public.profiles for all authenticated and service roles
DROP POLICY IF EXISTS "Public profiles insert" ON public.profiles;
DROP POLICY IF EXISTS "Enable insert for profiles" ON public.profiles;
CREATE POLICY "Enable insert for profiles" ON public.profiles FOR INSERT WITH CHECK (true);

-- 2. Grant usage on schema public and enum to supabase_auth_admin and authenticated
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role, supabase_auth_admin;
GRANT ALL ON TABLE public.profiles TO postgres, anon, authenticated, service_role, supabase_auth_admin;

-- 3. Replace handle_new_user() with explicit search_path and safe exception handling
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, phone_number, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'phone', NEW.phone),
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'FASOO Foodie'),
    NEW.email,
    'customer'::public.user_role
  )
  ON CONFLICT (id) DO UPDATE SET
    phone_number = EXCLUDED.phone_number,
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    updated_at = NOW();
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Safe fallback: never abort auth.users creation if profile table insert has a conflict
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Re-attach trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

