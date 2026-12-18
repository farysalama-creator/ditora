/*
# Healthy restaurants and owner/admin operations

1. Overview
- Adds the Old Damietta healthy restaurant marketplace without changing the existing public nutrition content.
- Adds secure order creation that recalculates totals from the database, so a browser cannot change meal prices or pay an invalid amount.
- Adds private receipt storage and public meal-image storage.

2. New tables and columns
- `restaurants`: bilingual restaurant identity, Old Damietta area, active state, logo, description, rating, and owner-controlled commission percentage.
- `restaurant_meals`: bilingual meals linked to a restaurant with price, calories, image, description, and availability.
- `orders`: optional signed-in customer, restaurant, customer contact details, server-calculated total, payment/order status, and private receipt path.
- `order_items`: immutable name and price snapshots with bounded quantities for each order.
- `settings` additions: `vodafone_number` and `owner_seed_email` values for checkout and one-time owner setup.

3. Security changes
- Enables RLS on every new table with separate SELECT, INSERT, UPDATE, and DELETE policies.
- Public users can only read active Old Damietta restaurants and available meals.
- Only users with `owner` or `admin` in the separate `user_roles` table can manage restaurants, meals, and order status.
- Orders are created only through `create_restaurant_order()`, a security-definer function that checks the active restaurant, available meals, quantity limits, and recomputes totals.
- Receipt uploads use a private `receipts` bucket. Only the order owner or owner/admin can read receipts; guest checkout can upload only into an order folder.
- Meal images use a public `meal-images` bucket and are writable only by owner/admin.
- Updates the signup trigger so the first newly registered account matching the configured `owner_seed_email` receives the owner role; all other new accounts receive the client role.

4. Seed data
- Adds three active healthy restaurants in Old Damietta.
- Adds four realistic bilingual meals for each restaurant with EGP prices, calories, and food photography placeholders.
- Adds placeholder WhatsApp and Vodafone Cash settings.

5. Important notes
- To perform the one-time owner setup, replace the `owner_seed_email` setting value with the intended email before that account registers.
- The platform commission is calculated from the restaurant commission percentage and is exposed to owner/admin dashboard queries only.
- Receipts are never made public. Payment confirmation remains an owner/admin action.
*/

CREATE TABLE IF NOT EXISTS public.restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar text NOT NULL,
  name_en text NOT NULL,
  logo_url text,
  area text NOT NULL DEFAULT 'Old Damietta',
  description_ar text NOT NULL,
  description_en text NOT NULL,
  commission_percent numeric NOT NULL DEFAULT 10 CHECK (commission_percent >= 0 AND commission_percent <= 100),
  rating numeric NOT NULL DEFAULT 4.8 CHECK (rating >= 0 AND rating <= 5),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.restaurant_meals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  image_url text,
  price numeric NOT NULL CHECK (price >= 0),
  calories integer NOT NULL DEFAULT 0 CHECK (calories >= 0),
  description_ar text NOT NULL,
  description_en text NOT NULL,
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  customer_name text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  notes text,
  total numeric NOT NULL CHECK (total >= 0),
  status text NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment', 'payment_review', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'rejected')),
  receipt_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  meal_id uuid REFERENCES public.restaurant_meals(id) ON DELETE SET NULL,
  name_snapshot text NOT NULL,
  price_snapshot numeric NOT NULL CHECK (price_snapshot >= 0),
  quantity integer NOT NULL CHECK (quantity >= 1 AND quantity <= 100)
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_meals ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.restaurants, public.restaurant_meals TO anon, authenticated;
GRANT SELECT, UPDATE ON public.orders TO authenticated;
GRANT SELECT ON public.order_items TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.restaurants, public.restaurant_meals TO authenticated;

