-- =============================================================================
-- FASOO PRODUCTION INITIAL SEED DATA
-- Description: Seeds Categories, Restaurants, Menus, Options, and Coupons
-- =============================================================================

-- 1. SEED CATEGORIES
INSERT INTO public.categories (slug, name, image_url, count_label, sort_order) VALUES
  ('cat-pizza', 'Pizza', '/assets/food-pizza-clean.png', '42 Places', 1),
  ('cat-indian', 'Indian', '/assets/food-indian-clean.png', '89 Places', 2),
  ('cat-burgers', 'Burgers', '/assets/food-burger-clean.png', '34 Places', 3),
  ('cat-healthy', 'Healthy', '/assets/food-healthy-clean.png', '28 Places', 4),
  ('cat-dessert', 'Dessert', '/assets/food-dessert-clean.png', '50 Places', 5),
  ('cat-pasta', 'Pasta', '/assets/hero-dish-clean.png', '36 Places', 6),
  ('cat-biryani', 'Biryani', '/assets/food-biryani-clean.png', '52 Places', 7),
  ('cat-cold-drinks', 'Cold Drinks', '/assets/food-colddrinks-clean.png', '44 Places', 8)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  image_url = EXCLUDED.image_url,
  count_label = EXCLUDED.count_label;

-- 2. SEED RESTAURANTS
INSERT INTO public.restaurants (slug, name, tagline, cuisine_types, rating, rating_count_text, timing_text, pickup_timing_text, delivery_fee_text, is_pure_veg, banner_image, address_text, city) VALUES
  ('nori-noodles', 'Nori & Noodles', 'Artisanal Hand-Pulled Ramen & Wok Bowls', ARRAY['Asian', 'Ramen', 'Pan-Asian'], 4.6, '3K+', '25–35 min', '15–20 min', '₹0 delivery', true, '/assets/card-nori-full.png', 'Pali Hill, Bandra West', 'Mumbai'),
  ('si-nonnas', 'Si Nonna''s', '48-Hour Fermented Neapolitan Sourdough Pizzas', ARRAY['Pizza', 'Italian', 'Wood-Fired'], 4.7, '2K+', '30–40 min', '20–25 min', '₹0 delivery', true, '/assets/card-sinonna-full.png', 'Hill Road, Bandra West', 'Mumbai'),
  ('curry-leaf', 'Curry Leaf & Co.', 'Slow-Simmered Royal Indian Curries & Charred Naans', ARRAY['Indian', 'Curry', 'North Indian'], 4.8, '4K+', '20–30 min', '10–15 min', '₹0 delivery', true, '/assets/food-indian-clean.png', 'Linking Road, Bandra West', 'Mumbai'),
  ('smash-patty', 'The Smash House', 'Crispy Double-Smashed Gourmet Truffle Burgers', ARRAY['Burgers', 'American', 'Fast Food'], 4.5, '1.8K+', '25–35 min', '15–20 min', '₹0 delivery', false, '/assets/food-burger-clean.png', 'Carter Road, Bandra West', 'Mumbai'),
  ('green-bowl', 'Green Theory Salads', 'Organic Superfood Bowls, Quinoa & Cold-Pressed Dressings', ARRAY['Healthy', 'Salads', 'Bowls'], 4.7, '950+', '20–25 min', '10–15 min', '₹0 delivery', true, '/assets/food-healthy-clean.png', 'Turner Road, Bandra West', 'Mumbai'),
  ('sweet-symphony', 'Sweet Symphony Patisserie', 'French Gourmet Cheesecakes, Tarts & Pastries', ARRAY['Dessert', 'Bakery', 'Cakes'], 4.9, '5K+', '15–25 min', '10–15 min', '₹0 delivery', true, '/assets/food-dessert-clean.png', 'Perry Cross Road, Bandra West', 'Mumbai'),
  ('pasta-perfetto', 'Pasta Perfetto', 'Handcrafted Bronze-Cut Italian Pastas in Rich Sauces', ARRAY['Pasta', 'Italian', 'Gourmet'], 4.8, '2.4K+', '25–35 min', '15–20 min', '₹0 delivery', true, '/assets/hero-dish-clean.png', 'Waterfield Road, Bandra West', 'Mumbai'),
  ('biryani-house', 'Royal Biryani House', 'Dum-Cooked Fragrant Basmati with Saffron & Royal Spices', ARRAY['Biryani', 'Mughlai', 'Hyderabadi'], 4.9, '6K+', '25–35 min', '15–20 min', '₹0 delivery', true, '/assets/food-biryani-clean.png', 'Bandra Gymkhana Lane', 'Mumbai'),
  ('cold-drinks-bar', 'The Chilled Drink Bar', 'Freshly Brewed Botanical Iced Teas, Kombuchas & Coolers', ARRAY['Beverages', 'Cold Drinks', 'Mocktails'], 4.6, '1.2K+', '15–20 min', '10–15 min', '₹0 delivery', true, '/assets/food-colddrinks-clean.png', 'Bandra West Promenade', 'Mumbai')
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  tagline = EXCLUDED.tagline,
  banner_image = EXCLUDED.banner_image;

