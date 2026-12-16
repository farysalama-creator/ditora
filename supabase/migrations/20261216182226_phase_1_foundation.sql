/*
# Phase 1 foundation for DITORA

1. Overview
- Creates the shared public content and authenticated profile foundation for DITORA, an online nutrition doctor platform serving Old Damietta first.
- Adds a safe role system separate from profiles and a security-definer role lookup helper for future protected dashboards.

2. New tables and columns
- `regions`: launch regions and future expansion areas (`name_en`, `name_ar`, `active`).
- `profiles`: user details linked one-to-one with Supabase Auth (`full_name`, `phone`, `age`, `gender`, `height_cm`, `weight_kg`, `goal`, `area`, `avatar_url`).
- `user_roles`: roles kept separate from profile data (`user_id`, `role`).
- `doctors`: public nutrition professional profiles and booking metadata.
- `certificates`: doctor certificates with verification labels.
- `recipe_categories`: bilingual recipe categories.
- `recipes`: bilingual educational recipe previews with nutrition facts and imagery.
- `testimonials`: bilingual public social proof content.
- `settings`: public launch configuration such as WhatsApp and early-bird offer values.

3. Seed data
- Adds Old Damietta as the active launch region.
- Adds three bilingual demo doctors, verified certificates, recipe categories, recipe cards, testimonials, WhatsApp placeholder, and first-five early-bird settings.

4. Security changes
- Enables row-level security on every new table.
- Public read access is limited to intentionally public launch content.
- Profile reads and writes are scoped to the signed-in user.
- Role writes are owner-only through `has_role()`; users can read their own role.
- Doctor and content management writes are owner/admin-only, with doctors able to update their own professional record.
- Adds a signup trigger that creates a profile and default `client` role without storing authorization data on the profile.

5. Important notes
- No passwords or user accounts are seeded.
- The owner role can be assigned later through an owner-only settings flow.
- The Vodafone Cash number is intentionally not included in public settings yet; payment configuration belongs to Phase 2.
*/

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en text NOT NULL,
  name_ar text NOT NULL,
  governorate_en text NOT NULL DEFAULT 'Damietta',
  governorate_ar text NOT NULL DEFAULT 'دمياط',
  active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  age integer,
  gender text,
  height_cm numeric,
  weight_kg numeric,
  goal text,
  area text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'doctor', 'client', 'restaurant')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE TABLE IF NOT EXISTS public.doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name_en text NOT NULL,
  name_ar text NOT NULL,
  specialty_en text NOT NULL,
  specialty_ar text NOT NULL,
  bio_en text NOT NULL,
  bio_ar text NOT NULL,
  years_experience integer NOT NULL DEFAULT 0,
  price_egp numeric NOT NULL DEFAULT 0,
  rating numeric NOT NULL DEFAULT 5.0 CHECK (rating >= 0 AND rating <= 5),
  review_count integer NOT NULL DEFAULT 0,
  photo_url text,
  whatsapp text,
  available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  title_en text NOT NULL,
  title_ar text NOT NULL,
  issuer_en text,
  issuer_ar text,
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recipe_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en text NOT NULL,
  name_ar text NOT NULL,
  slug text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.recipe_categories(id) ON DELETE SET NULL,
  title_en text NOT NULL,
  title_ar text NOT NULL,
  description_en text NOT NULL,
  description_ar text NOT NULL,
  calories integer NOT NULL DEFAULT 0,
  protein_g numeric NOT NULL DEFAULT 0,
  fiber_g numeric NOT NULL DEFAULT 0,
  prep_minutes integer NOT NULL DEFAULT 0,
  image_url text,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en text NOT NULL,
  name_ar text NOT NULL,
  quote_en text NOT NULL,
  quote_ar text NOT NULL,
  result_en text,
  result_ar text,
  rating integer NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.has_role(required_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = required_role
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (new.id, COALESCE(new.raw_user_meta_data ->> 'full_name', ''))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'client')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.has_role(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.regions, public.doctors, public.certificates, public.recipe_categories, public.recipes, public.testimonials, public.settings TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles, public.regions, public.doctors, public.certificates, public.recipe_categories, public.recipes, public.testimonials, public.settings TO authenticated;

DROP POLICY IF EXISTS "Public can view active regions" ON public.regions;
CREATE POLICY "Public can view active regions" ON public.regions FOR SELECT TO anon, authenticated USING (active = true OR public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Owners can insert regions" ON public.regions;
CREATE POLICY "Owners can insert regions" ON public.regions FOR INSERT TO authenticated WITH CHECK (public.has_role('owner'));
DROP POLICY IF EXISTS "Owners can update regions" ON public.regions;
CREATE POLICY "Owners can update regions" ON public.regions FOR UPDATE TO authenticated USING (public.has_role('owner')) WITH CHECK (public.has_role('owner'));
DROP POLICY IF EXISTS "Owners can delete regions" ON public.regions;
CREATE POLICY "Owners can delete regions" ON public.regions FOR DELETE TO authenticated USING (public.has_role('owner'));

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id OR public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id OR public.has_role('owner') OR public.has_role('admin')) WITH CHECK (auth.uid() = id OR public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Users can delete own profile" ON public.profiles;
CREATE POLICY "Users can delete own profile" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = id OR public.has_role('owner'));

DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Owners can insert roles" ON public.user_roles;
CREATE POLICY "Owners can insert roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (public.has_role('owner'));
DROP POLICY IF EXISTS "Owners can update roles" ON public.user_roles;
CREATE POLICY "Owners can update roles" ON public.user_roles FOR UPDATE TO authenticated USING (public.has_role('owner')) WITH CHECK (public.has_role('owner'));
DROP POLICY IF EXISTS "Owners can delete roles" ON public.user_roles;
CREATE POLICY "Owners can delete roles" ON public.user_roles FOR DELETE TO authenticated USING (public.has_role('owner'));

DROP POLICY IF EXISTS "Public can view available doctors" ON public.doctors;
CREATE POLICY "Public can view available doctors" ON public.doctors FOR SELECT TO anon, authenticated USING (available = true OR public.has_role('owner') OR public.has_role('admin') OR user_id = auth.uid());
DROP POLICY IF EXISTS "Admins can insert doctors" ON public.doctors;
CREATE POLICY "Admins can insert doctors" ON public.doctors FOR INSERT TO authenticated WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Doctors can update own doctor record" ON public.doctors;
CREATE POLICY "Doctors can update own doctor record" ON public.doctors FOR UPDATE TO authenticated USING (user_id = auth.uid() OR public.has_role('owner') OR public.has_role('admin')) WITH CHECK (user_id = auth.uid() OR public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can delete doctors" ON public.doctors;
CREATE POLICY "Admins can delete doctors" ON public.doctors FOR DELETE TO authenticated USING (public.has_role('owner') OR public.has_role('admin'));

DROP POLICY IF EXISTS "Public can view certificates" ON public.certificates;
CREATE POLICY "Public can view certificates" ON public.certificates FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admins can insert certificates" ON public.certificates;
CREATE POLICY "Admins can insert certificates" ON public.certificates FOR INSERT TO authenticated WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can update certificates" ON public.certificates;
CREATE POLICY "Admins can update certificates" ON public.certificates FOR UPDATE TO authenticated USING (public.has_role('owner') OR public.has_role('admin')) WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can delete certificates" ON public.certificates;
CREATE POLICY "Admins can delete certificates" ON public.certificates FOR DELETE TO authenticated USING (public.has_role('owner') OR public.has_role('admin'));

DROP POLICY IF EXISTS "Public can view recipe categories" ON public.recipe_categories;
CREATE POLICY "Public can view recipe categories" ON public.recipe_categories FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admins can insert recipe categories" ON public.recipe_categories;
CREATE POLICY "Admins can insert recipe categories" ON public.recipe_categories FOR INSERT TO authenticated WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can update recipe categories" ON public.recipe_categories;
CREATE POLICY "Admins can update recipe categories" ON public.recipe_categories FOR UPDATE TO authenticated USING (public.has_role('owner') OR public.has_role('admin')) WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can delete recipe categories" ON public.recipe_categories;
CREATE POLICY "Admins can delete recipe categories" ON public.recipe_categories FOR DELETE TO authenticated USING (public.has_role('owner') OR public.has_role('admin'));

DROP POLICY IF EXISTS "Public can view recipes" ON public.recipes;
CREATE POLICY "Public can view recipes" ON public.recipes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admins can insert recipes" ON public.recipes;
CREATE POLICY "Admins can insert recipes" ON public.recipes FOR INSERT TO authenticated WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can update recipes" ON public.recipes;
CREATE POLICY "Admins can update recipes" ON public.recipes FOR UPDATE TO authenticated USING (public.has_role('owner') OR public.has_role('admin')) WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can delete recipes" ON public.recipes;
CREATE POLICY "Admins can delete recipes" ON public.recipes FOR DELETE TO authenticated USING (public.has_role('owner') OR public.has_role('admin'));

DROP POLICY IF EXISTS "Public can view testimonials" ON public.testimonials;
CREATE POLICY "Public can view testimonials" ON public.testimonials FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admins can insert testimonials" ON public.testimonials;
CREATE POLICY "Admins can insert testimonials" ON public.testimonials FOR INSERT TO authenticated WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can update testimonials" ON public.testimonials;
CREATE POLICY "Admins can update testimonials" ON public.testimonials FOR UPDATE TO authenticated USING (public.has_role('owner') OR public.has_role('admin')) WITH CHECK (public.has_role('owner') OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admins can delete testimonials" ON public.testimonials;
CREATE POLICY "Admins can delete testimonials" ON public.testimonials FOR DELETE TO authenticated USING (public.has_role('owner') OR public.has_role('admin'));

DROP POLICY IF EXISTS "Public can view launch settings" ON public.settings;
CREATE POLICY "Public can view launch settings" ON public.settings FOR SELECT TO anon, authenticated USING (key IN ('whatsapp_number', 'early_bird_spots', 'early_bird_price_percent', 'launch_region'));
DROP POLICY IF EXISTS "Owners can insert settings" ON public.settings;
CREATE POLICY "Owners can insert settings" ON public.settings FOR INSERT TO authenticated WITH CHECK (public.has_role('owner'));
DROP POLICY IF EXISTS "Owners can update settings" ON public.settings;
CREATE POLICY "Owners can update settings" ON public.settings FOR UPDATE TO authenticated USING (public.has_role('owner')) WITH CHECK (public.has_role('owner'));
DROP POLICY IF EXISTS "Owners can delete settings" ON public.settings;
CREATE POLICY "Owners can delete settings" ON public.settings FOR DELETE TO authenticated USING (public.has_role('owner'));

INSERT INTO public.regions (name_en, name_ar, governorate_en, governorate_ar, active)
SELECT 'Old Damietta', 'دمياط القديمة', 'Damietta', 'دمياط', true
WHERE NOT EXISTS (SELECT 1 FROM public.regions WHERE name_en = 'Old Damietta');

INSERT INTO public.settings (key, value)
VALUES
  ('whatsapp_number', '"+20XXXXXXXXXX"'::jsonb),
  ('early_bird_spots', '5'::jsonb),
  ('early_bird_price_percent', '50'::jsonb),
  ('launch_region', '"Old Damietta"'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.doctors (name_en, name_ar, specialty_en, specialty_ar, bio_en, bio_ar, years_experience, price_egp, rating, review_count, photo_url, whatsapp)
SELECT * FROM (VALUES
  ('Dr. Sara El-Masry', 'د. سارة المصري', 'Clinical Nutrition', 'تغذية علاجية', 'A calm, practical approach to sustainable weight goals and everyday energy.', 'نهج عملي وهادئ للوصول إلى أهداف وزن مستدامة وطاقة أفضل كل يوم.', 9, 450, 4.9, 87, 'https://images.pexels.com/photos/20002955/pexels-photo-20002955.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', '+20XXXXXXXXXX'),
  ('Dr. Omar Hassan', 'د. عمر حسن', 'Lifestyle Nutrition', 'تغذية ونمط حياة', 'Evidence-led guidance for better routines, balanced meals, and long-term progress.', 'إرشادات مبنية على الدليل لعادات أفضل ووجبات متوازنة وتقدم طويل المدى.', 7, 350, 4.8, 64, 'https://images.pexels.com/photos/15319021/pexels-photo-15319021.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', '+20XXXXXXXXXX'),
  ('Dr. Mona Adel', 'د. منى عادل', 'Family Nutrition', 'تغذية الأسرة', 'Warm, family-friendly nutrition support for healthier homes and happier habits.', 'دعم غذائي دافئ يناسب الأسرة لبناء بيت أكثر صحة وعادات أسعد.', 11, 500, 5.0, 102, 'https://images.pexels.com/photos/7904457/pexels-photo-7904457.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', '+20XXXXXXXXXX')
) AS demo(name_en, name_ar, specialty_en, specialty_ar, bio_en, bio_ar, years_experience, price_egp, rating, review_count, photo_url, whatsapp)
WHERE NOT EXISTS (SELECT 1 FROM public.doctors WHERE name_en = demo.name_en);

INSERT INTO public.certificates (doctor_id, title_en, title_ar, issuer_en, issuer_ar, verified)
SELECT d.id, 'Clinical Nutrition Diploma', 'دبلومة التغذية العلاجية', 'Egyptian Nutrition Society', 'الجمعية المصرية للتغذية', true
FROM public.doctors d
WHERE d.name_en = 'Dr. Sara El-Masry'
  AND NOT EXISTS (SELECT 1 FROM public.certificates c WHERE c.doctor_id = d.id);
INSERT INTO public.certificates (doctor_id, title_en, title_ar, issuer_en, issuer_ar, verified)
SELECT d.id, 'Lifestyle Medicine Certificate', 'شهادة طب نمط الحياة', 'Nutrition Wellness Institute', 'معهد التغذية والعافية', true
FROM public.doctors d
WHERE d.name_en = 'Dr. Omar Hassan'
  AND NOT EXISTS (SELECT 1 FROM public.certificates c WHERE c.doctor_id = d.id);
INSERT INTO public.certificates (doctor_id, title_en, title_ar, issuer_en, issuer_ar, verified)
SELECT d.id, 'Family Health Nutrition', 'تغذية وصحة الأسرة', 'Arab Health Academy', 'الأكاديمية العربية للصحة', true
FROM public.doctors d
WHERE d.name_en = 'Dr. Mona Adel'
  AND NOT EXISTS (SELECT 1 FROM public.certificates c WHERE c.doctor_id = d.id);

INSERT INTO public.recipe_categories (name_en, name_ar, slug)
VALUES
  ('Balanced plates', 'أطباق متوازنة', 'balanced'),
  ('Weight goals', 'أهداف الوزن', 'weight-goals'),
  ('Quick & easy', 'سريع وسهل', 'quick')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.recipes (category_id, title_en, title_ar, description_en, description_ar, calories, protein_g, fiber_g, prep_minutes, image_url, featured)
SELECT rc.id, 'Green garden bowl', 'طبق الحديقة الأخضر', 'A bright bowl of grains, greens, and crunchy vegetables for a satisfying everyday meal.', 'طبق مشبع من الحبوب والخضروات الورقية والخضروات المقرمشة لوجبة يومية متوازنة.', 420, 18, 11, 20, 'https://images.pexels.com/photos/5966140/pexels-photo-5966140.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true
FROM public.recipe_categories rc WHERE rc.slug = 'balanced' AND NOT EXISTS (SELECT 1 FROM public.recipes WHERE title_en = 'Green garden bowl');
INSERT INTO public.recipes (category_id, title_en, title_ar, description_en, description_ar, calories, protein_g, fiber_g, prep_minutes, image_url, featured)
SELECT rc.id, 'Warm lentil table', 'عدس دافئ بالخضروات', 'Comforting lentils with herbs and seasonal vegetables, rich in fiber and plant protein.', 'عدس دافئ بالأعشاب والخضروات الموسمية، غني بالألياف والبروتين النباتي.', 360, 20, 14, 30, 'https://images.pexels.com/photos/13788766/pexels-photo-13788766.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true
FROM public.recipe_categories rc WHERE rc.slug = 'weight-goals' AND NOT EXISTS (SELECT 1 FROM public.recipes WHERE title_en = 'Warm lentil table');
INSERT INTO public.recipes (category_id, title_en, title_ar, description_en, description_ar, calories, protein_g, fiber_g, prep_minutes, image_url, featured)
SELECT rc.id, 'Citrus yogurt crunch', 'زبادي بالحمضيات والبذور', 'Creamy yogurt, citrus, and seeds for a quick breakfast or calm afternoon reset.', 'زبادي كريمي مع الحمضيات والبذور لفطور سريع أو استراحة خفيفة.', 280, 15, 6, 8, 'https://images.pexels.com/photos/248459/pexels-photo-248459.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', true
FROM public.recipe_categories rc WHERE rc.slug = 'quick' AND NOT EXISTS (SELECT 1 FROM public.recipes WHERE title_en = 'Citrus yogurt crunch');

INSERT INTO public.testimonials (name_en, name_ar, quote_en, quote_ar, result_en, result_ar, rating)
VALUES
  ('Mariam, Old Damietta', 'مريم، دمياط القديمة', 'I finally found a plan that fits my real routine, not an imaginary perfect one.', 'أخيراً وجدت خطة تناسب روتيني الحقيقي، وليس حياة مثالية غير موجودة.', 'More energy in 3 weeks', 'طاقة أكثر خلال ٣ أسابيع', 5),
  ('Ahmed, Damietta', 'أحمد، دمياط', 'The follow-up made staying consistent feel simple and human.', 'المتابعة جعلت الاستمرار أسهل وأكثر إنسانية.', 'A calmer relationship with food', 'علاقة أهدأ مع الطعام', 5),
  ('Nour, Old Damietta', 'نور، دمياط القديمة', 'Clear advice, kind support, and no confusing rules.', 'نصائح واضحة ودعم لطيف وبدون قواعد مربكة.', 'Healthy habits that stayed', 'عادات صحية استمرت', 5)
ON CONFLICT DO NOTHING;