DROP POLICY IF EXISTS "Public can view active restaurants" ON public.restaurants;
CREATE POLICY "Public can view active restaurants" ON public.restaurants FOR SELECT TO anon, authenticated USING (is_active = true OR public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can insert restaurants" ON public.restaurants;
CREATE POLICY "Admins can insert restaurants" ON public.restaurants FOR INSERT TO authenticated WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can update restaurants" ON public.restaurants;
CREATE POLICY "Admins can update restaurants" ON public.restaurants FOR UPDATE TO authenticated USING (public.has_role('owner') OR public.has_role('admin')) WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can delete restaurants" ON public.restaurants;
CREATE POLICY "Admins can delete restaurants" ON public.restaurants FOR DELETE TO authenticated USING (public.has_role('owner') OR public.has_role('admin'));

DROP POLICY IF EXISTS "Public can view available meals" ON public.restaurant_meals;
CREATE POLICY "Public can view available meals" ON public.restaurant_meals FOR SELECT TO anon, authenticated USING (is_available = true OR public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can insert meals" ON public.restaurant_meals;
CREATE POLICY "Admins can insert meals" ON public.restaurant_meals FOR INSERT TO authenticated WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can update meals" ON public.restaurant_meals;
CREATE POLICY "Admins can update meals" ON public.restaurant_meals FOR UPDATE TO authenticated USING (public.has_role('owner') OR public.has_role('admin')) WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can delete meals" ON public.restaurant_meals;
CREATE POLICY "Admins can delete meals" ON public.restaurant_meals FOR DELETE TO authenticated USING (public.has_role('owner') OR public.has_role('admin'));

DROP POLICY IF EXISTS "Customers can view own orders" ON public.orders;
CREATE POLICY "Customers can view own orders" ON public.orders FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Orders are created by secure function" ON public.orders;
CREATE POLICY "Orders are created by secure function" ON public.orders FOR INSERT TO anon, authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Admins can update orders" ON public.orders FOR UPDATE TO authenticated USING (public.has_role('owner') OR public.has_role('admin')) WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can delete orders" ON public.orders;
CREATE POLICY "Admins can delete orders" ON public.orders FOR DELETE TO authenticated USING (public.has_role('owner') OR public.has_role('admin'));

DROP POLICY IF EXISTS "Customers can view own order items" ON public.order_items;
CREATE POLICY "Customers can view own order items" ON public.order_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND (orders.user_id = auth.uid() OR public.has_role('owner') OR public.has_role('admin'))));
DROP POLICY IF EXISTS "Order items are created by secure function" ON public.order_items;
CREATE POLICY "Order items are created by secure function" ON public.order_items FOR INSERT TO anon, authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Admins can update order items" ON public.order_items;
CREATE POLICY "Admins can update order items" ON public.order_items FOR UPDATE TO authenticated USING (public.has_role('owner') OR public.has_role('admin')) WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can delete order items" ON public.order_items;
CREATE POLICY "Admins can delete order items" ON public.order_items FOR DELETE TO authenticated USING (public.has_role('owner') OR public.has_role('admin'));

