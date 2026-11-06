# FASOO — Production PostgreSQL Database Schema Specification

**Database Engine:** PostgreSQL 15+ (Supabase Managed)  
**Required Extensions:** `uuid-ossp`, `postgis`, `pgcrypto`  
**Security Model:** Mandatory Row Level Security (RLS) on all production tables  

---

## 1. Schema Overview & Entity-Relationship Architecture

```
  +-------------------+        +--------------------+
  |    auth.users     |------->|      profiles      |
  +-------------------+        +--------------------+
                                         |
                                         +------------------+
                                         |                  |
                                         v                  v
                               +-------------------+  +-------------------+
                               |     addresses     |  | delivery_partners |
                               +-------------------+  +-------------------+
                                         |                      |
                                         v                      |
  +-------------------+        +-------------------+            |
  |    restaurants    |------->|      orders       |<-----------+
  +-------------------+        +-------------------+
    |        |                           |
    |        v                           v
    |   kitchen_staff          +-------------------+
    |                          |    order_items    |
    v                          +-------------------+
  +-------------------+                  |
  |    menu_items     |                  v
  +-------------------+        +--------------------+
    |                          | order_item_options |
    v                          +--------------------+
  +------------------------+             |
  |  customization_groups  |             v
  +------------------------+   +--------------------+
    |                          |      payments      |
    v                          +--------------------+
  +------------------------+             |
  | customization_options  |             v
  +------------------------+   +--------------------+
                               |  tracking_events   |
  +-------------------+        +--------------------+
  |      coupons      |                  |
  +-------------------+                  v
    |                          +--------------------+
    v                          | coupon_redemptions |
  +-------------------+        +--------------------+
  |    categories     |
  +-------------------+
```

---

## 2. Complete DDL & Table Specifications

