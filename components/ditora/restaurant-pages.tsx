'use client';

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  CircleUserRound,
  Clock3,
  Leaf,
  MapPin,
  Minus,
  Moon,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Sun,
  Trash2,
  Upload,
  WalletCards,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';

type Language = 'en' | 'ar';
type Theme = 'light' | 'dark';

type Restaurant = {
  id: string;
  name_ar: string;
  name_en: string;
  logo_url: string;
  area: string;
  description_ar: string;
  description_en: string;
  commission_percent?: number;
  rating: number;
  is_active?: boolean;
};

type Meal = {
  id: string;
  restaurant_id: string;
  name_ar: string;
  name_en: string;
  image_url: string;
  price: number;
  calories: number;
  description_ar: string;
  description_en: string;
  is_available: boolean;
};

type CartItem = { meal: Meal; quantity: number };

type CheckoutForm = { name: string; phone: string; address: string; notes: string };

const fallbackRestaurants: Restaurant[] = [
  { id: 'bloom-kitchen', name_ar: 'مطبخ بلوم', name_en: 'Bloom Kitchen', logo_url: 'https://images.pexels.com/photos/5192435/pexels-photo-5192435.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', area: 'Old Damietta', description_ar: 'وجبات يومية ملونة بمكونات طازجة وخيارات تناسب نمط الحياة الصحي.', description_en: 'Bright everyday meals made with fresh ingredients for a lighter, happier routine.', rating: 4.9, is_active: true },
  { id: 'green-table', name_ar: 'جرين تيبل', name_en: 'Green Table', logo_url: 'https://images.pexels.com/photos/842545/pexels-photo-842545.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', area: 'Old Damietta', description_ar: 'أطباق متوازنة بطابع بيتي، مع اهتمام بالطعم والقيمة الغذائية.', description_en: 'Balanced, home-style plates with equal attention to flavour and nutrition.', rating: 4.8, is_active: true },
  { id: 'nabaty', name_ar: 'نباتي', name_en: 'Nabaty', logo_url: 'https://images.pexels.com/photos/13788764/pexels-photo-13788764.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', area: 'Old Damietta', description_ar: 'اختيارات نباتية خفيفة ومشبعة لكل يوم مزدحم.', description_en: 'Light, satisfying plant-forward choices for busy days.', rating: 4.7, is_active: true },
];

