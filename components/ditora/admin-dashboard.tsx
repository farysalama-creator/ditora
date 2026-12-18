'use client';

import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  CircleUserRound,
  Download,
  Eye,
  Leaf,
  Loader2,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Settings as SettingsIcon,
  ShoppingBag,
  Store,
  Sun,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip as ChartTooltip, ResponsiveContainer } from 'recharts';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';

type Language = 'en' | 'ar';
type Theme = 'light' | 'dark';
type AdminRole = 'owner' | 'admin';
type Section = 'overview' | 'restaurants' | 'meals' | 'orders' | 'settings';
type OrderStatus = 'pending_payment' | 'payment_review' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'rejected';

type AdminRestaurant = {
  id: string;
  name_ar: string;
  name_en: string;
  logo_url: string;
  area: string;
  description_ar: string;
  description_en: string;
  commission_percent: number;
  rating: number;
  is_active: boolean;
};

type AdminMeal = {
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

type AdminOrder = {
  id: string;
  user_id: string | null;
  restaurant_id: string;
  customer_name: string;
  phone: string;
  address: string;
  notes: string | null;
  total: number;
  status: OrderStatus;
  receipt_url: string | null;
  created_at: string;
  restaurant?: Pick<AdminRestaurant, 'name_ar' | 'name_en' | 'commission_percent'> | null;
};

type OrderItem = { id: string; name_snapshot: string; price_snapshot: number; quantity: number };

type Counters = {
  totalOrders: number;
  ordersToday: number;
  revenueToday: number;
  pendingPayments: number;
  activeRestaurants: number;
  totalMeals: number;
};

const statusLabels: Record<OrderStatus, { en: string; ar: string }> = {
  pending_payment: { en: 'Pending payment', ar: 'بانتظار الدفع' },
  payment_review: { en: 'Payment review', ar: 'مراجعة الدفع' },
  confirmed: { en: 'Confirmed', ar: 'مؤكد' },
  preparing: { en: 'Preparing', ar: 'قيد التحضير' },
  out_for_delivery: { en: 'Out for delivery', ar: 'في الطريق' },
  delivered: { en: 'Delivered', ar: 'تم التسليم' },
  rejected: { en: 'Rejected', ar: 'مرفوض' },
};

const restaurantSchema = z.object({
  name_ar: z.string().trim().min(2),
  name_en: z.string().trim().min(2),
  description_ar: z.string().trim().min(4),
  description_en: z.string().trim().min(4),
  commission_percent: z.coerce.number().min(0).max(100),
  rating: z.coerce.number().min(0).max(5),
});

const mealSchema = z.object({
  name_ar: z.string().trim().min(2),
  name_en: z.string().trim().min(2),
  description_ar: z.string().trim().min(4),
  description_en: z.string().trim().min(4),
  price: z.coerce.number().min(0),
  calories: z.coerce.number().min(0),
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

export default function AdminDashboard() {
  const preferences = usePreferences();
  const { language, setLanguage, theme, setTheme, isArabic } = preferences;
  const [checking, setChecking] = useState(true);
  const [role, setRole] = useState<AdminRole | null>(null);
  const [section, setSection] = useState<Section>('overview');
  const [toast, setToast] = useState('');

  function notify(message: string): void {
    setToast(message);
    window.setTimeout(() => setToast(''), 3500);
  }

  useEffect(() => {
    const check = async (): Promise<void> => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) {
        window.location.href = '/';
        return;
      }
      const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', userId);
      const matched = (roles ?? []).find((row: { role: string }) => row.role === 'owner' || row.role === 'admin');
      if (!matched) {
        window.location.href = '/';
        return;
      }
      setRole(matched.role as AdminRole);
      setChecking(false);
    };
    void check();
  }, []);

  if (checking) {
    return <div className="admin-loading"><Loader2 className="spin" size={26} /><span>{isArabic ? 'جارٍ التحقق...' : 'Checking access...'}</span></div>;
  }

  const sections: { id: Section; label: string; icon: typeof BarChart3 }[] = [
    { id: 'overview', label: isArabic ? 'نظرة عامة' : 'Overview', icon: BarChart3 },
    { id: 'restaurants', label: isArabic ? 'المطاعم' : 'Restaurants', icon: Store },
    { id: 'meals', label: isArabic ? 'الوجبات' : 'Meals', icon: Utensils },
    { id: 'orders', label: isArabic ? 'الطلبات' : 'Orders', icon: ShoppingBag },
    ...(role === 'owner' ? [{ id: 'settings' as Section, label: isArabic ? 'الإعدادات' : 'Settings', icon: SettingsIcon }] : []),
  ];

  return <div className="ditora-shell admin-shell" dir={isArabic ? 'rtl' : 'ltr'}>
    <aside className="admin-sidebar">
      <a className="brand" href="/"><span className="brand-mark"><Leaf size={18} /></span><span>DITORA</span><small>{isArabic ? 'لوحة الإدارة' : 'Admin'}</small></a>
      <nav className="admin-nav">
        {sections.map((item) => <button key={item.id} className={section === item.id ? 'active' : ''} onClick={() => setSection(item.id)}><item.icon size={17} />{item.label}</button>)}
      </nav>
      <div className="admin-sidebar-foot">
        <button className="lang-toggle" onClick={() => setLanguage(isArabic ? 'en' : 'ar')}>{isArabic ? 'EN' : 'عربي'}</button>
        <button className="icon-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle dark mode">{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button>
        <button className="admin-logout" onClick={() => void supabase.auth.signOut().then(() => { window.location.href = '/'; })}><LogOut size={16} />{isArabic ? 'خروج' : 'Log out'}</button>
      </div>
    </aside>
    <main className="admin-main">
      {section === 'overview' && <OverviewSection isArabic={isArabic} isAdmin={role === 'admin'} onNotify={notify} />}
      {section === 'restaurants' && <RestaurantsSection isArabic={isArabic} onNotify={notify} />}
      {section === 'meals' && <MealsSection isArabic={isArabic} onNotify={notify} />}
      {section === 'orders' && <OrdersSection isArabic={isArabic} onNotify={notify} />}
      {section === 'settings' && role === 'owner' && <SettingsSection isArabic={isArabic} onNotify={notify} />}
    </main>
    {toast && <div className="toast marketplace-toast"><Check size={16} />{toast}</div>}
  </div>;
}

type SectionProps = { isArabic: boolean; onNotify: (message: string) => void };

function OverviewSection({ isArabic, isAdmin, onNotify }: SectionProps & { isAdmin: boolean }) {
  const [counters, setCounters] = useState<Counters | null>(null);
  const [chart, setChart] = useState<{ day: string; orders: number }[]>([]);
  useEffect(() => {
    const load = async (): Promise<void> => {
      const [ordersResponse, restaurantsResponse, mealsResponse] = await Promise.all([
        supabase.from('orders').select('id, total, status, created_at'),
        supabase.from('restaurants').select('id, is_active'),
        supabase.from('restaurant_meals').select('id'),
      ]);
      const orders = (ordersResponse.data ?? []) as { id: string; total: number; status: string; created_at: string }[];
      const today = new Date().toISOString().slice(0, 10);
      const days: { day: string; orders: number }[] = [];
      for (let offset = 6; offset >= 0; offset -= 1) {
        const date = new Date();
        date.setDate(date.getDate() - offset);
        const key = date.toISOString().slice(0, 10);
        days.push({ day: key.slice(5), orders: orders.filter((order) => order.created_at.slice(0, 10) === key).length });
      }
      setChart(days);
      setCounters({
        totalOrders: orders.length,
        ordersToday: orders.filter((order) => order.created_at.slice(0, 10) === today).length,
        revenueToday: isAdmin ? 0 : orders.filter((order) => order.created_at.slice(0, 10) === today && order.status !== 'rejected').reduce((sum, order) => sum + Number(order.total), 0),
        pendingPayments: orders.filter((order) => order.status === 'payment_review' || order.status === 'pending_payment').length,
        activeRestaurants: (restaurantsResponse.data ?? []).filter((restaurant: { is_active: boolean }) => restaurant.is_active).length,
        totalMeals: (mealsResponse.data ?? []).length,
      });
    };
    void load();
  }, [isAdmin]);
  const cards: { label: string; value: number; money?: boolean }[] = [
    { label: isArabic ? 'إجمالي الطلبات' : 'Total orders', value: counters?.totalOrders ?? 0 },
    { label: isArabic ? 'طلبات اليوم' : 'Orders today', value: counters?.ordersToday ?? 0 },
    ...(isAdmin ? [] : [{ label: isArabic ? 'إيراد اليوم' : 'Revenue today', value: counters?.revenueToday ?? 0, money: true }]),
    { label: isArabic ? 'مدفوعات بانتظار المراجعة' : 'Pending payments', value: counters?.pendingPayments ?? 0 },
    { label: isArabic ? 'مطاعم نشطة' : 'Active restaurants', value: counters?.activeRestaurants ?? 0 },
    { label: isArabic ? 'إجمالي الوجبات' : 'Total meals', value: counters?.totalMeals ?? 0 },
  ];
  return <div className="admin-section">
    <header className="admin-heading"><h1>{isArabic ? 'نظرة عامة' : 'Overview'}</h1></header>
    <div className="stat-grid">{cards.map((card) => <AnimatedCounter key={card.label} label={card.label} value={card.value} money={card.money} isArabic={isArabic} />)}</div>
    <div className="admin-chart-card">
      <h2>{isArabic ? 'الطلبات خلال ٧ أيام' : 'Orders over the last 7 days'}</h2>
      <div className="admin-chart">
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={chart} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="orderFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8fae6b" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#8fae6b" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
            <ChartTooltip />
            <Area type="monotone" dataKey="orders" name={isArabic ? 'الطلبات' : 'Orders'} stroke="#2f4a2b" strokeWidth={2.5} fill="url(#orderFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  </div>;
}

function AnimatedCounter({ label, value, money, isArabic }: { label: string; value: number; money?: boolean; isArabic: boolean }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setDisplay(value); return; }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number): void => {
      const progress = Math.min((now - start) / 900, 1);
      setDisplay(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <div className="stat-card"><span>{label}</span><strong>{money ? `${display} ${isArabic ? 'جنيه' : 'EGP'}` : display}</strong></div>;
}

function RestaurantsSection({ isArabic, onNotify }: SectionProps) {
  const [restaurants, setRestaurants] = useState<AdminRestaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<AdminRestaurant | null>(null);
  const [creating, setCreating] = useState(false);
  const load = async (): Promise<void> => {
    const { data, error } = await supabase.from('restaurants').select('*').order('created_at', { ascending: true });
    if (!error && data) setRestaurants(data as AdminRestaurant[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);
  const filtered = restaurants.filter((restaurant) => `${restaurant.name_en} ${restaurant.name_ar}`.toLowerCase().includes(search.toLowerCase()));
  async function remove(restaurant: AdminRestaurant): Promise<void> {
    if (!window.confirm(isArabic ? `حذف "${restaurant.name_ar}" وكل وجباته؟ لا يمكن التراجع.` : `Delete "${restaurant.name_en}" and all its meals? This cannot be undone.`)) return;
    const { error } = await supabase.from('restaurants').delete().eq('id', restaurant.id);
    if (error) { onNotify(isArabic ? 'تعذر الحذف.' : 'Delete failed.'); return; }
    onNotify(isArabic ? 'تم حذف المطعم.' : 'Restaurant deleted.');
    void load();
  }
  return <div className="admin-section">
    <header className="admin-heading">
      <h1>{isArabic ? 'المطاعم' : 'Restaurants'}</h1>
      <button className="button button-primary small" onClick={() => setCreating(true)}><Plus size={15} />{isArabic ? 'إضافة مطعم' : 'Add restaurant'}</button>
    </header>
    <div className="search-field admin-search"><Search isArabic={isArabic} value={search} onChange={setSearch} placeholder={isArabic ? 'ابحث عن مطعم' : 'Search restaurants'} /></div>
    {loading ? <div className="admin-table-wrap"><div className="skeleton-card"><div className="skeleton-line long" /><div className="skeleton-line" /><div className="skeleton-line" /></div></div>
      : filtered.length ? <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>{isArabic ? 'المطعم' : 'Restaurant'}</th><th>{isArabic ? 'المنطقة' : 'Area'}</th><th>{isArabic ? 'العمولة' : 'Commission'}</th><th>{isArabic ? 'التقييم' : 'Rating'}</th><th>{isArabic ? 'الحالة' : 'Status'}</th><th /></tr></thead>
        <tbody>{filtered.map((restaurant) => <tr key={restaurant.id}>
          <td className="admin-cell-name"><img src={restaurant.logo_url} alt="" /><span>{isArabic ? restaurant.name_ar : restaurant.name_en}</span></td>
          <td>{restaurant.area}</td>
          <td>{restaurant.commission_percent}%</td>
          <td>{restaurant.rating.toFixed(1)}</td>
          <td><button className={`status-pill ${restaurant.is_active ? 'is-good' : 'is-muted'}`} onClick={async () => { const { error } = await supabase.from('restaurants').update({ is_active: !restaurant.is_active }).eq('id', restaurant.id); if (error) { onNotify(isArabic ? 'تعذر التحديث.' : 'Update failed.'); return; } onNotify(isArabic ? 'تم تحديث الحالة.' : 'Status updated.'); void load(); }}>{restaurant.is_active ? (isArabic ? 'نشط' : 'Active') : (isArabic ? 'متوقف' : 'Inactive')}</button></td>
          <td className="admin-cell-actions"><button aria-label="Edit" onClick={() => setEditing(restaurant)}><Pencil size={15} /></button><button aria-label="Delete" className="is-danger" onClick={() => void remove(restaurant)}><Trash2 size={15} /></button></td>
        </tr>)}</tbody>
      </table></div>
      : <div className="empty-state"><Store size={24} /><h3>{isArabic ? 'لا توجد مطاعم' : 'No restaurants'}</h3></div>}
    {(creating || editing) && <RestaurantModal restaurant={editing} isArabic={isArabic} onClose={() => { setCreating(false); setEditing(null); }} onSaved={(message) => { setCreating(false); setEditing(null); onNotify(message); void load(); }} />}
  </div>;
}

function Search({ isArabic, value, onChange, placeholder }: { isArabic: boolean; value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="search-inner"><SearchIcon size={16} /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={isArabic ? 'بحث' : 'Search'} /></label>;
}

import { Search as SearchIcon } from 'lucide-react';

function RestaurantModal({ restaurant, isArabic, onClose, onSaved }: { restaurant: AdminRestaurant | null; isArabic: boolean; onClose: () => void; onSaved: (message: string) => void }) {
  const [form, setForm] = useState({
    name_ar: restaurant?.name_ar ?? '',
    name_en: restaurant?.name_en ?? '',
    description_ar: restaurant?.description_ar ?? '',
    description_en: restaurant?.description_en ?? '',
    commission_percent: String(restaurant?.commission_percent ?? 10),
    rating: String(restaurant?.rating ?? 4.5),
  });
  const [logo, setLogo] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function update(field: keyof typeof form, value: string): void { setForm((current) => ({ ...current, [field]: value })); }
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const parsed = restaurantSchema.safeParse(form);
    if (!parsed.success) { setError(isArabic ? 'راجع الحقول المطلوبة.' : 'Please check the required fields.'); return; }
    setBusy(true); setError('');
    try {
      let logo_url = restaurant?.logo_url ?? 'https://images.pexels.com/photos/5192435/pexels-photo-5192435.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
      if (logo) {
        const extension = logo.name.split('.').pop()?.toLowerCase() || 'jpg';
        const path = `logos/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from('meal-images').upload(path, logo, { contentType: logo.type, upsert: false });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('meal-images').getPublicUrl(path);
        logo_url = data.publicUrl;
      }
      const payload = { ...parsed.data, logo_url, area: 'Old Damietta' };
      const request = restaurant
        ? supabase.from('restaurants').update(payload).eq('id', restaurant.id)
        : supabase.from('restaurants').insert(payload);
      const { error: saveError } = await request;
      if (saveError) throw saveError;
      onSaved(restaurant ? (isArabic ? 'تم حفظ المطعم.' : 'Restaurant saved.') : (isArabic ? 'تمت إضافة المطعم.' : 'Restaurant added.'));
    } catch {
      setError(isArabic ? 'تعذر الحفظ. حاول مرة أخرى.' : 'Could not save. Please try again.');
    } finally { setBusy(false); }
  }
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="admin-modal" onMouseDown={(event) => event.stopPropagation()}>
    <div className="modal-heading"><h2>{restaurant ? (isArabic ? 'تعديل المطعم' : 'Edit restaurant') : (isArabic ? 'مطعم جديد' : 'New restaurant')}</h2><button className="modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
    <form className="admin-form" onSubmit={submit}>
      <div className="checkout-fields">
        <label><span>{isArabic ? 'الاسم (عربي)' : 'Name (Arabic)'}</span><input required value={form.name_ar} onChange={(event) => update('name_ar', event.target.value)} /></label>
        <label><span>{isArabic ? 'الاسم (إنجليزي)' : 'Name (English)'}</span><input required value={form.name_en} onChange={(event) => update('name_en', event.target.value)} /></label>
        <label className="checkout-wide"><span>{isArabic ? 'الوصف (عربي)' : 'Description (Arabic)'}</span><textarea rows={2} required value={form.description_ar} onChange={(event) => update('description_ar', event.target.value)} /></label>
        <label className="checkout-wide"><span>{isArabic ? 'الوصف (إنجليزي)' : 'Description (English)'}</span><textarea rows={2} required value={form.description_en} onChange={(event) => update('description_en', event.target.value)} /></label>
        <label><span>{isArabic ? 'العمولة %' : 'Commission %'}</span><input required type="number" min={0} max={100} step="0.5" value={form.commission_percent} onChange={(event) => update('commission_percent', event.target.value)} /></label>
        <label><span>{isArabic ? 'التقييم' : 'Rating'}</span><input required type="number" min={0} max={5} step="0.1" value={form.rating} onChange={(event) => update('rating', event.target.value)} /></label>
        <label className="receipt-upload checkout-wide"><span>{isArabic ? 'شعار المطعم' : 'Restaurant logo'}</span><span className="upload-box"><UploadBoxIcon size={17} /><strong>{logo ? logo.name : isArabic ? 'اختر صورة' : 'Choose an image'}</strong><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setLogo(event.target.files?.[0] ?? null)} /></span></label>
      </div>
      {error && <p className="form-error">{error}</p>}
      <button className="button button-primary full" disabled={busy}>{busy ? '...' : isArabic ? 'حفظ' : 'Save'}<Check size={16} /></button>
    </form>
  </div></div>;
}

import { Upload as UploadBoxIcon } from 'lucide-react';

function MealsSection({ isArabic, onNotify }: SectionProps) {
  const [restaurants, setRestaurants] = useState<AdminRestaurant[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [meals, setMeals] = useState<AdminMeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminMeal | null>(null);
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    const load = async (): Promise<void> => {
      const { data } = await supabase.from('restaurants').select('*').order('created_at', { ascending: true });
      const list = (data ?? []) as AdminRestaurant[];
      setRestaurants(list);
      setSelectedId((current) => current ?? list[0]?.id ?? null);
      setLoading(false);
    };
    void load();
  }, []);
  const loadMeals = async (restaurantId: string): Promise<void> => {
    setLoading(true);
    const { data } = await supabase.from('restaurant_meals').select('*').eq('restaurant_id', restaurantId).order('created_at', { ascending: true });
    setMeals((data ?? []) as AdminMeal[]);
    setLoading(false);
  };
  useEffect(() => { if (selectedId) void loadMeals(selectedId); }, [selectedId]);
  const selected = restaurants.find((restaurant) => restaurant.id === selectedId) ?? null;
  async function remove(meal: AdminMeal): Promise<void> {
    if (!window.confirm(isArabic ? `حذف "${meal.name_ar}"؟` : `Delete "${meal.name_en}"?`)) return;
    const { error } = await supabase.from('restaurant_meals').delete().eq('id', meal.id);
    if (error) { onNotify(isArabic ? 'تعذر الحذف.' : 'Delete failed.'); return; }
    onNotify(isArabic ? 'تم حذف الوجبة.' : 'Meal deleted.');
    if (selectedId) void loadMeals(selectedId);
  }
  return <div className="admin-section">
    <header className="admin-heading">
      <h1>{isArabic ? 'الوجبات' : 'Meals'}</h1>
      <button className="button button-primary small" disabled={!selectedId} onClick={() => setCreating(true)}><Plus size={15} />{isArabic ? 'إضافة وجبة' : 'Add meal'}</button>
    </header>
    <div className="meals-restaurant-picker">
      {restaurants.map((restaurant) => <button key={restaurant.id} className={restaurant.id === selectedId ? 'active' : ''} onClick={() => setSelectedId(restaurant.id)}><img src={restaurant.logo_url} alt="" />{isArabic ? restaurant.name_ar : restaurant.name_en}</button>)}
    </div>
    {!selectedId && !loading ? <div className="empty-state"><Utensils size={24} /><h3>{isArabic ? 'لا توجد مطاعم بعد' : 'No restaurants yet'}</h3></div>
      : loading ? <div className="admin-table-wrap"><div className="skeleton-card"><div className="skeleton-line long" /><div className="skeleton-line" /><div className="skeleton-line" /></div></div>
        : meals.length ? <div className="admin-meal-grid">{meals.map((meal) => <div className="admin-meal-card" key={meal.id}>
          <img src={meal.image_url} alt="" />
          <div className="admin-meal-info"><strong>{isArabic ? meal.name_ar : meal.name_en}</strong><span>{meal.price} {isArabic ? 'جنيه' : 'EGP'} · {meal.calories} {isArabic ? 'سعر' : 'kcal'}</span></div>
          <div className="admin-meal-actions">
            <button className={`status-pill ${meal.is_available ? 'is-good' : 'is-muted'}`} onClick={async () => { const { error } = await supabase.from('restaurant_meals').update({ is_available: !meal.is_available }).eq('id', meal.id); if (error) { onNotify(isArabic ? 'تعذر التحديث.' : 'Update failed.'); return; } if (selectedId) void loadMeals(selectedId); }}>{meal.is_available ? (isArabic ? 'متاح' : 'Available') : (isArabic ? 'غير متاح' : 'Unavailable')}</button>
            <button aria-label="Edit" onClick={() => setEditing(meal)}><Pencil size={15} /></button>
            <button aria-label="Delete" className="is-danger" onClick={() => void remove(meal)}><Trash2 size={15} /></button>
          </div>
        </div>)}</div>
        : <div className="empty-state"><Utensils size={24} /><h3>{isArabic ? 'لا توجد وجبات لهذا المطعم' : 'No meals for this restaurant'}</h3></div>}
    {(creating || editing) && selected && <MealModal restaurantId={selected.id} meal={editing} isArabic={isArabic} onClose={() => { setCreating(false); setEditing(null); }} onSaved={(message) => { setCreating(false); setEditing(null); onNotify(message); if (selectedId) void loadMeals(selectedId); }} />}
  </div>;
}

function MealModal({ restaurantId, meal, isArabic, onClose, onSaved }: { restaurantId: string; meal: AdminMeal | null; isArabic: boolean; onClose: () => void; onSaved: (message: string) => void }) {
  const [form, setForm] = useState({
    name_ar: meal?.name_ar ?? '',
    name_en: meal?.name_en ?? '',
    description_ar: meal?.description_ar ?? '',
    description_en: meal?.description_en ?? '',
    price: String(meal?.price ?? ''),
    calories: String(meal?.calories ?? ''),
  });
  const [image, setImage] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function update(field: keyof typeof form, value: string): void { setForm((current) => ({ ...current, [field]: value })); }
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const parsed = mealSchema.safeParse(form);
    if (!parsed.success) { setError(isArabic ? 'راجع الحقول المطلوبة.' : 'Please check the required fields.'); return; }
    setBusy(true); setError('');
    try {
      let image_url = meal?.image_url ?? 'https://images.pexels.com/photos/5966140/pexels-photo-5966140.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
      if (image) {
        const extension = image.name.split('.').pop()?.toLowerCase() || 'jpg';
        const path = `meals/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from('meal-images').upload(path, image, { contentType: image.type, upsert: false });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('meal-images').getPublicUrl(path);
        image_url = data.publicUrl;
      }
      const payload = { ...parsed.data, image_url, restaurant_id: restaurantId, is_available: meal?.is_available ?? true };
      const request = meal
        ? supabase.from('restaurant_meals').update(payload).eq('id', meal.id)
        : supabase.from('restaurant_meals').insert(payload);
      const { error: saveError } = await request;
      if (saveError) throw saveError;
      onSaved(meal ? (isArabic ? 'تم حفظ الوجبة.' : 'Meal saved.') : (isArabic ? 'تمت إضافة الوجبة.' : 'Meal added.'));
    } catch {
      setError(isArabic ? 'تعذر الحفظ. حاول مرة أخرى.' : 'Could not save. Please try again.');
    } finally { setBusy(false); }
  }
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="admin-modal" onMouseDown={(event) => event.stopPropagation()}>
    <div className="modal-heading"><h2>{meal ? (isArabic ? 'تعديل الوجبة' : 'Edit meal') : (isArabic ? 'وجبة جديدة' : 'New meal')}</h2><button className="modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
    <form className="admin-form" onSubmit={submit}>
      <div className="checkout-fields">
        <label><span>{isArabic ? 'الاسم (عربي)' : 'Name (Arabic)'}</span><input required value={form.name_ar} onChange={(event) => update('name_ar', event.target.value)} /></label>
        <label><span>{isArabic ? 'الاسم (إنجليزي)' : 'Name (English)'}</span><input required value={form.name_en} onChange={(event) => update('name_en', event.target.value)} /></label>
        <label><span>{isArabic ? 'السعر (جنيه)' : 'Price (EGP)'}</span><input required type="number" min={0} value={form.price} onChange={(event) => update('price', event.target.value)} /></label>
        <label><span>{isArabic ? 'السعرات' : 'Calories'}</span><input required type="number" min={0} value={form.calories} onChange={(event) => update('calories', event.target.value)} /></label>
        <label className="checkout-wide"><span>{isArabic ? 'الوصف (عربي)' : 'Description (Arabic)'}</span><textarea rows={2} required value={form.description_ar} onChange={(event) => update('description_ar', event.target.value)} /></label>
        <label className="checkout-wide"><span>{isArabic ? 'الوصف (إنجليزي)' : 'Description (English)'}</span><textarea rows={2} required value={form.description_en} onChange={(event) => update('description_en', event.target.value)} /></label>
        <label className="receipt-upload checkout-wide"><span>{isArabic ? 'صورة الوجبة' : 'Meal image'}</span><span className="upload-box"><UploadBoxIcon size={17} /><strong>{image ? image.name : isArabic ? 'اختر صورة' : 'Choose an image'}</strong><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] ?? null)} /></span></label>
      </div>
      {error && <p className="form-error">{error}</p>}
      <button className="button button-primary full" disabled={busy}>{busy ? '...' : isArabic ? 'حفظ' : 'Save'}<Check size={16} /></button>
    </form>
  </div></div>;
}

function OrdersSection({ isArabic, onNotify }: SectionProps) {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [restaurants, setRestaurants] = useState<Pick<AdminRestaurant, 'id' | 'name_ar' | 'name_en' | 'commission_percent'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [detail, setDetail] = useState<AdminOrder | null>(null);
  const load = async (): Promise<void> => {
    const [ordersResponse, restaurantsResponse] = await Promise.all([
      supabase.from('orders').select('*, restaurant:restaurants(name_ar, name_en, commission_percent)').order('created_at', { ascending: false }),
      supabase.from('restaurants').select('id, name_ar, name_en, commission_percent'),
    ]);
    if (!ordersResponse.error && ordersResponse.data) setOrders(ordersResponse.data as AdminOrder[]);
    if (!restaurantsResponse.error && restaurantsResponse.data) setRestaurants(restaurantsResponse.data as Pick<AdminRestaurant, 'id' | 'name_ar' | 'name_en' | 'commission_percent'>[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);
  const filtered = filter === 'all' ? orders : orders.filter((order) => order.status === filter);
  async function changeStatus(order: AdminOrder, status: OrderStatus): Promise<void> {
    const { error } = await supabase.from('orders').update({ status }).eq('id', order.id);
    if (error) { onNotify(isArabic ? 'تعذر تحديث الحالة.' : 'Status update failed.'); return; }
    onNotify(isArabic ? `تم التحديث إلى: ${statusLabels[status].ar}` : `Updated to: ${statusLabels[status].en}`);
    setDetail(null);
    void load();
  }
  function exportCsv(): void {
    const rows = [['id', 'restaurant', 'customer', 'phone', 'address', 'notes', 'total_egp', 'status', 'created_at', 'items']];
    for (const order of filtered) {
      rows.push([order.id, order.restaurant ? (isArabic ? order.restaurant.name_ar : order.restaurant.name_en) : '', order.customer_name, order.phone, order.address, order.notes ?? '', String(order.total), order.status, order.created_at, '']);
    }
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ditora-orders.csv';
    link.click();
    URL.revokeObjectURL(url);
  }
  return <div className="admin-section">
    <header className="admin-heading">
      <h1>{isArabic ? 'الطلبات' : 'Orders'}</h1>
      <button className="button button-quiet small" onClick={exportCsv}><Download size={15} />{isArabic ? 'تصدير CSV' : 'Export CSV'}</button>
    </header>
    <div className="status-filters">
      <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>{isArabic ? 'الكل' : 'All'}</button>
      {(Object.keys(statusLabels) as OrderStatus[]).map((status) => <button key={status} className={filter === status ? 'active' : ''} onClick={() => setFilter(status)}>{isArabic ? statusLabels[status].ar : statusLabels[status].en}</button>)}
    </div>
    {loading ? <div className="admin-table-wrap"><div className="skeleton-card"><div className="skeleton-line long" /><div className="skeleton-line" /><div className="skeleton-line" /></div></div>
      : filtered.length ? <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>#</th><th>{isArabic ? 'المطعم' : 'Restaurant'}</th><th>{isArabic ? 'العميل' : 'Customer'}</th><th>{isArabic ? 'الإجمالي' : 'Total'}</th><th>{isArabic ? 'الحالة' : 'Status'}</th><th>{isArabic ? 'العمولة' : 'Commission'}</th><th /></tr></thead>
        <tbody>{filtered.map((order, index) => <tr key={order.id}>
          <td>{index + 1}</td>
          <td>{order.restaurant ? (isArabic ? order.restaurant.name_ar : order.restaurant.name_en) : '—'}</td>
          <td>{order.customer_name}</td>
          <td>{order.total} {isArabic ? 'جنيه' : 'EGP'}</td>
          <td><span className={`status-pill status-${order.status}`}>{isArabic ? statusLabels[order.status].ar : statusLabels[order.status].en}</span></td>
          <td>{order.restaurant && order.status !== 'rejected' ? `${(Number(order.total) * order.restaurant.commission_percent / 100).toFixed(0)} ${isArabic ? 'جنيه' : 'EGP'}` : '—'}</td>
          <td className="admin-cell-actions"><button aria-label="Details" onClick={() => setDetail(order)}><Eye size={15} /></button></td>
        </tr>)}</tbody>
      </table></div>
      : <div className="empty-state"><ShoppingBag size={24} /><h3>{isArabic ? 'لا توجد طلبات' : 'No orders'}</h3></div>}
    {detail && <OrderDetailModal order={detail} isArabic={isArabic} onClose={() => setDetail(null)} onStatus={(status) => void changeStatus(detail, status)} />}
  </div>;
}

function OrderDetailModal({ order, isArabic, onClose, onStatus }: { order: AdminOrder; isArabic: boolean; onClose: () => void; onStatus: (status: OrderStatus) => void }) {
  const [items, setItems] = useState<OrderItem[]>([]);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  useEffect(() => {
    const load = async (): Promise<void> => {
      const { data } = await supabase.from('order_items').select('id, name_snapshot, price_snapshot, quantity').eq('order_id', order.id);
      setItems((data ?? []) as OrderItem[]);
      if (order.receipt_url) {
        const { data: signed } = await supabase.storage.from('receipts').createSignedUrl(order.receipt_url, 600);
        setReceiptUrl(signed?.signedUrl ?? null);
      }
    };
    void load();
  }, [order]);
  const canConfirm = order.status === 'pending_payment' || order.status === 'payment_review';
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="admin-modal admin-order-modal" onMouseDown={(event) => event.stopPropagation()}>
    <div className="modal-heading"><h2>{isArabic ? `طلب ${order.customer_name}` : `Order from ${order.customer_name}`}</h2><button className="modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
    <div className="order-detail-grid">
      <div className="order-detail-info">
        <p><span>{isArabic ? 'الهاتف' : 'Phone'}</span><a href={`tel:${order.phone}`}>{order.phone}</a></p>
        <p><span>{isArabic ? 'العنوان' : 'Address'}</span>{order.address}</p>
        {order.notes && <p><span>{isArabic ? 'ملاحظات' : 'Notes'}</span>{order.notes}</p>}
        <p><span>{isArabic ? 'التاريخ' : 'Date'}</span>{new Date(order.created_at).toLocaleString(isArabic ? 'ar-EG' : 'en-GB')}</p>
        <div className="order-items-list">
          {items.map((item) => <div key={item.id}><b>{item.quantity}×</b> {item.name_snapshot}<i>{Number(item.price_snapshot) * item.quantity} {isArabic ? 'جنيه' : 'EGP'}</i></div>)}
        </div>
        <div className="cart-total"><span>{isArabic ? 'الإجمالي' : 'Total'}</span><strong>{order.total} <small>{isArabic ? 'جنيه' : 'EGP'}</small></strong></div>
        <div className="order-status-actions">
          {canConfirm && <>
            <button className="button button-primary small" onClick={() => onStatus('confirmed')}><Check size={15} />{isArabic ? 'تأكيد الدفع' : 'Confirm payment'}</button>
            <button className="button button-quiet small is-danger" onClick={() => onStatus('rejected')}><X size={15} />{isArabic ? 'رفض' : 'Reject'}</button>
          </>}
          {order.status === 'confirmed' && <button className="button button-primary small" onClick={() => onStatus('preparing')}>{isArabic ? 'بدء التحضير' : 'Start preparing'}</button>}
          {order.status === 'preparing' && <button className="button button-primary small" onClick={() => onStatus('out_for_delivery')}>{isArabic ? 'خارج للتوصيل' : 'Out for delivery'}</button>}
          {order.status === 'out_for_delivery' && <button className="button button-primary small" onClick={() => onStatus('delivered')}>{isArabic ? 'تم التسليم' : 'Mark delivered'}</button>}
        </div>
      </div>
      <div className="order-detail-receipt">
        <span>{isArabic ? 'إيصال الدفع' : 'Payment receipt'}</span>
        {receiptUrl
          ? (order.receipt_url?.toLowerCase().endsWith('.pdf')
            ? <a className="button button-quiet small" href={receiptUrl} target="_blank" rel="noreferrer">{isArabic ? 'فتح الإيصال' : 'Open receipt'}<ArrowRight size={14} /></a>
            : <img src={receiptUrl} alt="Receipt" />)
          : <div className="empty-state"><span>{isArabic ? 'لا يوجد إيصال بعد.' : 'No receipt uploaded yet.'}</span></div>}
      </div>
    </div>
  </div></div>;
}

function SettingsSection({ isArabic, onNotify }: SectionProps) {
  const [whatsapp, setWhatsapp] = useState('');
  const [vodafone, setVodafone] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const load = async (): Promise<void> => {
      const { data } = await supabase.from('settings').select('key, value').in('key', ['whatsapp_number', 'vodafone_number']);
      for (const row of (data ?? []) as { key: string; value: unknown }[]) {
        const value = String(row.value).replaceAll('"', '');
        if (row.key === 'whatsapp_number') setWhatsapp(value);
        if (row.key === 'vodafone_number') setVodafone(value);
      }
      setLoading(false);
    };
    void load();
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    const { error } = await supabase.from('settings').upsert([
      { key: 'whatsapp_number', value: whatsapp },
      { key: 'vodafone_number', value: vodafone },
    ], { onConflict: 'key' });
    setBusy(false);
    if (error) { onNotify(isArabic ? 'تعذر الحفظ.' : 'Save failed.'); return; }
    onNotify(isArabic ? 'تم حفظ الإعدادات.' : 'Settings saved.');
  }
  if (loading) return <div className="admin-section"><div className="skeleton-card"><div className="skeleton-line long" /><div className="skeleton-line" /></div></div>;
  return <div className="admin-section">
    <header className="admin-heading"><h1>{isArabic ? 'الإعدادات' : 'Settings'}</h1></header>
    <form className="admin-form admin-settings-form" onSubmit={submit}>
      <label><span>{isArabic ? 'رقم واتساب' : 'WhatsApp number'}</span><input required type="tel" value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} placeholder="+20xxxxxxxxxx" /></label>
      <label><span>{isArabic ? 'رقم فودافون كاش' : 'Vodafone Cash number'}</span><input required type="tel" value={vodafone} onChange={(event) => setVodafone(event.target.value)} placeholder="+20xxxxxxxxxx" /></label>
      <button className="button button-primary" disabled={busy}>{busy ? '...' : isArabic ? 'حفظ' : 'Save'}<Check size={16} /></button>
    </form>
  </div>;
}