```sql
-- =============================================================================
-- EXTENSIONS
-- =============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- ENUMS
-- =============================================================================
CREATE TYPE user_role AS ENUM (
  'customer',
  'kitchen_staff',
  'restaurant_owner',
  'delivery_partner',
  'admin'
);

CREATE TYPE order_type AS ENUM (
  'delivery',
  'pickup'
);

CREATE TYPE order_status AS ENUM (
  'created',
  'payment_pending',
  'payment_failed',
  'placed',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'refunded'
);

CREATE TYPE payment_status AS ENUM (
  'pending',
  'authorized',
  'captured',
  'failed',
  'refunded'
);

CREATE TYPE payment_gateway AS ENUM (
  'razorpay',
  'cash_on_delivery'
);

CREATE TYPE coupon_discount_type AS ENUM (
  'percent',
  'flat',
  'free_delivery'
);

CREATE TYPE address_type AS ENUM (
  'home',
  'work',
  'other'
);

-- =============================================================================
-- 1. PROFILES TABLE (Extends auth.users)
-- =============================================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'customer',
  phone_number VARCHAR(15) UNIQUE,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(255),
  avatar_url TEXT,
  is_gold_member BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, phone_number, full_name, email, role)
  VALUES (
    NEW.id,
    NEW.phone,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'FASOO Foodie'),
    NEW.email,
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'customer')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- =============================================================================
-- 2. ADDRESSES TABLE
-- =============================================================================
CREATE TABLE public.addresses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type address_type NOT NULL DEFAULT 'home',
  flat_building TEXT NOT NULL,
  landmark TEXT,
  area_street TEXT NOT NULL,
  city VARCHAR(50) NOT NULL,
  state VARCHAR(50) NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  coordinates GEOGRAPHY(POINT, 4326) NOT NULL,
  delivery_instructions TEXT,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_addresses_user_id ON public.addresses(user_id);
CREATE INDEX idx_addresses_coordinates ON public.addresses USING GIST(coordinates);

-- =============================================================================
-- 3. RESTAURANTS / CLOUD KITCHENS TABLE
-- =============================================================================
CREATE TABLE public.restaurants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  tagline TEXT,
  cuisine_types TEXT[] NOT NULL DEFAULT '{}',
  fssai_license_number VARCHAR(20) NOT NULL,
  phone_number VARCHAR(15) NOT NULL,
  email VARCHAR(255),
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  address_text TEXT NOT NULL,
  city VARCHAR(50) NOT NULL,
  banner_image TEXT NOT NULL,
  logo_image TEXT,
  rating NUMERIC(2,1) NOT NULL DEFAULT 4.5 CHECK (rating >= 1.0 AND rating <= 5.0),
  rating_count_text VARCHAR(20) NOT NULL DEFAULT '1K+',
  avg_prep_time_minutes INT NOT NULL DEFAULT 25,
  is_pure_veg BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  delivery_radius_meters INT NOT NULL DEFAULT 7000, -- 7 km default radius
  opens_at TIME NOT NULL DEFAULT '10:00:00',
  closes_at TIME NOT NULL DEFAULT '23:30:00',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_restaurants_slug ON public.restaurants(slug);
CREATE INDEX idx_restaurants_location ON public.restaurants USING GIST(location);
CREATE INDEX idx_restaurants_is_active ON public.restaurants(is_active);

-- =============================================================================
-- 4. KITCHEN STAFF ASSIGNMENTS
-- =============================================================================
CREATE TABLE public.kitchen_staff (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  permission_level VARCHAR(30) NOT NULL DEFAULT 'chef', -- 'manager', 'chef', 'pack_station'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, user_id)
);

-- =============================================================================
-- 5. CATEGORIES TABLE
-- =============================================================================
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(50) NOT NULL,
  slug VARCHAR(60) NOT NULL UNIQUE,
  image_url TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_categories_slug ON public.categories(slug);

-- =============================================================================
-- 6. MENU ITEMS (DISHES)
-- =============================================================================
CREATE TABLE public.menu_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name VARCHAR(120) NOT NULL,
  dish_title VARCHAR(150),
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  original_price NUMERIC(10, 2) CHECK (original_price >= price),
  image_url TEXT NOT NULL,
  is_veg BOOLEAN NOT NULL DEFAULT true,
  has_egg BOOLEAN NOT NULL DEFAULT false,
  is_bestseller BOOLEAN NOT NULL DEFAULT false,
  tag_label VARCHAR(50), -- e.g. "Popular near you", "Chef's Special"
  ingredients TEXT[] NOT NULL DEFAULT '{}',
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_menu_items_restaurant ON public.menu_items(restaurant_id);
CREATE INDEX idx_menu_items_category ON public.menu_items(category_id);
CREATE INDEX idx_menu_items_is_available ON public.menu_items(is_available);

-- =============================================================================
-- 7. CUSTOMIZATION GROUPS (e.g. "Choose Crust", "Spice Level")
-- =============================================================================
CREATE TABLE public.customization_groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  menu_item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  min_selection INT NOT NULL DEFAULT 0,
  max_selection INT NOT NULL DEFAULT 1,
  is_required BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_custom_groups_item ON public.customization_groups(menu_item_id);

-- =============================================================================
-- 8. CUSTOMIZATION OPTIONS (e.g. "Extra Malai Paneer", "Extra Spicy")
-- =============================================================================
CREATE TABLE public.customization_options (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID NOT NULL REFERENCES public.customization_groups(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  extra_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (extra_price >= 0),
  is_available BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_custom_options_group ON public.customization_options(group_id);

-- =============================================================================
-- 9. COUPONS TABLE
-- =============================================================================
CREATE TABLE public.coupons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(30) NOT NULL UNIQUE,
  title VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  discount_type coupon_discount_type NOT NULL,
  discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value >= 0),
  min_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  max_discount_amount NUMERIC(10, 2),
  total_usage_limit INT,
  current_usage_count INT NOT NULL DEFAULT 0,
  usage_per_user INT NOT NULL DEFAULT 1,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_coupons_code ON public.coupons(code);
CREATE INDEX idx_coupons_is_active ON public.coupons(is_active);

-- =============================================================================
-- 10. DELIVERY PARTNERS
-- =============================================================================
CREATE TABLE public.delivery_partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  vehicle_type VARCHAR(30) NOT NULL DEFAULT 'two_wheeler',
  vehicle_registration_number VARCHAR(30) NOT NULL,
  driving_license_number VARCHAR(30) NOT NULL,
  current_location GEOGRAPHY(POINT, 4326),
  last_location_ping TIMESTAMPTZ,
  is_online BOOLEAN NOT NULL DEFAULT false,
  is_available BOOLEAN NOT NULL DEFAULT true,
  active_order_id UUID,
  rating NUMERIC(2,1) NOT NULL DEFAULT 5.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_delivery_partners_location ON public.delivery_partners USING GIST(current_location);
CREATE INDEX idx_delivery_partners_availability ON public.delivery_partners(is_online, is_available);

-- =============================================================================
-- 11. ORDERS TABLE
-- =============================================================================
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number VARCHAR(20) NOT NULL UNIQUE, -- e.g. #FASOO-894123
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  delivery_partner_id UUID REFERENCES public.delivery_partners(id) ON DELETE SET NULL,
  order_type order_type NOT NULL DEFAULT 'delivery',
  status order_status NOT NULL DEFAULT 'created',
  
  -- Immutable address snapshot captured at order time
  delivery_address_snapshot JSONB NOT NULL,
  
  -- Server-calculated financial breakdown
  item_total NUMERIC(10, 2) NOT NULL CHECK (item_total >= 0),
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (discount_amount >= 0),
  applied_coupon_id UUID REFERENCES public.coupons(id) ON DELETE SET NULL,
  delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (delivery_fee >= 0),
  platform_fee NUMERIC(10, 2) NOT NULL DEFAULT 5.00 CHECK (platform_fee >= 0),
  taxes_gst NUMERIC(10, 2) NOT NULL CHECK (taxes_gst >= 0),
  tip_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (tip_amount >= 0 AND tip_amount <= 1000),
  grand_total NUMERIC(10, 2) NOT NULL CHECK (grand_total >= 0),
  
  -- Payment fields
  payment_status payment_status NOT NULL DEFAULT 'pending',
  payment_gateway payment_gateway NOT NULL DEFAULT 'razorpay',
  razorpay_order_id VARCHAR(100),
  razorpay_payment_id VARCHAR(100),
  razorpay_signature VARCHAR(255),
  
  -- Verification OTPs
  pickup_code VARCHAR(6),     -- Rider shows to kitchen
  delivery_otp VARCHAR(4),    -- Customer shares with rider to confirm delivery
  
  -- Additional parameters
  special_instructions TEXT,
  cooking_instructions TEXT,
  cancellation_reason TEXT,
  estimated_delivery_time TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_user_id ON public.orders(user_id);
CREATE INDEX idx_orders_restaurant_id ON public.orders(restaurant_id);
CREATE INDEX idx_orders_status ON public.orders(status);
CREATE INDEX idx_orders_order_number ON public.orders(order_number);
CREATE INDEX idx_orders_razorpay_order_id ON public.orders(razorpay_order_id);

-- =============================================================================
-- 12. ORDER ITEMS
-- =============================================================================
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE RESTRICT,
  item_name VARCHAR(120) NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  quantity INT NOT NULL CHECK (quantity > 0 AND quantity <= 10),
  subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  selected_options JSONB NOT NULL DEFAULT '[]', -- snapshot of customizations & extra prices
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_order_items_order_id ON public.order_items(order_id);

-- =============================================================================
-- 13. COUPON REDEMPTIONS
-- =============================================================================
CREATE TABLE public.coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  discount_amount NUMERIC(10, 2) NOT NULL CHECK (discount_amount >= 0),
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(coupon_id, order_id)
);

CREATE INDEX idx_coupon_redemptions_user ON public.coupon_redemptions(coupon_id, user_id);

-- =============================================================================
-- 14. ORDER TRACKING & AUDIT EVENTS
-- =============================================================================
CREATE TABLE public.order_tracking_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status order_status NOT NULL,
  title VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  coordinates GEOGRAPHY(POINT, 4326),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tracking_events_order_id ON public.order_tracking_events(order_id);

-- =============================================================================
-- 15. PAYMENTS AUDIT TABLE
-- =============================================================================
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount NUMERIC(10, 2) NOT NULL,
  currency VARCHAR(5) NOT NULL DEFAULT 'INR',
  status payment_status NOT NULL,
  gateway payment_gateway NOT NULL DEFAULT 'razorpay',
  razorpay_order_id VARCHAR(100),
  razorpay_payment_id VARCHAR(100),
  razorpay_signature VARCHAR(255),
  raw_payload JSONB,
  error_code VARCHAR(100),
  error_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_order ON public.payments(order_id);
CREATE INDEX idx_payments_razorpay_id ON public.payments(razorpay_payment_id);
```

