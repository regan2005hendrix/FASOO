-- =============================================================================
-- FASOO DELIVERY PARTNER ECOSYSTEM MIGRATION
-- Migration Name: 20261112_delivery_partner_system.sql
-- Description: Complete Delivery Partner tables, 7-stage delivery workflow,
--              COD collections, customer ratings + auto-aggregation trigger,
--              real-time order chat, audit logs, RLS, Realtime, and Storage.
-- =============================================================================

-- 1. Extend order_status enum safely
DO $$ BEGIN ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'assigned'; EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'accepted'; EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'reached_restaurant'; EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'picked_up'; EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'reached_customer'; EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 2. Custom enums for delivery ecosystem
DO $$ BEGIN
  CREATE TYPE public.partner_account_status AS ENUM ('active', 'inactive', 'suspended');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.cod_collection_status AS ENUM ('pending', 'collected', 'partial_review', 'reconciled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- =============================================================================
-- 3. DELIVERY PARTNERS TABLE
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.delivery_partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  partner_code VARCHAR(24) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  avatar_url TEXT,
  phone_number VARCHAR(24) NOT NULL,
  email VARCHAR(255) NOT NULL,
  residential_address TEXT NOT NULL DEFAULT '',
  city VARCHAR(60) NOT NULL DEFAULT 'Mumbai',
  pincode VARCHAR(12) NOT NULL DEFAULT '400050',
  vehicle_type VARCHAR(40) NOT NULL DEFAULT 'Electric Scooter',
  vehicle_registration VARCHAR(32) NOT NULL DEFAULT '',
  account_status public.partner_account_status NOT NULL DEFAULT 'active',
  is_online BOOLEAN NOT NULL DEFAULT true,
  is_verified BOOLEAN NOT NULL DEFAULT true,
  avg_rating NUMERIC(3, 2) NOT NULL DEFAULT 0.00,
  total_reviews INT NOT NULL DEFAULT 0,
  completed_deliveries INT NOT NULL DEFAULT 0,
  cancelled_deliveries INT NOT NULL DEFAULT 0,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_partners_user_id ON public.delivery_partners(user_id);
CREATE INDEX IF NOT EXISTS idx_delivery_partners_status ON public.delivery_partners(account_status, is_online);

-- =============================================================================
-- 4. EXTEND PUBLIC.ORDERS FOR DELIVERY WORKFLOW & COD TRACKING
-- =============================================================================
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_partner_id UUID REFERENCES public.delivery_partners(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS delivery_stage VARCHAR(32) NOT NULL DEFAULT 'placed',
  ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reached_restaurant_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS picked_up_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS out_for_delivery_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reached_customer_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cod_collected_amount NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS cod_collected_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_orders_delivery_partner_id ON public.orders(delivery_partner_id);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_stage ON public.orders(delivery_stage);

-- =============================================================================
-- 5. ORDER TRACKING EVENTS (CHRONOLOGICAL TIMELINE & AUDIT TRAIL)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.order_tracking_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  delivery_stage VARCHAR(32) NOT NULL,
  title VARCHAR(120) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role VARCHAR(32) NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_tracking_events_order_id ON public.order_tracking_events(order_id, created_at);

-- =============================================================================
-- 6. DELIVERY RATINGS & REVIEWS (STRICT ONE RATING PER COMPLETED ORDER)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.delivery_ratings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  delivery_partner_id UUID NOT NULL REFERENCES public.delivery_partners(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  rating_label VARCHAR(30) NOT NULL,
  review_text TEXT DEFAULT '',
  is_flagged BOOLEAN NOT NULL DEFAULT false,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_ratings_partner_id ON public.delivery_ratings(delivery_partner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_delivery_ratings_customer_id ON public.delivery_ratings(customer_id);

-- Automatic aggregation trigger so partners cannot fake their average rating
CREATE OR REPLACE FUNCTION public.recalculate_delivery_partner_rating()
RETURNS TRIGGER AS $$
DECLARE
  target_partner_id UUID;
BEGIN
  target_partner_id := COALESCE(NEW.delivery_partner_id, OLD.delivery_partner_id);
  UPDATE public.delivery_partners dp
  SET
    avg_rating = COALESCE((
      SELECT ROUND(AVG(dr.rating)::numeric, 2)
      FROM public.delivery_ratings dr
      WHERE dr.delivery_partner_id = target_partner_id
    ), 0.00),
    total_reviews = (
      SELECT COUNT(*)
      FROM public.delivery_ratings dr
      WHERE dr.delivery_partner_id = target_partner_id
    ),
    updated_at = NOW()
  WHERE dp.id = target_partner_id;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_recalculate_partner_rating ON public.delivery_ratings;
CREATE TRIGGER trg_recalculate_partner_rating
  AFTER INSERT OR UPDATE OR DELETE ON public.delivery_ratings
  FOR EACH ROW EXECUTE PROCEDURE public.recalculate_delivery_partner_rating();

-- =============================================================================
-- 7. COD COLLECTIONS TABLE (PAYMENT LEDGER & RECONCILIATION)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.cod_collections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  delivery_partner_id UUID REFERENCES public.delivery_partners(id) ON DELETE SET NULL,
  expected_amount NUMERIC(10, 2) NOT NULL CHECK (expected_amount >= 0),
  collected_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (collected_amount >= 0),
  status public.cod_collection_status NOT NULL DEFAULT 'pending',
  notes TEXT DEFAULT '',
  collected_at TIMESTAMPTZ,
  reconciled_by VARCHAR(120),
  reconciled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cod_collections_partner_status ON public.cod_collections(delivery_partner_id, status);

-- =============================================================================
-- 8. REAL-TIME CUSTOMER <-> DELIVERY PARTNER ORDER MESSAGES
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.order_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_role VARCHAR(24) NOT NULL CHECK (sender_role IN ('customer', 'delivery_partner')),
  message_text TEXT NOT NULL CHECK (char_length(trim(message_text)) > 0 AND char_length(message_text) <= 1000),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_messages_order_id ON public.order_messages(order_id, created_at);

-- =============================================================================
-- 9. DELIVERY AUDIT LOGS (IMMUTABLE TRACEABILITY)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.delivery_audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entity_type VARCHAR(40) NOT NULL,
  entity_id UUID NOT NULL,
  action VARCHAR(60) NOT NULL,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role VARCHAR(32) NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_audit_logs_entity ON public.delivery_audit_logs(entity_type, entity_id, created_at DESC);

-- =============================================================================
-- 10. STRICT ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================
ALTER TABLE public.delivery_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_tracking_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cod_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_audit_logs ENABLE ROW LEVEL SECURITY;

-- Delivery partners: partner can read own record; no public listing of private addresses
DROP POLICY IF EXISTS "Partners can view own record" ON public.delivery_partners;
CREATE POLICY "Partners can view own record" ON public.delivery_partners
  FOR SELECT USING (auth.uid() = user_id);

-- Customers can read ONLY permitted partner fields indirectly via API or active order assignment check;
-- keep direct table SELECT locked to own partner record so residential_address never leaks.

-- Orders: Delivery partners can also view orders assigned to their delivery_partner_id
DROP POLICY IF EXISTS "Delivery partners can view assigned orders" ON public.orders;
CREATE POLICY "Delivery partners can view assigned orders" ON public.orders
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.delivery_partners dp
      WHERE dp.id = orders.delivery_partner_id AND dp.user_id = auth.uid()
    )
  );

-- Order Items: Delivery partners can read items for orders assigned to them
DROP POLICY IF EXISTS "Delivery partners view assigned order items" ON public.order_items;
CREATE POLICY "Delivery partners view assigned order items" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.delivery_partners dp ON dp.id = o.delivery_partner_id
      WHERE o.id = order_items.order_id AND dp.user_id = auth.uid()
    )
  );