-- 3. SEED MENU ITEMS FOR SI NONNA'S
WITH r AS (SELECT id FROM public.restaurants WHERE slug = 'si-nonnas' LIMIT 1),
     c AS (SELECT id FROM public.categories WHERE slug = 'cat-pizza' LIMIT 1)
INSERT INTO public.menu_items (restaurant_id, category_id, slug, name, dish_title, description, price, original_price, image_url, is_veg, has_egg, is_bestseller, tag_label, ingredients)
VALUES
  ((SELECT id FROM r), (SELECT id FROM c), 'si-nonnas-margherita', 'Neapolitan Wood-Fired Margherita Pizza', 'Neapolitan Wood-Fired Margherita Pizza', '48-hour fermented sourdough crust baked in a 450°C stone oven, topped with San Marzano tomato coulis, fresh fior di latte, and basil leaves.', 380, 480, '/assets/food-pizza-clean.png', true, false, true, 'Bestseller', ARRAY['48h fermented sourdough', 'San Marzano D.O.P. tomatoes', 'Fior di latte mozzarella', 'Cold-pressed olive oil', 'Organic basil']),
  ((SELECT id FROM r), (SELECT id FROM c), 'si-nonnas-focaccia', 'Garlic Herb Sourdough Focaccia', 'Garlic Herb Sourdough Focaccia', 'Slow-proofed artisan focaccia blistered with roasted whole garlic cloves, rosemary, sea salt, and extra virgin olive oil.', 145, 180, '/assets/dish-pizza-round.png', true, false, false, 'Chef Recommendation', ARRAY['Organic wheat flour', 'Confit garlic', 'Rosemary', 'Sea salt', 'Extra virgin olive oil']);

-- 4. SEED MENU ITEMS FOR NORI & NOODLES
WITH r AS (SELECT id FROM public.restaurants WHERE slug = 'nori-noodles' LIMIT 1),
     c AS (SELECT id FROM public.categories WHERE slug = 'cat-pasta' LIMIT 1)
INSERT INTO public.menu_items (restaurant_id, category_id, slug, name, dish_title, description, price, original_price, image_url, is_veg, has_egg, is_bestseller, tag_label, ingredients)
VALUES
  ((SELECT id FROM r), (SELECT id FROM c), 'nori-noodles-wok', 'Signature Wok Tossed Asian Noodles', 'Signature Wok Tossed Asian Noodles', 'Hand-pulled artisanal ramen tossed in savory umami sesame glaze, charred scallions, crisp bell peppers, and roasted nori flakes.', 260, 320, '/assets/dish-nori-clean.png', true, false, true, 'Popular near you', ARRAY['Fresh hand-pulled noodles', 'Toasted sesame oil', 'Crisp bok choy', 'Roasted nori sheets', 'Garlic chili crisp']);

-- 5. SEED COUPONS
INSERT INTO public.coupons (code, title, description, discount_type, discount_value, min_order_amount, max_discount_amount, valid_from, valid_until, is_active) VALUES
  ('FIRST20', 'First Order Special: 20% OFF', 'Get flat 20% discount on your order (up to ₹150 off)', 'percent', 20.00, 0.00, 150.00, NOW() - INTERVAL '1 day', NOW() + INTERVAL '365 days', true),
  ('FREEDEL', 'Free Delivery on ₹399+', 'Save ₹35 delivery partner fee on orders above ₹399', 'free_delivery', 35.00, 399.00, NULL, NOW() - INTERVAL '1 day', NOW() + INTERVAL '365 days', true),
  ('DINNER40', 'Dinner Feast: 40% OFF', 'Save 40% on dinner orders above ₹499 (up to ₹250)', 'percent', 40.00, 499.00, 250.00, NOW() - INTERVAL '1 day', NOW() + INTERVAL '365 days', true),
  ('FASOO100', 'Flat ₹100 Instant Discount', 'Flat ₹100 off on gourmet orders above ₹599', 'flat', 100.00, 599.00, 100.00, NOW() - INTERVAL '1 day', NOW() + INTERVAL '365 days', true)
ON CONFLICT (code) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  discount_value = EXCLUDED.discount_value,
  min_order_amount = EXCLUDED.min_order_amount,
  max_discount_amount = EXCLUDED.max_discount_amount,
  is_active = true;