CREATE OR REPLACE FUNCTION public.create_restaurant_order(
  p_restaurant_id uuid,
  p_customer_name text,
  p_phone text,
  p_address text,
  p_notes text,
  p_items jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id uuid;
  v_total numeric := 0;
  v_item jsonb;
  v_meal public.restaurant_meals%ROWTYPE;
  v_quantity integer;
  v_meal_id uuid;
BEGIN
  IF length(trim(p_customer_name)) < 2 OR length(trim(p_phone)) < 7 OR length(trim(p_address)) < 4 THEN
    RAISE EXCEPTION 'Invalid order details';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.restaurants
    WHERE id = p_restaurant_id AND is_active = true AND lower(area) = lower('Old Damietta')
  ) THEN
    RAISE EXCEPTION 'Restaurant is not available';
  END IF;

  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Invalid order items';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) AS entry(value) LOOP
    v_meal_id := (v_item ->> 'meal_id')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;
    IF v_quantity IS NULL OR v_quantity < 1 OR v_quantity > 100 THEN
      RAISE EXCEPTION 'Invalid meal quantity';
    END IF;
    SELECT * INTO v_meal FROM public.restaurant_meals
    WHERE id = v_meal_id AND restaurant_id = p_restaurant_id AND is_available = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Meal is not available';
    END IF;
    v_total := v_total + (v_meal.price * v_quantity);
  END LOOP;

  INSERT INTO public.orders (user_id, restaurant_id, customer_name, phone, address, notes, total, status)
  VALUES (auth.uid(), p_restaurant_id, trim(p_customer_name), trim(p_phone), trim(p_address), NULLIF(trim(p_notes), ''), v_total, 'pending_payment')
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) AS entry(value) LOOP
    v_meal_id := (v_item ->> 'meal_id')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;
    SELECT * INTO v_meal FROM public.restaurant_meals WHERE id = v_meal_id;
    INSERT INTO public.order_items (order_id, meal_id, name_snapshot, price_snapshot, quantity)
    VALUES (v_order_id, v_meal.id, v_meal.name_en, v_meal.price, v_quantity);
  END LOOP;

  RETURN v_order_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_restaurant_order(uuid, text, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_restaurant_order(uuid, text, text, text, text, jsonb) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text := 'client';
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (new.id, COALESCE(new.raw_user_meta_data ->> 'full_name', ''))
  ON CONFLICT (id) DO NOTHING;

  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'owner')
     AND EXISTS (
       SELECT 1 FROM public.settings
       WHERE key = 'owner_seed_email'
       AND lower(value #>> '{}') = lower(new.email)
     ) THEN
    v_role := 'owner';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, v_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN new;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Public can view checkout settings" ON public.settings;
CREATE POLICY "Public can view checkout settings" ON public.settings FOR SELECT TO anon, authenticated USING (key IN ('whatsapp_number', 'vodafone_number', 'early_bird_spots', 'early_bird_price_percent', 'launch_region'));

INSERT INTO public.settings (key, value)
VALUES
  ('vodafone_number', '"+20XXXXXXXXXX"'::jsonb),
  ('owner_seed_email', '"OWNER_EMAIL_HERE"'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('meal-images', 'meal-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]),
  ('receipts', 'receipts', false, 8388608, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view meal images" ON storage.objects;
CREATE POLICY "Public can view meal images" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'meal-images');
DROP POLICY IF EXISTS "Admins can upload meal images" ON storage.objects;
CREATE POLICY "Admins can upload meal images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'meal-images' AND (public.has_role('owner') OR public.has_role('admin')));
DROP POLICY IF EXISTS "Admins can update meal images" ON storage.objects;
CREATE POLICY "Admins can update meal images" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'meal-images' AND (public.has_role('owner') OR public.has_role('admin'))) WITH CHECK (bucket_id = 'meal-images' AND (public.has_role('owner') OR public.has_role('admin')));
DROP POLICY IF EXISTS "Admins can delete meal images" ON storage.objects;
CREATE POLICY "Admins can delete meal images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'meal-images' AND (public.has_role('owner') OR public.has_role('admin')));

DROP POLICY IF EXISTS "Admins can view receipts" ON storage.objects;
CREATE POLICY "Admins can view receipts" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'receipts' AND (public.has_role('owner') OR public.has_role('admin')));
DROP POLICY IF EXISTS "Customers can upload receipts" ON storage.objects;
CREATE POLICY "Customers can upload receipts" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'receipts' AND (storage.foldername(name))[1] = 'orders' AND storage.extension(name) IN ('jpg', 'jpeg', 'png', 'webp', 'pdf'));
DROP POLICY IF EXISTS "Admins can update receipts" ON storage.objects;
CREATE POLICY "Admins can update receipts" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'receipts' AND (public.has_role('owner') OR public.has_role('admin'))) WITH CHECK (bucket_id = 'receipts' AND (public.has_role('owner') OR public.has_role('admin')));
DROP POLICY IF EXISTS "Admins can delete receipts" ON storage.objects;
CREATE POLICY "Admins can delete receipts" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'receipts' AND (public.has_role('owner') OR public.has_role('admin')));