-- Tracking Events: Viewable by order owner or assigned delivery partner
DROP POLICY IF EXISTS "Participants can view tracking events" ON public.order_tracking_events;
CREATE POLICY "Participants can view tracking events" ON public.order_tracking_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      LEFT JOIN public.delivery_partners dp ON dp.id = o.delivery_partner_id
      WHERE o.id = order_tracking_events.order_id
        AND (o.user_id = auth.uid() OR dp.user_id = auth.uid())
    )
  );

-- Delivery Ratings: Customers view/insert ratings on their own delivered orders; partners can read own ratings
DROP POLICY IF EXISTS "Participants view delivery ratings" ON public.delivery_ratings;
CREATE POLICY "Participants view delivery ratings" ON public.delivery_ratings
  FOR SELECT USING (
    customer_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.delivery_partners dp
      WHERE dp.id = delivery_ratings.delivery_partner_id AND dp.user_id = auth.uid()
    )
  );

-- COD Collections: Assigned partner and order customer can view status; server validates writes
DROP POLICY IF EXISTS "Participants view cod collections" ON public.cod_collections;
CREATE POLICY "Participants view cod collections" ON public.cod_collections
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      LEFT JOIN public.delivery_partners dp ON dp.id = o.delivery_partner_id
      WHERE o.id = cod_collections.order_id
        AND (o.user_id = auth.uid() OR dp.user_id = auth.uid())
    )
  );

-- Order Messages: Strictly customer and assigned partner for that order
DROP POLICY IF EXISTS "Participants read order messages" ON public.order_messages;
CREATE POLICY "Participants read order messages" ON public.order_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      LEFT JOIN public.delivery_partners dp ON dp.id = o.delivery_partner_id
      WHERE o.id = order_messages.order_id
        AND (o.user_id = auth.uid() OR dp.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Participants send order messages" ON public.order_messages;
CREATE POLICY "Participants send order messages" ON public.order_messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.orders o
      LEFT JOIN public.delivery_partners dp ON dp.id = o.delivery_partner_id
      WHERE o.id = order_messages.order_id
        AND o.status NOT IN ('cancelled', 'refunded', 'payment_failed')
        AND (
          (o.user_id = auth.uid() AND sender_role = 'customer')
          OR (dp.user_id = auth.uid() AND sender_role = 'delivery_partner')
        )
    )
  );

-- =============================================================================
-- 11. REALTIME PUBLICATION SETUP
-- =============================================================================
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
EXCEPTION WHEN duplicate_object THEN null; WHEN undefined_object THEN null; END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.order_tracking_events;
EXCEPTION WHEN duplicate_object THEN null; WHEN undefined_object THEN null; END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.delivery_ratings;
EXCEPTION WHEN duplicate_object THEN null; WHEN undefined_object THEN null; END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.cod_collections;
EXCEPTION WHEN duplicate_object THEN null; WHEN undefined_object THEN null; END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.order_messages;
EXCEPTION WHEN duplicate_object THEN null; WHEN undefined_object THEN null; END $$;

-- =============================================================================
-- 12. STORAGE BUCKET ('avatars') WITH SIZE & MIME CONSTRAINTS
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'objects' AND schemaname = 'storage' AND policyname = 'Public Read Avatars'
  ) THEN
    CREATE POLICY "Public Read Avatars" ON storage.objects
      FOR SELECT USING (bucket_id = 'avatars');
  END IF;
END $$;