const fallbackMeals: Meal[] = [
  { id: 'bloom-1', restaurant_id: 'bloom-kitchen', name_ar: 'طبق الدجاج الأخضر', name_en: 'Green chicken bowl', image_url: 'https://images.pexels.com/photos/5192435/pexels-photo-5192435.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 145, calories: 520, description_ar: 'دجاج مشوي مع أرز بني وخضروات موسمية.', description_en: 'Grilled chicken with brown rice and seasonal vegetables.', is_available: true },
  { id: 'bloom-2', restaurant_id: 'bloom-kitchen', name_ar: 'سلمون الحمضيات', name_en: 'Citrus salmon', image_url: 'https://images.pexels.com/photos/16266737/pexels-photo-16266737.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 220, calories: 610, description_ar: 'سلمون طازج مع سلطة حمضيات وصوص خفيف.', description_en: 'Fresh salmon with citrus salad and a light dressing.', is_available: true },
  { id: 'bloom-3', restaurant_id: 'bloom-kitchen', name_ar: 'سلطة الحبوب', name_en: 'Harvest grain salad', image_url: 'https://images.pexels.com/photos/4062498/pexels-photo-4062498.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 110, calories: 390, description_ar: 'حبوب كاملة وخضروات مقرمشة مع جبن خفيف.', description_en: 'Whole grains and crunchy vegetables with light cheese.', is_available: true },
  { id: 'bloom-4', restaurant_id: 'bloom-kitchen', name_ar: 'زبادي التوت', name_en: 'Berry yogurt cup', image_url: 'https://images.pexels.com/photos/5292918/pexels-photo-5292918.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 75, calories: 260, description_ar: 'زبادي يوناني وتوت وبذور مقرمشة.', description_en: 'Greek yogurt, berries, and a crunchy seed topping.', is_available: true },
  { id: 'green-1', restaurant_id: 'green-table', name_ar: 'دجاج الليمون', name_en: 'Lemon herb chicken', image_url: 'https://images.pexels.com/photos/842545/pexels-photo-842545.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 150, calories: 540, description_ar: 'دجاج بالأعشاب والليمون مع خضروات مشوية.', description_en: 'Herb and lemon chicken with roasted vegetables.', is_available: true },
  { id: 'green-2', restaurant_id: 'green-table', name_ar: 'باستا الخضروات', name_en: 'Garden vegetable pasta', image_url: 'https://images.pexels.com/photos/20488452/pexels-photo-20488452.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 125, calories: 480, description_ar: 'باستا قمح كامل مع خضروات وصلصة طماطم.', description_en: 'Whole-wheat pasta with vegetables and tomato sauce.', is_available: true },
  { id: 'green-3', restaurant_id: 'green-table', name_ar: 'كفتة العدس', name_en: 'Lentil kofta plate', image_url: 'https://images.pexels.com/photos/13788764/pexels-photo-13788764.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 105, calories: 430, description_ar: 'كفتة عدس مخبوزة مع طحينة وسلطة.', description_en: 'Baked lentil kofta with tahini and fresh salad.', is_available: true },
  { id: 'green-4', restaurant_id: 'green-table', name_ar: 'بودينج الشيا', name_en: 'Coconut chia pudding', image_url: 'https://images.pexels.com/photos/16266737/pexels-photo-16266737.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 80, calories: 300, description_ar: 'بودينج شيا بجوز الهند وفاكهة الموسم.', description_en: 'Coconut chia pudding with seasonal fruit.', is_available: true },
  { id: 'nabaty-1', restaurant_id: 'nabaty', name_ar: 'طبق الفلافل المخبوزة', name_en: 'Baked falafel plate', image_url: 'https://images.pexels.com/photos/41266654/pexels-photo-41266654.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 95, calories: 460, description_ar: 'فلافل مخبوزة مع حمص وخضروات طازجة.', description_en: 'Baked falafel with hummus and fresh vegetables.', is_available: true },
  { id: 'nabaty-2', restaurant_id: 'nabaty', name_ar: 'تاكو الفطر', name_en: 'Mushroom tacos', image_url: 'https://images.pexels.com/photos/25389804/pexels-photo-25389804.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 120, calories: 410, description_ar: 'تاكو فطر متبل مع أفوكادو وسلطة ملفوف.', description_en: 'Seasoned mushroom tacos with avocado and slaw.', is_available: true },
  { id: 'nabaty-3', restaurant_id: 'nabaty', name_ar: 'شوربة العدس', name_en: 'Golden lentil soup', image_url: 'https://images.pexels.com/photos/10172749/pexels-photo-10172749.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 85, calories: 330, description_ar: 'شوربة عدس دافئة غنية بالألياف.', description_en: 'Warm, fibre-rich lentil soup with herbs.', is_available: true },
  { id: 'nabaty-4', restaurant_id: 'nabaty', name_ar: 'توست الأفوكادو', name_en: 'Avocado seed toast', image_url: 'https://images.pexels.com/photos/27969847/pexels-photo-27969847.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', price: 90, calories: 350, description_ar: 'توست حبوب كاملة مع أفوكادو وبذور.', description_en: 'Wholegrain toast with avocado and seeds.', is_available: true },
];

const checkoutSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().min(7),
  address: z.string().trim().min(4),
  notes: z.string().trim().max(500),
});

function usePreferences() {
  const [language, setLanguage] = useState<Language>('en');
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => {
    const savedLanguage = window.localStorage.getItem('ditora-language');
    const savedTheme = window.localStorage.getItem('ditora-theme');
    if (savedLanguage === 'ar' || savedLanguage === 'en') setLanguage(savedLanguage);
    setTheme(savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light');
  }, []);
  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('ditora-language', language);
    window.localStorage.setItem('ditora-theme', theme);
  }, [language, theme]);
  return { language, setLanguage, theme, setTheme, isArabic: language === 'ar' };
}

function RestaurantHeader({ language, setLanguage, theme, setTheme, isArabic }: { language: Language; setLanguage: (value: Language) => void; theme: Theme; setTheme: (value: Theme) => void; isArabic: boolean }) {
  return <header className="site-header restaurant-header"><div className="container header-inner"><a className="brand" href="/"><span className="brand-mark"><Leaf size={18} /></span><span>DITORA</span><small>Eat Well · Feel Great</small></a><nav className="desktop-nav" aria-label="Primary navigation"><a href="/">{isArabic ? 'الرئيسية' : 'Home'}</a><a href="/restaurants" className="active-link">{isArabic ? 'المطاعم الصحية' : 'Restaurants'}</a><a href="/#doctors">{isArabic ? 'الأخصائيون' : 'Nutritionists'}</a><a href="/#faq">{isArabic ? 'الأسئلة الشائعة' : 'FAQ'}</a></nav><div className="header-actions"><button className="lang-toggle" onClick={() => setLanguage(isArabic ? 'en' : 'ar')}>{isArabic ? 'EN' : 'عربي'}</button><button className="icon-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle dark mode">{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button><a className="profile-button" href="/"><CircleUserRound size={17} /><span>{isArabic ? 'حسابي' : 'Account'}</span></a></div></div></header>;
}

function RestaurantFooter({ isArabic }: { isArabic: boolean }) {
  return <footer className="site-footer restaurant-footer"><div className="container footer-top"><div className="footer-brand"><div className="brand footer-brand-mark"><span className="brand-mark"><Leaf size={18} /></span><span>DITORA</span></div><p>{isArabic ? 'اختيارات صحية من مطاعم دمياط القديمة، أقرب إلى يومك.' : 'Healthy local choices from Old Damietta, closer to your everyday.'}</p></div><div className="footer-links"><div><strong>{isArabic ? 'اكتشف' : 'Explore'}</strong><a href="/">{isArabic ? 'الرئيسية' : 'Home'}</a><a href="/restaurants">{isArabic ? 'المطاعم' : 'Restaurants'}</a></div><div><strong>{isArabic ? 'مهم' : 'Good to know'}</strong><span>{isArabic ? 'نخدم دمياط القديمة فقط' : 'Serving Old Damietta only'}</span><span>{isArabic ? 'فودافون كاش فقط' : 'Vodafone Cash only'}</span></div></div></div><div className="container footer-bottom"><span>© 2026 DITORA</span><span>{isArabic ? 'للتوعية العامة فقط، ولا يغني عن استشارة طبيبك.' : 'General awareness only, not a substitute for your doctor.'}</span></div></footer>;
}

export function RestaurantsPage() {
  const preferences = usePreferences();
  const { language, setLanguage, theme, setTheme, isArabic } = preferences;
  const [restaurants, setRestaurants] = useState<Restaurant[]>(fallbackRestaurants);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async (): Promise<void> => {
      const { data, error } = await supabase.from('restaurants').select('*').eq('is_active', true).eq('area', 'Old Damietta').order('rating', { ascending: false });
      if (!error && data?.length) setRestaurants(data as Restaurant[]);
      setLoading(false);
    };
    void load();
  }, []);
  const filteredRestaurants = restaurants.filter((restaurant: Restaurant) => `${restaurant.name_en} ${restaurant.name_ar}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="ditora-shell marketplace-shell"><RestaurantHeader {...preferences} /><main className="marketplace-main"><section className="marketplace-hero"><div className="container marketplace-hero-content"><span className="eyebrow"><span className="eyebrow-line" />{isArabic ? 'اختيارات محلية بعناية' : 'Thoughtful local choices'}</span><h1>{isArabic ? 'مطاعم صحية، أقرب إلى يومك.' : 'Healthy restaurants, closer to your day.'}</h1><p>{isArabic ? 'اطلب وجبتك القادمة من مطاعم مختارة في دمياط القديمة، مع معلومات غذائية واضحة وخطوات دفع بسيطة.' : 'Order your next meal from handpicked restaurants in Old Damietta, with clear nutrition details and simple payment.'}</p><div className="marketplace-meta"><span><MapPin size={16} />{isArabic ? 'دمياط القديمة فقط' : 'Old Damietta only'}</span><span><WalletCards size={16} />{isArabic ? 'فودافون كاش' : 'Vodafone Cash'}</span></div></div></section><section className="marketplace-listing"><div className="container"><div className="listing-heading"><div><span className="eyebrow"><span className="eyebrow-line" />{isArabic ? 'اكتشف الآن' : 'Discover now'}</span><h2>{isArabic ? 'اختر مطعمك' : 'Choose your table'}</h2></div><div className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={isArabic ? 'ابحث عن مطعم' : 'Search restaurants'} /></div></div>{loading ? <RestaurantSkeletons /> : filteredRestaurants.length ? <div className="restaurant-grid">{filteredRestaurants.map((restaurant: Restaurant, index: number) => <RestaurantCard key={restaurant.id} restaurant={restaurant} language={language} index={index} />)}</div> : <EmptyState isArabic={isArabic} />}</div></section><section className="marketplace-note"><div className="container"><Leaf size={18} /><span>{isArabic ? 'كل المعلومات الغذائية للتوعية العامة فقط، ولا تغني عن استشارة طبيبك.' : 'All nutrition information is for general awareness only, not a substitute for your doctor.'}</span></div></section></main><RestaurantFooter isArabic={isArabic} /></div>;
}

function RestaurantCard({ restaurant, language, index }: { restaurant: Restaurant; language: Language; index: number }) {
  const isArabic = language === 'ar';
  return <a className="restaurant-card" href={`/restaurants/${restaurant.id}`} style={{ animationDelay: `${index * 70}ms` }}><div className="restaurant-card-image"><img src={restaurant.logo_url} alt={isArabic ? restaurant.name_ar : restaurant.name_en} /><span className="restaurant-rating"><span>★</span>{restaurant.rating.toFixed(1)}</span><span className="restaurant-arrow"><ArrowUpRight size={17} /></span></div><div className="restaurant-card-body"><div className="restaurant-title"><div><h3>{isArabic ? restaurant.name_ar : restaurant.name_en}</h3><span><MapPin size={13} />{isArabic ? 'دمياط القديمة' : 'Old Damietta'}</span></div><span className="restaurant-badge">{isArabic ? 'صحي' : 'Healthy'}</span></div><p>{isArabic ? restaurant.description_ar : restaurant.description_en}</p><span className="restaurant-link">{isArabic ? 'تصفح الوجبات' : 'Browse meals'}{isArabic ? <ArrowLeft size={15} /> : <ArrowRight size={15} />}</span></div></a>;
}

function RestaurantSkeletons() {
  return <div className="restaurant-grid">{[1, 2, 3].map((item: number) => <div className="restaurant-card skeleton-card" key={item}><div className="skeleton-block" /><div className="skeleton-line long" /><div className="skeleton-line" /></div>)}</div>;
}

function EmptyState({ isArabic }: { isArabic: boolean }) {
  return <div className="empty-state"><Search size={24} /><h3>{isArabic ? 'لا توجد نتائج' : 'No restaurants found'}</h3><p>{isArabic ? 'جرّب كلمة بحث مختلفة.' : 'Try a different search.'}</p></div>;
}

export function RestaurantDetailPage({ restaurantId }: { restaurantId: string }) {
  const preferences = usePreferences();
  const { language, setLanguage, theme, setTheme, isArabic } = preferences;
  const [restaurant, setRestaurant] = useState<Restaurant | null>(fallbackRestaurants.find((item: Restaurant) => item.id === restaurantId) ?? null);
  const [meals, setMeals] = useState<Meal[]>(fallbackMeals.filter((meal: Meal) => meal.restaurant_id === restaurantId));
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [vodafoneNumber, setVodafoneNumber] = useState('+20XXXXXXXXXX');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async (): Promise<void> => {
      const [restaurantResponse, mealResponse, settingsResponse] = await Promise.all([
        supabase.from('restaurants').select('*').eq('id', restaurantId).maybeSingle(),
        supabase.from('restaurant_meals').select('*').eq('restaurant_id', restaurantId).eq('is_available', true).order('created_at', { ascending: true }),
        supabase.from('settings').select('key, value').eq('key', 'vodafone_number').maybeSingle(),
      ]);
      if (!restaurantResponse.error && restaurantResponse.data) setRestaurant(restaurantResponse.data as Restaurant);
      if (!mealResponse.error && mealResponse.data?.length) setMeals(mealResponse.data as Meal[]);
      if (!settingsResponse.error && settingsResponse.data?.value) setVodafoneNumber(String(settingsResponse.data.value).replaceAll('"', ''));
      setLoading(false);
    };
    void load();
  }, [restaurantId]);
  const itemCount = cart.reduce((total: number, item: CartItem) => total + item.quantity, 0);
  const total = cart.reduce((sum: number, item: CartItem) => sum + Number(item.meal.price) * item.quantity, 0);
  function addToCart(meal: Meal): void { setCart((current: CartItem[]) => { const existing = current.find((item: CartItem) => item.meal.id === meal.id); return existing ? current.map((item: CartItem) => item.meal.id === meal.id ? { ...item, quantity: item.quantity + 1 } : item) : [...current, { meal, quantity: 1 }]; }); setToast(isArabic ? 'تمت إضافة الوجبة إلى طلبك.' : 'Meal added to your order.'); }
  function updateQuantity(mealId: string, change: number): void { setCart((current: CartItem[]) => current.map((item: CartItem) => item.meal.id === mealId ? { ...item, quantity: item.quantity + change } : item).filter((item: CartItem) => item.quantity > 0)); }
  if (!restaurant && !loading) return <div className="ditora-shell marketplace-shell"><RestaurantHeader {...preferences} /><main className="not-found-page"><div className="empty-state"><h1>{isArabic ? 'المطعم غير موجود' : 'Restaurant not found'}</h1><a className="button button-primary" href="/restaurants">{isArabic ? 'العودة للمطاعم' : 'Back to restaurants'}</a></div></main></div>;
  if (!restaurant) return <div className="ditora-shell marketplace-shell"><RestaurantHeader {...preferences} /><main className="restaurant-detail-main"><div className="container"><div className="restaurant-detail-brand"><div className="skeleton-block" /><div><div className="skeleton-line long" /><div className="skeleton-line" /></div></div></div><div className="meal-grid">{[1, 2, 3, 4].map((item: number) => <div className="meal-card skeleton-card" key={item}><div className="skeleton-block" /><div className="skeleton-line long" /><div className="skeleton-line" /></div>)}</div></div></main><RestaurantFooter isArabic={isArabic} /></div>;
  return <div className="ditora-shell marketplace-shell"><RestaurantHeader {...preferences} /><main className="restaurant-detail-main"><section className="restaurant-detail-hero"><div className="container restaurant-detail-heading"><a className="back-link" href="/restaurants">{isArabic ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}{isArabic ? 'كل المطاعم' : 'All restaurants'}</a><div className="restaurant-detail-brand"><img src={restaurant.logo_url} alt={isArabic ? restaurant.name_ar : restaurant.name_en} /><div><span className="eyebrow"><span className="eyebrow-line" />{isArabic ? 'مطعم صحي في' : 'Healthy dining in'} Old Damietta</span><h1>{isArabic ? restaurant.name_ar : restaurant.name_en}</h1><p>{isArabic ? restaurant.description_ar : restaurant.description_en}</p><div className="restaurant-detail-facts"><span><MapPin size={15} />{isArabic ? 'دمياط القديمة' : 'Old Damietta'}</span><span><span className="star-inline">★</span>{restaurant.rating.toFixed(1)} {isArabic ? 'تقييم' : 'rating'}</span></div></div></div></div></section><section className="meal-listing"><div className="container"><div className="listing-heading"><div><span className="eyebrow"><span className="eyebrow-line" />{isArabic ? 'قائمة اليوم' : 'Today’s table'}</span><h2>{isArabic ? 'وجبات مصممة لتشعرك بالراحة.' : 'Meals made to feel good.'}</h2></div><button className="cart-trigger" onClick={() => setCartOpen(true)}><ShoppingBag size={17} /><span>{isArabic ? 'طلبك' : 'Your order'}</span><b>{itemCount}</b></button></div>{loading ? <div className="meal-grid">{[1, 2, 3, 4].map((item: number) => <div className="meal-card skeleton-card" key={item}><div className="skeleton-block" /><div className="skeleton-line long" /><div className="skeleton-line" /></div>)}</div> : <div className="meal-grid">{meals.map((meal: Meal) => <MealCard key={meal.id} meal={meal} language={language} onAdd={() => addToCart(meal)} />)}</div>}{!meals.length && <EmptyState isArabic={isArabic} />}<p className="disclaimer">{isArabic ? 'للتوعية العامة فقط، ولا تغني المعلومات الغذائية عن استشارة طبيبك.' : 'General awareness only, not a substitute for your doctor.'}</p></div></section></main><RestaurantFooter isArabic={isArabic} />{cartOpen && <CartDrawer cart={cart} total={total} language={language} onClose={() => setCartOpen(false)} onUpdate={updateQuantity} onCheckout={() => { setCartOpen(false); setCheckoutOpen(true); }} />}{checkoutOpen && <CheckoutModal restaurant={restaurant} cart={cart} total={total} language={language} vodafoneNumber={vodafoneNumber} sessionReady={true} onClose={() => setCheckoutOpen(false)} onComplete={(message: string) => { setCheckoutOpen(false); setCart([]); setToast(message); }} />}{toast && <div className="toast marketplace-toast"><Check size={16} />{toast}</div>}</div>;
}

function MealCard({ meal, language, onAdd }: { meal: Meal; language: Language; onAdd: () => void }) {
  const isArabic = language === 'ar';
  return <article className="meal-card"><div className="meal-image"><img src={meal.image_url} alt={isArabic ? meal.name_ar : meal.name_en} /><span><span className="meal-calorie-dot" />{meal.calories} {isArabic ? 'سعر' : 'kcal'}</span></div><div className="meal-body"><div className="meal-title"><h3>{isArabic ? meal.name_ar : meal.name_en}</h3><strong>{meal.price} <small>{isArabic ? 'جنيه' : 'EGP'}</small></strong></div><p>{isArabic ? meal.description_ar : meal.description_en}</p><div className="meal-footer"><span><Leaf size={14} />{isArabic ? 'اختيار متوازن' : 'Balanced choice'}</span><button className="add-meal" onClick={onAdd}><Plus size={15} />{isArabic ? 'أضف للطلب' : 'Add to order'}</button></div></div></article>;
}

function CartDrawer({ cart, total, language, onClose, onUpdate, onCheckout }: { cart: CartItem[]; total: number; language: Language; onClose: () => void; onUpdate: (mealId: string, change: number) => void; onCheckout: () => void }) {
  const isArabic = language === 'ar';
  return <div className="drawer-backdrop" onMouseDown={onClose}><aside className="cart-drawer" onMouseDown={(event) => event.stopPropagation()}><div className="drawer-heading"><div><span className="eyebrow"><span className="eyebrow-line" />{isArabic ? 'طلبك' : 'Your order'}</span><h2>{isArabic ? 'جاهز عندما تكون.' : 'Ready when you are.'}</h2></div><button className="modal-close" onClick={onClose}><X size={18} /></button></div>{cart.length ? <><div className="cart-items">{cart.map((item: CartItem) => <div className="cart-item" key={item.meal.id}><img src={item.meal.image_url} alt="" /><div><strong>{isArabic ? item.meal.name_ar : item.meal.name_en}</strong><span>{item.meal.price} {isArabic ? 'جنيه' : 'EGP'}</span><div className="quantity-controls"><button onClick={() => onUpdate(item.meal.id, -1)}><Minus size={13} /></button><b>{item.quantity}</b><button onClick={() => onUpdate(item.meal.id, 1)}><Plus size={13} /></button></div></div><button className="remove-cart" onClick={() => onUpdate(item.meal.id, -item.quantity)} aria-label="Remove"><Trash2 size={15} /></button></div>)}</div><div className="cart-total"><span>{isArabic ? 'الإجمالي' : 'Total'}</span><strong>{total} <small>{isArabic ? 'جنيه' : 'EGP'}</small></strong></div><button className="button button-primary full" onClick={onCheckout}>{isArabic ? 'متابعة للدفع' : 'Continue to payment'}<ArrowUpRight size={16} /></button></> : <div className="empty-state cart-empty"><ShoppingBag size={25} /><h3>{isArabic ? 'طلبك فارغ' : 'Your order is empty'}</h3><p>{isArabic ? 'أضف وجبة لتبدأ.' : 'Add a meal to get started.'}</p></div>}</aside></div>;
}

function CheckoutModal({ restaurant, cart, total, language, vodafoneNumber, sessionReady, onClose, onComplete }: { restaurant: Restaurant; cart: CartItem[]; total: number; language: Language; vodafoneNumber: string; sessionReady: boolean; onClose: () => void; onComplete: (message: string) => void }) {
  const isArabic = language === 'ar';
  const [form, setForm] = useState<CheckoutForm>({ name: '', phone: '', address: '', notes: '' });
  const [receipt, setReceipt] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function update(field: keyof CheckoutForm, value: string): void { setForm((current: CheckoutForm) => ({ ...current, [field]: value })); }
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const parsed = checkoutSchema.safeParse(form);
    if (!parsed.success) { setError(isArabic ? 'راجع الاسم ورقم الهاتف والعنوان قبل المتابعة.' : 'Please check your name, phone number, and address.'); return; }
    if (!cart.length) return;
    if (receipt && (receipt.size > 8 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(receipt.type))) { setError(isArabic ? 'يرجى رفع صورة أو PDF بحجم مناسب.' : 'Please upload a valid image or PDF under 8MB.'); return; }
    setBusy(true); setError('');
    try {
      const { data: orderId, error: orderError } = await supabase.rpc('create_restaurant_order', { p_restaurant_id: restaurant.id, p_customer_name: form.name, p_phone: form.phone, p_address: form.address, p_notes: form.notes, p_items: cart.map((item: CartItem) => ({ meal_id: item.meal.id, quantity: item.quantity })) });
      if (orderError || !orderId) throw orderError ?? new Error('order');
      if (receipt) {
        const extension = receipt.name.split('.').pop()?.toLowerCase() || 'jpg';
        const path = `orders/${orderId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from('receipts').upload(path, receipt, { contentType: receipt.type, upsert: false });
        if (uploadError) throw uploadError;
        const { error: attachError } = await supabase.rpc('attach_order_receipt', { p_order_id: orderId, p_receipt_path: path });
        if (attachError) throw attachError;
      }
      onComplete(isArabic ? 'تم استلام طلبك. سنراجع الدفع ونرسل لك التحديث.' : 'Your order is received. We will review the payment and update you shortly.');
    } catch {
      setError(isArabic ? 'تعذر إرسال الطلب الآن. حاول مرة أخرى.' : 'We could not send the order right now. Please try again.');
    } finally { setBusy(false); }
  }
  return <div className="modal-backdrop"><div className="checkout-modal"><button className="modal-close" onClick={onClose}><X size={18} /></button><div className="checkout-heading"><div><span className="eyebrow"><span className="eyebrow-line" />{isArabic ? 'خطوة أخيرة' : 'One last step'}</span><h2>{isArabic ? 'أكمل طلبك بأمان.' : 'Complete your order safely.'}</h2><p>{isArabic ? `من ${restaurant.name_ar} · ${total} جنيه` : `From ${restaurant.name_en} · ${total} EGP`}</p></div><div className="vodafone-mark"><WalletCards size={23} /><span>Vodafone<br />Cash</span></div></div><div className="payment-steps"><span><b>1</b>{isArabic ? 'حوّل المبلغ' : 'Transfer the amount'}</span><span><b>2</b>{isArabic ? 'ارفع الإيصال' : 'Upload receipt'}</span><span><b>3</b>{isArabic ? 'انتظر التأكيد' : 'Wait for confirmation'}</span></div><div className="payment-number"><span>{isArabic ? 'رقم فودافون كاش' : 'Vodafone Cash number'}</span><strong>{vodafoneNumber}</strong></div><form className="checkout-form" onSubmit={submit}><div className="checkout-fields"><label><span>{isArabic ? 'الاسم' : 'Name'}</span><input required value={form.name} onChange={(event) => update('name', event.target.value)} /></label><label><span>{isArabic ? 'رقم الهاتف' : 'Phone'}</span><input required type="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} /></label><label className="checkout-wide"><span>{isArabic ? 'العنوان في دمياط القديمة' : 'Old Damietta address'}</span><input required value={form.address} onChange={(event) => update('address', event.target.value)} placeholder={isArabic ? 'الشارع والمنطقة' : 'Street and area'} /></label><label className="checkout-wide"><span>{isArabic ? 'ملاحظات' : 'Notes'}</span><textarea value={form.notes} onChange={(event) => update('notes', event.target.value)} rows={3} /></label><label className="receipt-upload checkout-wide"><span>{isArabic ? 'إيصال التحويل' : 'Transfer receipt'}</span><span className="upload-box"><Upload size={17} /><strong>{receipt ? receipt.name : isArabic ? 'اختر صورة أو PDF' : 'Choose an image or PDF'}</strong><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => setReceipt(event.target.files?.[0] ?? null)} /></span></label></div>{error && <p className="form-error">{error}</p>}<p className="checkout-disclaimer">{isArabic ? 'الدفع يتم يدوياً عبر فودافون كاش. لا ترسل أي بيانات طبية في الملاحظات.' : 'Payment is manual through Vodafone Cash. Do not include medical details in the notes.'}</p><button className="button button-primary full" disabled={busy || !sessionReady}>{busy ? (isArabic ? 'جارٍ الإرسال...' : 'Sending...') : isArabic ? 'إرسال الطلب' : 'Submit order'}<Check size={16} /></button></form></div></div>;
}