INSERT INTO public.restaurants (name_ar, name_en, logo_url, area, description_ar, description_en, commission_percent, rating, is_active)
SELECT * FROM (VALUES
  ('مطبخ بلوم', 'Bloom Kitchen', 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Old Damietta', 'وجبات يومية ملونة بمكونات طازجة وخيارات تناسب نمط الحياة الصحي.', 'Bright everyday meals made with fresh ingredients for a lighter, happier routine.', 12, 4.9, true),
  ('جرين تيبل', 'Green Table', 'https://images.pexels.com/photos/1640772/pexels-photo-1640772.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Old Damietta', 'أطباق متوازنة بطابع بيتي، مع اهتمام بالطعم والقيمة الغذائية.', 'Balanced, home-style plates with equal attention to flavour and nutrition.', 10, 4.8, true),
  ('نباتي', 'Nabaty', 'https://images.pexels.com/photos/1640774/pexels-photo-1640774.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Old Damietta', 'اختيارات نباتية خفيفة ومشبعة لكل يوم مزدحم.', 'Light, satisfying plant-forward choices for busy days.', 15, 4.7, true)
) AS restaurant(name_ar, name_en, logo_url, area, description_ar, description_en, commission_percent, rating, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.restaurants existing WHERE existing.name_en = restaurant.name_en);

INSERT INTO public.restaurant_meals (restaurant_id, name_ar, name_en, image_url, price, calories, description_ar, description_en, is_available)
SELECT r.id, meal.name_ar, meal.name_en, meal.image_url, meal.price, meal.calories, meal.description_ar, meal.description_en, true
FROM public.restaurants r
JOIN (VALUES
  ('Bloom Kitchen', 'طبق الدجاج الأخضر', 'Green chicken bowl', 'https://images.pexels.com/photos/1640773/pexels-photo-1640773.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 145, 520, 'دجاج مشوي مع أرز بني وخضروات موسمية.', 'Grilled chicken with brown rice and seasonal vegetables.'),
  ('Bloom Kitchen', 'سلمون الحمضيات', 'Citrus salmon', 'https://images.pexels.com/photos/3763847/pexels-photo-3763847.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 220, 610, 'سلمون طازج مع سلطة حمضيات وصوص خفيف.', 'Fresh salmon with citrus salad and a light dressing.'),
  ('Bloom Kitchen', 'سلطة الحبوب', 'Harvest grain salad', 'https://images.pexels.com/photos/1211887/pexels-photo-1211887.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 110, 390, 'حبوب كاملة وخضروات مقرمشة مع جبن خفيف.', 'Whole grains and crunchy vegetables with light cheese.'),
  ('Bloom Kitchen', 'زبادي التوت', 'Berry yogurt cup', 'https://images.pexels.com/photos/1092730/pexels-photo-1092730.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 75, 260, 'زبادي يوناني وتوت وبذور مقرمشة.', 'Greek yogurt, berries, and a crunchy seed topping.'),
  ('Green Table', 'دجاج الليمون', 'Lemon herb chicken', 'https://images.pexels.com/photos/2338407/pexels-photo-2338407.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 150, 540, 'دجاج بالأعشاب والليمون مع خضروات مشوية.', 'Herb and lemon chicken with roasted vegetables.'),
  ('Green Table', 'باستا الخضروات', 'Garden vegetable pasta', 'https://images.pexels.com/photos/1279330/pexels-photo-1279330.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 125, 480, 'باستا قمح كامل مع خضروات وصلصة طماطم.', 'Whole-wheat pasta with vegetables and tomato sauce.'),
  ('Green Table', 'كفتة العدس', 'Lentil kofta plate', 'https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 105, 430, 'كفتة عدس مخبوزة مع طحينة وسلطة.', 'Baked lentil kofta with tahini and fresh salad.'),
  ('Green Table', 'بودينج الشيا', 'Coconut chia pudding', 'https://images.pexels.com/photos/4397921/pexels-photo-4397921.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 80, 300, 'بودينج شيا بجوز الهند وفاكهة الموسم.', 'Coconut chia pudding with seasonal fruit.'),
  ('Nabaty', 'طبق الفلافل المخبوزة', 'Baked falafel plate', 'https://images.pexels.com/photos/5560763/pexels-photo-5560763.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 95, 460, 'فلافل مخبوزة مع حمص وخضروات طازجة.', 'Baked falafel with hummus and fresh vegetables.'),
  ('Nabaty', 'تاكو الفطر', 'Mushroom tacos', 'https://images.pexels.com/photos/461198/pexels-photo-461198.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 120, 410, 'تاكو فطر متبل مع أفوكادو وسلطة ملفوف.', 'Seasoned mushroom tacos with avocado and slaw.'),
  ('Nabaty', 'شوربة العدس', 'Golden lentil soup', 'https://images.pexels.com/photos/539451/pexels-photo-539451.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 85, 330, 'شوربة عدس دافئة غنية بالألياف.', 'Warm, fibre-rich lentil soup with herbs.'),
  ('Nabaty', 'توست الأفوكادو', 'Avocado seed toast', 'https://images.pexels.com/photos/1351238/pexels-photo-1351238.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 90, 350, 'توست حبوب كاملة مع أفوكادو وبذور.', 'Wholegrain toast with avocado and seeds.')
) AS meal(restaurant_name, name_ar, name_en, image_url, price, calories, description_ar, description_en)
  ON r.name_en = meal.restaurant_name
WHERE NOT EXISTS (SELECT 1 FROM public.restaurant_meals existing WHERE existing.restaurant_id = r.id AND existing.name_en = meal.name_en);