---

## 3. Row Level Security (RLS) Policies

All tables have RLS enabled by default to ensure multi-tenant security:

```sql
-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kitchen_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customization_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customization_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_tracking_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- PROFILES RLS
-- =============================================================================
CREATE POLICY "Public profiles can be viewed by anyone"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- =============================================================================
-- ADDRESSES RLS
-- =============================================================================
CREATE POLICY "Users can manage own addresses"
  ON public.addresses FOR ALL
  USING (auth.uid() = user_id);

-- =============================================================================
-- RESTAURANTS & MENUS (Public Read)
-- =============================================================================
CREATE POLICY "Anyone can view active restaurants"
  ON public.restaurants FOR SELECT
  USING (is_active = true OR auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Anyone can view active categories"
  ON public.categories FOR SELECT
  USING (is_active = true);

CREATE POLICY "Anyone can view available menu items"
  ON public.menu_items FOR SELECT
  USING (is_available = true OR auth.jwt() ->> 'role' IN ('admin', 'kitchen_staff', 'restaurant_owner'));

CREATE POLICY "Anyone can view customization options"
  ON public.customization_options FOR SELECT
  USING (is_available = true);

-- Kitchen Staff / Owners can update their menu item stock
CREATE POLICY "Kitchen staff can update their restaurant dishes"
  ON public.menu_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.kitchen_staff
      WHERE kitchen_staff.restaurant_id = menu_items.restaurant_id
        AND kitchen_staff.user_id = auth.uid()
    )
  );

-- =============================================================================
-- ORDERS RLS
-- =============================================================================
-- Customers can read their own orders
CREATE POLICY "Customers can view own orders"
  ON public.orders FOR SELECT
  USING (auth.uid() = user_id);

-- Kitchen staff can view orders assigned to their kitchen
CREATE POLICY "Kitchen staff can view assigned kitchen orders"
  ON public.orders FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.kitchen_staff
      WHERE kitchen_staff.restaurant_id = orders.restaurant_id
        AND kitchen_staff.user_id = auth.uid()
    )
  );

-- Kitchen staff can update status of assigned kitchen orders
CREATE POLICY "Kitchen staff can update order status"
  ON public.orders FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.kitchen_staff
      WHERE kitchen_staff.restaurant_id = orders.restaurant_id
        AND kitchen_staff.user_id = auth.uid()
    )
  );

-- Delivery partners can view orders assigned to them
CREATE POLICY "Delivery partners can view assigned orders"
  ON public.orders FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.delivery_partners
      WHERE delivery_partners.id = orders.delivery_partner_id
        AND delivery_partners.user_id = auth.uid()
    )
  );

-- Super admin can view and manage all orders
CREATE POLICY "Admins have full order access"
  ON public.orders FOR ALL
  USING (auth.jwt() ->> 'role' = 'admin');

-- =============================================================================
-- ORDER ITEMS RLS
-- =============================================================================
CREATE POLICY "Users can view order items for accessible orders"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
        AND (
          orders.user_id = auth.uid()
          OR orders.delivery_partner_id IN (SELECT id FROM public.delivery_partners WHERE user_id = auth.uid())
          OR orders.restaurant_id IN (SELECT restaurant_id FROM public.kitchen_staff WHERE user_id = auth.uid())
          OR auth.jwt() ->> 'role' = 'admin'
        )
    )
  );

-- =============================================================================
-- TRACKING EVENTS RLS
-- =============================================================================
CREATE POLICY "Tracking events viewable by order participants"
  ON public.order_tracking_events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_tracking_events.order_id
        AND (
          orders.user_id = auth.uid()
          OR orders.delivery_partner_id IN (SELECT id FROM public.delivery_partners WHERE user_id = auth.uid())
          OR orders.restaurant_id IN (SELECT restaurant_id FROM public.kitchen_staff WHERE user_id = auth.uid())
          OR auth.jwt() ->> 'role' = 'admin'
        )
    )
  );
```
