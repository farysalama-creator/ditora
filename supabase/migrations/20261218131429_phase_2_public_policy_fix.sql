/*
# Separate public and authenticated read policies

1. Overview
- Fixes public restaurant and doctor reads by preventing anonymous requests from calling the authenticated-only role helper.

2. Modified tables
- `regions`: anonymous users read active regions; authenticated owners/admins may also read inactive regions.
- `doctors`: anonymous users read available doctors; authenticated owners/admins and the linked doctor may read additional records.
- `restaurants`: anonymous users read active restaurants; authenticated owners/admins may also read inactive restaurants.
- `restaurant_meals`: anonymous users read available meals; authenticated owners/admins may also read unavailable meals.

3. Security
- No permissions are widened. The `has_role()` function remains unavailable to anonymous callers.
- Public policies contain only public predicates; authenticated policies retain role-based access.
*/

DROP POLICY IF EXISTS "Public can view active regions" ON public.regions;
DROP POLICY IF EXISTS "Anonymous can view active regions" ON public.regions;
DROP POLICY IF EXISTS "Authenticated can view regions" ON public.regions;
CREATE POLICY "Anonymous can view active regions" ON public.regions FOR SELECT TO anon USING (active = true);
CREATE POLICY "Authenticated can view regions" ON public.regions FOR SELECT TO authenticated USING (active = true OR public.has_role('owner') OR public.has_role('admin'));

DROP POLICY IF EXISTS "Public can view available doctors" ON public.doctors;
DROP POLICY IF EXISTS "Anonymous can view available doctors" ON public.doctors;
DROP POLICY IF EXISTS "Authenticated can view doctors" ON public.doctors;
CREATE POLICY "Anonymous can view available doctors" ON public.doctors FOR SELECT TO anon USING (available = true);
CREATE POLICY "Authenticated can view doctors" ON public.doctors FOR SELECT TO authenticated USING (available = true OR public.has_role('owner') OR public.has_role('admin') OR user_id = auth.uid());

DROP POLICY IF EXISTS "Public can view active restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Anonymous can view active restaurants" ON public.restaurants;
DROP POLICY IF EXISTS "Authenticated can view restaurants" ON public.restaurants;
CREATE POLICY "Anonymous can view active restaurants" ON public.restaurants FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "Authenticated can view restaurants" ON public.restaurants FOR SELECT TO authenticated USING (is_active = true OR public.has_role('owner') OR public.has_role('admin'));

DROP POLICY IF EXISTS "Public can view available meals" ON public.restaurant_meals;
DROP POLICY IF EXISTS "Anonymous can view available meals" ON public.restaurant_meals;
DROP POLICY IF EXISTS "Authenticated can view meals" ON public.restaurant_meals;
CREATE POLICY "Anonymous can view available meals" ON public.restaurant_meals FOR SELECT TO anon USING (is_available = true);
CREATE POLICY "Authenticated can view meals" ON public.restaurant_meals FOR SELECT TO authenticated USING (is_available = true OR public.has_role('owner') OR public.has_role('admin'));
