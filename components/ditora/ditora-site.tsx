'use client';

import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Barcode,
  BellRing,
  BookOpen,
  Bot,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  Clock3,
  Dumbbell,
  HeartPulse,
  Leaf,
  LockKeyhole,
  LogOut,
  Mail,
  Menu,
  MessageCircleMore,
  Moon,
  Phone,
  Play,
  Salad,
  Scale,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Star,
  Sun,
  Target,
  UserRound,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

type Language = 'en' | 'ar';
type Theme = 'light' | 'dark';
type AuthMode = 'login' | 'signup';

type Certificate = {
  id: string;
  title_en: string;
  title_ar: string;
  verified: boolean;
};

type Doctor = {
  id: string;
  name_en: string;
  name_ar: string;
  specialty_en: string;
  specialty_ar: string;
  bio_en: string;
  bio_ar: string;
  years_experience: number;
  price_egp: number;
  rating: number;
  review_count: number;
  photo_url: string;
  whatsapp: string;
  certificates?: Certificate[];
};

type Recipe = {
  id: string;
  title_en: string;
  title_ar: string;
  description_en: string;
  description_ar: string;
  calories: number;
  protein_g: number;
  fiber_g: number;
  prep_minutes: number;
  image_url: string;
};

type Testimonial = {
  id: string;
  name_en: string;
  name_ar: string;
  quote_en: string;
  quote_ar: string;
  result_en: string;
  result_ar: string;
  rating: number;
};

type Profile = {
  id: string;
  full_name: string;
  phone: string;
  age: string;
  gender: string;
  height_cm: string;
  weight_kg: string;
  goal: string;
  area: string;
};

type Copy = {
  nav: {
    story: string;
    services: string;
    doctors: string;
    recipes: string;
    restaurants: string;
    faq: string;
  };
  auth: {
    login: string;
    signup: string;
    welcome: string;
    create: string;
    loginHint: string;
    signupHint: string;
    name: string;
    email: string;
    password: string;
    continue: string;
    createAccount: string;
    switchLogin: string;
    switchSignup: string;
    logout: string;
    profile: string;
    saved: string;
    emailSent: string;
    error: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    highlight: string;
    body: string;
    primary: string;
    secondary: string;
    trust: string;
    floating: string;
    calories: string;
    protein: string;
    fats: string;
    fiber: string;
  };
  common: {
    book: string;
    learn: string;
    viewAll: string;
    start: string;
    readMore: string;
    verified: string;
    online: string;
    from: string;
    egp: string;
    all: string;
    close: string;
    save: string;
    saved: string;
    generalDisclaimer: string;
  };
  about: {
    eyebrow: string;
    title: string;
    body: string;
    quote: string;
    statOne: string;
    statTwo: string;
    statThree: string;
  };
  services: {
    eyebrow: string;
    title: string;
    body: string;
    items: { title: string; body: string; icon: string }[];
  };
  timeline: {
    eyebrow: string;
    title: string;
    body: string;
    items: { title: string; body: string }[];
  };
  doctors: {
    eyebrow: string;
    title: string;
    body: string;
    availability: string;
    viewProfile: string;
  };
  earlyBird: {
    eyebrow: string;
    title: string;
    body: string;
    spots: string;
    cta: string;
    note: string;
  };
  recipes: {
    eyebrow: string;
    title: string;
    body: string;
    minutes: string;
    kcal: string;
    protein: string;
    fiber: string;
  };
  testimonials: {
    eyebrow: string;
    title: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    items: { q: string; a: string }[];
  };
  footer: {
    body: string;
    explore: string;
    contact: string;
    area: string;
    copyright: string;
  };
  profile: {
    title: string;
    subtitle: string;
    name: string;
    phone: string;
    age: string;
    gender: string;
    height: string;
    weight: string;
    goal: string;
    area: string;
    goalPlaceholder: string;
    save: string;
    empty: string;
  };
};

const copy: Record<Language, Copy> = {
  en: {
    nav: { story: 'Our approach', services: 'What we offer', doctors: 'Nutritionists', recipes: 'Recipes', restaurants: 'Restaurants', faq: 'FAQ' },
    auth: {
      login: 'Log in', signup: 'Sign up', welcome: 'Welcome back', create: 'Create your DITORA account',
      loginHint: 'Your next healthy habit is closer than you think.', signupHint: 'Save your progress and stay connected to your care team.',
      name: 'Full name', email: 'Email address', password: 'Password', continue: 'Continue', createAccount: 'Create account',
      switchLogin: 'Already have an account? Log in', switchSignup: 'New to DITORA? Create an account', logout: 'Log out', profile: 'My profile',
      saved: 'Your profile is saved.', emailSent: 'Account created. You can now continue.', error: 'Something went wrong. Please check your details and try again.',
    },
    hero: {
      eyebrow: 'Nutrition care, made personal', title: 'Eat well.', highlight: 'Feel great.',
      body: 'A kinder way to build healthier routines with trusted nutritionists, thoughtful plans, and support that fits real life.',
      primary: 'Book a consultation', secondary: 'Explore DITORA', trust: 'Designed for your everyday', floating: 'Your daily balance', calories: 'Calories', protein: 'Protein', fats: 'Fats', fiber: 'Fiber',
    },
    common: { book: 'Book consultation', learn: 'Learn more', viewAll: 'View all', start: 'Start your journey', readMore: 'Read more', verified: 'Verified', online: 'Online today', from: 'From', egp: 'EGP', all: 'All', close: 'Close', save: 'Save changes', saved: 'Saved', generalDisclaimer: 'General awareness only, not a substitute for your doctor.' },
    about: { eyebrow: 'A better relationship with food', title: 'Small choices. Lasting change.', body: 'DITORA brings nutrition care closer to home in Old Damietta. No extreme rules, no one-size-fits-all plans—just clear guidance from people who listen.', quote: 'The best plan is the one that makes space for your actual life.', statOne: 'Personal care', statTwo: 'Real conversations', statThree: 'Steady progress' },
    services: {
      eyebrow: 'Everything in one place', title: 'More than a meal plan.', body: 'A calm, connected space for the choices that make you feel like yourself again.',
      items: [
        { title: 'Smart appointment booking', body: 'Find the right nutritionist and an appointment that fits your week.', icon: 'calendar' },
        { title: 'Personal meal plans', body: 'Practical guidance shaped around your goal, preferences, and routine.', icon: 'plan' },
        { title: 'Progress tracking', body: 'See your wins clearly with gentle check-ins and meaningful milestones.', icon: 'progress' },
        { title: 'WhatsApp communication', body: 'Keep support close with a simple line to your nutritionist.', icon: 'chat' },
        { title: 'Healthy recipe library', body: 'Fresh ideas with the nutrition details you actually need.', icon: 'recipe' },
        { title: 'AI nutrition assistant', body: 'General nutrition guidance, available whenever a question comes up.', icon: 'ai' },
        { title: 'Barcode scanner', body: 'Understand everyday products at a glance while you shop.', icon: 'barcode' },
        { title: 'Reminders & shopping lists', body: 'Turn good intentions into simple, repeatable actions.', icon: 'reminder' },
        { title: 'Books & healthy restaurants', body: 'A thoughtful corner for stories, meals, and local choices.', icon: 'book' },
      ],
    },
    timeline: {
      eyebrow: 'Your path, simplified', title: 'A little support goes a long way.', body: 'Start where you are. We will help you find the next right step.',
      items: [
        { title: 'Book', body: 'Choose a nutritionist and a time that works for you.' },
        { title: 'Talk', body: 'Share what you need in a private online consultation.' },
        { title: 'Get your plan', body: 'Leave with clear, personal guidance you can actually use.' },
        { title: 'Track progress', body: 'Check in, adjust, and celebrate the changes that stay.' },
      ],
    },
    doctors: { eyebrow: 'Meet your care team', title: 'People who make healthy feel possible.', body: 'Browse our launch team of nutritionists serving Old Damietta online.', availability: 'Available for online care', viewProfile: 'View profile' },
    earlyBird: { eyebrow: 'A little welcome from us', title: 'The first five journeys are half price.', body: 'Be one of the first clients to start with DITORA and enjoy 50% off your first consultation.', spots: 'spots left', cta: 'Save my place', note: 'Early-bird offer applies after a paid booking is confirmed.' },
    recipes: { eyebrow: 'Good food, made simple', title: 'A taste of what is ahead.', body: 'Fresh inspiration for days when you want something nourishing without the overthinking.', minutes: 'min', kcal: 'kcal', protein: 'protein', fiber: 'fiber' },
    testimonials: { eyebrow: 'Kind words from the community', title: 'Progress feels better together.' },
    faq: { eyebrow: 'Questions, answered', title: 'A calmer way to get started.', items: [
      { q: 'Is DITORA available in my area?', a: 'We are starting in Old Damietta, with plans to expand thoughtfully to more areas across Damietta and Egypt.' },
      { q: 'Are consultations online?', a: 'Yes. DITORA connects you with nutritionists through online consultations, so care fits more easily into your day.' },
      { q: 'Do I need to follow a strict diet?', a: 'No. Our approach is based on practical habits and personal guidance rather than extreme rules.' },
      { q: 'Can I talk to someone before booking?', a: 'Yes. Use the WhatsApp button to ask a general question or create an account to prepare for your first consultation.' },
    ] },
    footer: { body: 'Thoughtful nutrition care for real life, starting in Old Damietta.', explore: 'Explore', contact: 'Contact', area: 'Serving Old Damietta, Damietta', copyright: '© 2026 DITORA. Eat well. Feel great.' },
    profile: { title: 'Your DITORA profile', subtitle: 'Keep your details ready for a more personal care experience.', name: 'Full name', phone: 'Phone number', age: 'Age', gender: 'Gender', height: 'Height (cm)', weight: 'Weight (kg)', goal: 'Your goal', area: 'Area', goalPlaceholder: 'Lose weight, gain weight, maintain...', save: 'Save profile', empty: 'Complete your profile when you are ready.' },
  },
  ar: {
    nav: { story: 'نهجنا', services: 'ماذا نقدم', doctors: 'الأخصائيون', recipes: 'وصفات', restaurants: 'المطاعم الصحية', faq: 'الأسئلة الشائعة' },
    auth: {
      login: 'تسجيل الدخول', signup: 'إنشاء حساب', welcome: 'مرحباً بعودتك', create: 'أنشئ حسابك في ديتورا', loginHint: 'خطوتك التالية نحو عادة صحية أقرب مما تتخيل.', signupHint: 'احفظ تقدمك وابقَ على تواصل مع فريق الرعاية.',
      name: 'الاسم بالكامل', email: 'البريد الإلكتروني', password: 'كلمة المرور', continue: 'متابعة', createAccount: 'إنشاء الحساب', switchLogin: 'لديك حساب بالفعل؟ سجّل الدخول', switchSignup: 'جديد في ديتورا؟ أنشئ حساباً', logout: 'تسجيل الخروج', profile: 'ملفي الشخصي',
      saved: 'تم حفظ ملفك الشخصي.', emailSent: 'تم إنشاء الحساب ويمكنك المتابعة الآن.', error: 'حدث خطأ. راجع بياناتك وحاول مرة أخرى.',
    },
    hero: {
      eyebrow: 'رعاية غذائية تناسبك', title: 'كُل جيداً.', highlight: 'عِش أفضل.',
      body: 'طريقة ألطف لبناء عادات صحية مع أخصائيين موثوقين وخطط عملية ودعم ينسجم مع حياتك الحقيقية.',
      primary: 'احجز استشارتك', secondary: 'اكتشف ديتورا', trust: 'مصمم ليومك الحقيقي', floating: 'توازنك اليومي', calories: 'سعر حراري', protein: 'بروتين', fats: 'دهون', fiber: 'ألياف',
    },
    common: { book: 'احجز استشارة', learn: 'اعرف المزيد', viewAll: 'عرض الكل', start: 'ابدأ رحلتك', readMore: 'اقرأ المزيد', verified: 'موثّق', online: 'متاح اليوم', from: 'يبدأ من', egp: 'جنيه', all: 'الكل', close: 'إغلاق', save: 'حفظ التغييرات', saved: 'تم الحفظ', generalDisclaimer: 'للتوعية العامة فقط، ولا يغني عن استشارة طبيبك.' },
    about: { eyebrow: 'علاقة أفضل مع الطعام', title: 'اختيارات صغيرة. تغيير يدوم.', body: 'تقرّب ديتورا الرعاية الغذائية منك في دمياط القديمة. لا قواعد قاسية ولا خطط واحدة للجميع، بل إرشاد واضح من أشخاص يستمعون إليك.', quote: 'أفضل خطة هي التي تترك مساحة لحياتك الحقيقية.', statOne: 'رعاية شخصية', statTwo: 'محادثات حقيقية', statThree: 'تقدم ثابت' },
    services: {
      eyebrow: 'كل شيء في مكان واحد', title: 'أكثر من مجرد خطة غذائية.', body: 'مساحة هادئة ومتصلة للقرارات التي تساعدك على استعادة شعورك بنفسك.',
      items: [
        { title: 'حجز ذكي للمواعيد', body: 'اعثر على أخصائي التغذية والموعد المناسب لأسبوعك.', icon: 'calendar' },
        { title: 'خطط غذائية شخصية', body: 'إرشادات عملية تناسب هدفك وتفضيلاتك وروتينك.', icon: 'plan' },
        { title: 'متابعة التقدم', body: 'شاهد إنجازاتك بوضوح مع متابعات خفيفة ومحطات مهمة.', icon: 'progress' },
        { title: 'تواصل عبر واتساب', body: 'احتفظ بالدعم قريباً من خلال خط بسيط مع أخصائيك.', icon: 'chat' },
        { title: 'مكتبة وصفات صحية', body: 'أفكار طازجة مع التفاصيل الغذائية التي تحتاجها فعلاً.', icon: 'recipe' },
        { title: 'مساعد غذائي ذكي', body: 'إرشاد غذائي عام متاح عندما يخطر ببالك سؤال.', icon: 'ai' },
        { title: 'ماسح الباركود', body: 'افهم المنتجات اليومية بسرعة أثناء التسوق.', icon: 'barcode' },
        { title: 'تذكيرات وقوائم مشتريات', body: 'حوّل النوايا الجيدة إلى خطوات بسيطة تتكرر.', icon: 'reminder' },
        { title: 'كتب ومطاعم صحية', body: 'ركن لطيف للقصص والوجبات والاختيارات المحلية.', icon: 'book' },
      ],
    },
    timeline: { eyebrow: 'رحلتك أصبحت أبسط', title: 'قليل من الدعم يصنع فرقاً كبيراً.', body: 'ابدأ من مكانك، وسنساعدك على الخطوة المناسبة التالية.', items: [
      { title: 'احجز', body: 'اختر أخصائي التغذية والموعد الذي يناسبك.' }, { title: 'تحدث', body: 'شارك احتياجاتك في استشارة خاصة عبر الإنترنت.' }, { title: 'استلم خطتك', body: 'غادر بإرشادات واضحة وشخصية يمكنك تطبيقها.' }, { title: 'تابع تقدمك', body: 'راجع وعدّل واحتفل بالتغييرات التي تستمر.' },
    ] },
    doctors: { eyebrow: 'تعرّف على فريق الرعاية', title: 'أشخاص يجعلون الصحة ممكنة.', body: 'تصفح فريق الإطلاق من أخصائيي التغذية لخدمة دمياط القديمة أونلاين.', availability: 'متاحون للرعاية أونلاين', viewProfile: 'عرض الملف' },
    earlyBird: { eyebrow: 'هدية ترحيب صغيرة', title: 'أول خمس رحلات بنصف السعر.', body: 'كن من أوائل عملاء ديتورا واحصل على خصم ٥٠٪ على أول استشارة.', spots: 'أماكن متبقية', cta: 'احجز مكانك', note: 'يسري العرض بعد تأكيد الحجز المدفوع.' },
    recipes: { eyebrow: 'طعام جيد ببساطة', title: 'لمحة من القادم.', body: 'إلهام طازج للأيام التي تريد فيها شيئاً مغذياً بدون تفكير زائد.', minutes: 'دقيقة', kcal: 'سعر', protein: 'بروتين', fiber: 'ألياف' },
    testimonials: { eyebrow: 'كلمات طيبة من مجتمعنا', title: 'التقدم أجمل معاً.' },
    faq: { eyebrow: 'إجابات عن أسئلتك', title: 'طريقة أهدأ للبدء.', items: [
      { q: 'هل ديتورا متاحة في منطقتي؟', a: 'نبدأ من دمياط القديمة، مع خطة للتوسع بعناية إلى مناطق أكثر في دمياط ومصر.' }, { q: 'هل الاستشارات أونلاين؟', a: 'نعم. تربطك ديتورا بأخصائيي التغذية من خلال استشارات عبر الإنترنت لتناسب يومك بسهولة.' }, { q: 'هل أحتاج لاتباع حمية صارمة؟', a: 'لا. نهجنا يعتمد على عادات عملية وإرشاد شخصي بدلاً من القواعد القاسية.' }, { q: 'هل يمكنني التحدث مع أحد قبل الحجز؟', a: 'نعم. استخدم زر واتساب لسؤال عام أو أنشئ حساباً للاستعداد لأول استشارة.' },
    ] },
    footer: { body: 'رعاية غذائية واعية للحياة الحقيقية، تبدأ من دمياط القديمة.', explore: 'اكتشف', contact: 'تواصل', area: 'نخدم دمياط القديمة، دمياط', copyright: '© ٢٠٢٦ ديتورا. كُل جيداً. عِش أفضل.' },
    profile: { title: 'ملفك في ديتورا', subtitle: 'احتفظ ببياناتك جاهزة لتجربة رعاية أكثر خصوصية.', name: 'الاسم بالكامل', phone: 'رقم الهاتف', age: 'العمر', gender: 'النوع', height: 'الطول (سم)', weight: 'الوزن (كجم)', goal: 'هدفك', area: 'المنطقة', goalPlaceholder: 'خسارة وزن، زيادة وزن، تثبيت...', save: 'حفظ الملف', empty: 'أكمل ملفك الشخصي عندما تكون مستعداً.' },
  },
};

const fallbackDoctors: Doctor[] = [
  { id: 'sara', name_en: 'Dr. Sara El-Masry', name_ar: 'د. سارة المصري', specialty_en: 'Clinical Nutrition', specialty_ar: 'تغذية علاجية', bio_en: 'A calm, practical approach to sustainable weight goals and everyday energy.', bio_ar: 'نهج عملي وهادئ للوصول إلى أهداف وزن مستدامة وطاقة أفضل كل يوم.', years_experience: 9, price_egp: 450, rating: 4.9, review_count: 87, photo_url: 'https://images.pexels.com/photos/20002955/pexels-photo-20002955.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', whatsapp: '+20XXXXXXXXXX', certificates: [{ id: 'sara-cert', title_en: 'Clinical Nutrition Diploma', title_ar: 'دبلومة التغذية العلاجية', verified: true }] },
  { id: 'omar', name_en: 'Dr. Omar Hassan', name_ar: 'د. عمر حسن', specialty_en: 'Lifestyle Nutrition', specialty_ar: 'تغذية ونمط حياة', bio_en: 'Evidence-led guidance for better routines, balanced meals, and long-term progress.', bio_ar: 'إرشادات مبنية على الدليل لعادات أفضل ووجبات متوازنة وتقدم طويل المدى.', years_experience: 7, price_egp: 350, rating: 4.8, review_count: 64, photo_url: 'https://images.pexels.com/photos/15319021/pexels-photo-15319021.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', whatsapp: '+20XXXXXXXXXX', certificates: [{ id: 'omar-cert', title_en: 'Lifestyle Medicine Certificate', title_ar: 'شهادة طب نمط الحياة', verified: true }] },
  { id: 'mona', name_en: 'Dr. Mona Adel', name_ar: 'د. منى عادل', specialty_en: 'Family Nutrition', specialty_ar: 'تغذية الأسرة', bio_en: 'Warm, family-friendly nutrition support for healthier homes and happier habits.', bio_ar: 'دعم غذائي دافئ يناسب الأسرة لبناء بيت أكثر صحة وعادات أسعد.', years_experience: 11, price_egp: 500, rating: 5, review_count: 102, photo_url: 'https://images.pexels.com/photos/7904457/pexels-photo-7904457.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', whatsapp: '+20XXXXXXXXXX', certificates: [{ id: 'mona-cert', title_en: 'Family Health Nutrition', title_ar: 'تغذية وصحة الأسرة', verified: true }] },
];

const fallbackRecipes: Recipe[] = [
  { id: 'green', title_en: 'Green garden bowl', title_ar: 'طبق الحديقة الأخضر', description_en: 'A bright bowl of grains, greens, and crunchy vegetables for a satisfying everyday meal.', description_ar: 'طبق مشبع من الحبوب والخضروات الورقية والخضروات المقرمشة لوجبة يومية متوازنة.', calories: 420, protein_g: 18, fiber_g: 11, prep_minutes: 20, image_url: 'https://images.pexels.com/photos/5966140/pexels-photo-5966140.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' },
  { id: 'lentil', title_en: 'Warm lentil table', title_ar: 'عدس دافئ بالخضروات', description_en: 'Comforting lentils with herbs and seasonal vegetables, rich in fiber and plant protein.', description_ar: 'عدس دافئ بالأعشاب والخضروات الموسمية، غني بالألياف والبروتين النباتي.', calories: 360, protein_g: 20, fiber_g: 14, prep_minutes: 30, image_url: 'https://images.pexels.com/photos/13788766/pexels-photo-13788766.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' },
  { id: 'citrus', title_en: 'Citrus yogurt crunch', title_ar: 'زبادي بالحمضيات والبذور', description_en: 'Creamy yogurt, citrus, and seeds for a quick breakfast or calm afternoon reset.', description_ar: 'زبادي كريمي مع الحمضيات والبذور لفطور سريع أو استراحة خفيفة.', calories: 280, protein_g: 15, fiber_g: 6, prep_minutes: 8, image_url: 'https://images.pexels.com/photos/248459/pexels-photo-248459.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' },
];

const fallbackTestimonials: Testimonial[] = [
  { id: 'one', name_en: 'Mariam, Old Damietta', name_ar: 'مريم، دمياط القديمة', quote_en: 'I finally found a plan that fits my real routine, not an imaginary perfect one.', quote_ar: 'أخيراً وجدت خطة تناسب روتيني الحقيقي، وليس حياة مثالية غير موجودة.', result_en: 'More energy in 3 weeks', result_ar: 'طاقة أكثر خلال ٣ أسابيع', rating: 5 },
  { id: 'two', name_en: 'Ahmed, Damietta', name_ar: 'أحمد، دمياط', quote_en: 'The follow-up made staying consistent feel simple and human.', quote_ar: 'المتابعة جعلت الاستمرار أسهل وأكثر إنسانية.', result_en: 'A calmer relationship with food', result_ar: 'علاقة أهدأ مع الطعام', rating: 5 },
  { id: 'three', name_en: 'Nour, Old Damietta', name_ar: 'نور، دمياط القديمة', quote_en: 'Clear advice, kind support, and no confusing rules.', quote_ar: 'نصائح واضحة ودعم لطيف وبدون قواعد مربكة.', result_en: 'Healthy habits that stayed', result_ar: 'عادات صحية استمرت', rating: 5 },
];

const serviceIcons: Record<string, typeof CalendarDays> = {
  calendar: CalendarDays,
  plan: Salad,
  progress: Activity,
  chat: MessageCircleMore,
  recipe: Utensils,
  ai: Bot,
  barcode: Barcode,
  reminder: BellRing,
  book: BookOpen,
};

function localize<T extends Record<string, unknown>>(item: T, key: string, language: Language): string {
  const value = item[`${key}_${language}`];
  return typeof value === 'string' ? value : '';
}

function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 24 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-70px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default function DitoraSite() {
  const [language, setLanguage] = useState<Language>('en');
  const [theme, setTheme] = useState<Theme>('light');
  const [menuOpen, setMenuOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>(fallbackDoctors);
  const [recipes, setRecipes] = useState<Recipe[]>(fallbackRecipes);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(fallbackTestimonials);
  const [earlyBirdSpots, setEarlyBirdSpots] = useState(5);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [toast, setToast] = useState('');
  const [faqOpen, setFaqOpen] = useState(0);
  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const t = copy[language];
  const isArabic = language === 'ar';
  const DirectionArrow = isArabic ? ArrowLeft : ArrowRight;

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem('ditora-language');
    const savedTheme = window.localStorage.getItem('ditora-theme');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (savedLanguage === 'ar' || savedLanguage === 'en') setLanguage(savedLanguage);
    setTheme(savedTheme === 'dark' || (!savedTheme && systemDark) ? 'dark' : 'light');
  }, []);

  useEffect(() => {
    window.localStorage.setItem('ditora-language', language);
    window.localStorage.setItem('ditora-theme', theme);
    document.documentElement.dir = isArabic ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [isArabic, language, theme]);

  useEffect(() => {
    let active = true;
    const loadContent = async (): Promise<void> => {
      const [doctorResponse, recipeResponse, testimonialResponse, settingsResponse] = await Promise.all([
        supabase.from('doctors').select('*, certificates(*)').eq('available', true).order('rating', { ascending: false }),
        supabase.from('recipes').select('*').eq('featured', true).order('created_at', { ascending: true }),
        supabase.from('testimonials').select('*').order('created_at', { ascending: true }),
        supabase.from('settings').select('key, value').in('key', ['early_bird_spots']),
      ]);
      if (!active) return;
      if (!doctorResponse.error && doctorResponse.data?.length) setDoctors(doctorResponse.data as Doctor[]);
      if (!recipeResponse.error && recipeResponse.data?.length) setRecipes(recipeResponse.data as Recipe[]);
      if (!testimonialResponse.error && testimonialResponse.data?.length) setTestimonials(testimonialResponse.data as Testimonial[]);
      if (!settingsResponse.error && settingsResponse.data?.length) {
        const spotSetting = settingsResponse.data.find((item: { key: string }) => item.key === 'early_bird_spots');
        const parsed = Number(spotSetting?.value);
        if (Number.isFinite(parsed)) setEarlyBirdSpots(parsed);
      }
    };
    void loadContent();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const loadCurrentSession = async (): Promise<void> => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        setSession(data.session);
        if (data.session?.user) await loadProfile(data.session.user.id);
      } catch {
        setSession(null);
      }
    };
    void loadCurrentSession();
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      void (async () => {
        if (nextSession?.user) await loadProfile(nextSession.user.id);
        else setProfile(null);
      })();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (testimonials.length < 2) return;
    const interval = window.setInterval(() => setTestimonialIndex((current) => (current + 1) % testimonials.length), 5200);
    return () => window.clearInterval(interval);
  }, [testimonials.length]);

  const currentTestimonial = testimonials[testimonialIndex] ?? fallbackTestimonials[0];
  const localizedDoctorName = (doctor: Doctor): string => language === 'ar' ? doctor.name_ar : doctor.name_en;
  const localizedDoctorSpecialty = (doctor: Doctor): string => language === 'ar' ? doctor.specialty_ar : doctor.specialty_en;
  const localizedDoctorBio = (doctor: Doctor): string => language === 'ar' ? doctor.bio_ar : doctor.bio_en;

  async function loadProfile(userId: string): Promise<void> {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (data) {
      setProfile({
        id: data.id,
        full_name: data.full_name ?? '', phone: data.phone ?? '', age: data.age?.toString() ?? '', gender: data.gender ?? '',
        height_cm: data.height_cm?.toString() ?? '', weight_kg: data.weight_kg?.toString() ?? '', goal: data.goal ?? '', area: data.area ?? '',
      });
    }
  }

  function openBooking(doctor?: Doctor): void {
    if (doctor) setSelectedDoctor(doctor);
    if (!session) {
      setAuthMode('signup');
      setToast(isArabic ? 'أنشئ حساباً للبدء بحجز استشارتك.' : 'Create an account to start your consultation journey.');
      return;
    }
    setToast(isArabic ? 'حسابك جاهز. الحجز الذكي والدفع عبر فودافون كاش سيصلان في المرحلة التالية.' : 'Your account is ready. Smart booking and Vodafone Cash checkout arrive in the next phase.');
  }

  async function signOut(): Promise<void> {
    await supabase.auth.signOut();
    setProfileOpen(false);
    setToast(t.auth.logout);
  }

  function scrollTo(id: string): void {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <main className="ditora-shell">
      <header className="site-header">
        <div className="container header-inner">
          <button className="brand" onClick={() => scrollTo('top')} aria-label="DITORA home">
            <span className="brand-mark"><Leaf size={18} strokeWidth={2.5} /></span>
            <span>DITORA</span>
            <small>Eat Well · Feel Great</small>
          </button>
          <nav className={`desktop-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Primary navigation">
            <button onClick={() => scrollTo('approach')}>{t.nav.story}</button>
            <button onClick={() => scrollTo('services')}>{t.nav.services}</button>
            <button onClick={() => scrollTo('doctors')}>{t.nav.doctors}</button>
            <button onClick={() => scrollTo('recipes')}>{t.nav.recipes}</button>
            <a href="/restaurants">{t.nav.restaurants}</a>
            <button onClick={() => scrollTo('faq')}>{t.nav.faq}</button>
          </nav>
          <div className="header-actions">
            <button className="lang-toggle" onClick={() => setLanguage(isArabic ? 'en' : 'ar')} aria-label="Toggle language">
              {isArabic ? 'EN' : 'عربي'}
            </button>
            <button className="icon-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle dark mode">
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            {session ? (
              <button className="profile-button" onClick={() => setProfileOpen(true)}><CircleUserRound size={17} /><span>{profile?.full_name || t.auth.profile}</span></button>
            ) : <button className="header-login" onClick={() => setAuthMode('login')}>{t.auth.login}</button>}
            <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
          </div>
        </div>
      </header>

      <section className="hero-section" id="top">
        <div className="hero-wash" />
        <div className="container hero-grid">
          <Reveal className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" />{t.hero.eyebrow}</div>
            <h1>{t.hero.title}<br /><em>{t.hero.highlight}</em></h1>
            <p className="hero-text">{t.hero.body}</p>
            <div className="hero-actions">
              <button className="button button-primary" onClick={() => openBooking()}>{t.hero.primary}<ArrowUpRight size={17} /></button>
              <button className="button button-quiet" onClick={() => scrollTo('services')}><Play size={15} fill="currentColor" />{t.hero.secondary}</button>
            </div>
            <div className="hero-trust"><span><ShieldCheck size={16} />{t.hero.trust}</span><span><MapPinIcon />Old Damietta</span></div>
          </Reveal>
          <Reveal className="hero-visual" delay={0.12}>
            <div className="hero-image-wrap">
              <img src="https://images.pexels.com/photos/5966140/pexels-photo-5966140.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Colorful fresh vegetables in a bowl" />
              <div className="hero-image-tint" />
              <div className="hero-caption"><span>{t.hero.floating}</span><strong>{isArabic ? 'طبقك، بطريقتك' : 'Your plate, your way'}</strong></div>
            </div>
            <motion.div className="nutrition-float" animate={{ y: [0, -10, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
              <div className="float-heading"><span className="mini-leaf"><Leaf size={13} /></span><span>{t.hero.floating}</span></div>
              <div className="float-metrics"><Metric value="420" label={t.hero.calories} /><Metric value="18g" label={t.hero.protein} /><Metric value="14g" label={t.hero.fats} /><Metric value="11g" label={t.hero.fiber} /></div>
            </motion.div>
            <div className="hero-stamp"><span>24/7</span><small>{isArabic ? 'دعم أونلاين' : 'online care'}</small></div>
          </Reveal>
        </div>
        <div className="hero-scroll">{isArabic ? 'اكتشف المزيد' : 'Scroll to explore'}<span /></div>
      </section>

      <section className="trust-strip"><div className="container trust-items"><TrustItem icon={<BadgeCheck size={18} />} text={isArabic ? 'أخصائيون موثوقون' : 'Certified nutritionists'} /><TrustItem icon={<Clock3 size={18} />} text={isArabic ? 'أونلاين ٢٤/٧' : 'Online 24 / 7'} /><TrustItem icon={<HeartPulse size={18} />} text={isArabic ? 'خطط شخصية' : 'Personal plans'} /><TrustItem icon={<Users size={18} />} text={isArabic ? 'دعم مستمر' : 'Lifestyle support'} /></div></section>

      <section className="about-section section-space" id="approach">
        <div className="container about-grid">
          <Reveal className="about-image-col"><div className="about-image-frame"><img src="https://images.pexels.com/photos/5677721/pexels-photo-5677721.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Hands holding a bowl of fresh vegetables" /><div className="image-note"><Leaf size={17} /><span>{isArabic ? 'صحة تبدأ من طبقك' : 'Health starts on your plate'}</span></div></div><div className="blob blob-one" /></Reveal>
          <Reveal className="about-copy" delay={0.1}><div className="eyebrow"><span className="eyebrow-line" />{t.about.eyebrow}</div><h2>{t.about.title}</h2><p>{t.about.body}</p><blockquote>“{t.about.quote}”</blockquote><div className="about-stats"><Stat title={t.about.statOne} icon={<HeartPulse size={18} />} /><Stat title={t.about.statTwo} icon={<MessageCircleMore size={18} />} /><Stat title={t.about.statThree} icon={<Target size={18} />} /></div><button className="text-link" onClick={() => scrollTo('services')}>{t.common.learn}<DirectionArrow size={17} /></button></Reveal>
        </div>
      </section>

      <section className="services-section section-space" id="services"><div className="container"><Reveal className="section-intro"><div className="eyebrow"><span className="eyebrow-line" />{t.services.eyebrow}</div><h2>{t.services.title}</h2><p>{t.services.body}</p></Reveal><div className="service-grid">{t.services.items.map((item, index) => { const Icon = serviceIcons[item.icon] ?? Sparkles; return <Reveal key={item.title} delay={index * 0.04}><motion.button className={`service-card service-${index + 1}`} whileHover={{ y: -8 }} onClick={() => index === 0 ? openBooking() : setToast(isArabic ? 'هذه الميزة ستتوفر قريباً ضمن رحلة ديتورا.' : 'This feature is coming soon as part of your DITORA journey.')}><span className="service-icon"><Icon size={21} /></span><span className="service-number">0{index + 1}</span><strong>{item.title}</strong><span>{item.body}</span><ArrowUpRight size={17} className="service-arrow" /></motion.button></Reveal>; })}</div></div></section>

      <section className="timeline-section section-space"><div className="container"><Reveal className="section-intro centered"><div className="eyebrow"><span className="eyebrow-line" />{t.timeline.eyebrow}</div><h2>{t.timeline.title}</h2><p>{t.timeline.body}</p></Reveal><div className="timeline">{t.timeline.items.map((item, index) => <Reveal key={item.title} delay={index * 0.08} className="timeline-item"><div className="timeline-icon">{index === 0 ? <CalendarDays size={19} /> : index === 1 ? <MessageCircleMore size={19} /> : index === 2 ? <Salad size={19} /> : <Activity size={19} />}</div><div className="timeline-line" /><span>0{index + 1}</span><h3>{item.title}</h3><p>{item.body}</p></Reveal>)}</div></div></section>

      <section className="doctors-section section-space" id="doctors"><div className="container"><Reveal className="section-intro doctors-heading"><div><div className="eyebrow"><span className="eyebrow-line" />{t.doctors.eyebrow}</div><h2>{t.doctors.title}</h2><p>{t.doctors.body}</p></div><button className="outline-button" onClick={() => setToast(isArabic ? 'سيتم فتح دليل الخبراء الكامل في المرحلة التالية.' : 'The full expert directory opens in the next phase.')}>{t.common.viewAll}<ArrowUpRight size={16} /></button></Reveal><div className="doctor-grid">{doctors.slice(0, 3).map((doctor, index) => <Reveal key={doctor.id} delay={index * 0.08}><DoctorCard doctor={doctor} language={language} copy={t} onBook={() => openBooking(doctor)} onView={() => setSelectedDoctor(doctor)} /></Reveal>)}</div></div></section>

      <section className="offer-section"><div className="container"><Reveal className="offer-card"><div className="offer-sun"><Sparkles size={25} /></div><div className="offer-copy"><div className="eyebrow light"><span className="eyebrow-line" />{t.earlyBird.eyebrow}</div><h2>{t.earlyBird.title}</h2><p>{t.earlyBird.body}</p><small>{t.earlyBird.note}</small></div><div className="offer-side"><div className="offer-count"><strong>{earlyBirdSpots}</strong><span>{t.earlyBird.spots}</span></div><button className="button button-cream" onClick={() => openBooking()}>{t.earlyBird.cta}<ArrowUpRight size={17} /></button></div></Reveal></div></section>

      <section className="recipes-section section-space" id="recipes"><div className="container"><Reveal className="section-intro doctors-heading"><div><div className="eyebrow"><span className="eyebrow-line" />{t.recipes.eyebrow}</div><h2>{t.recipes.title}</h2><p>{t.recipes.body}</p></div><button className="outline-button" onClick={() => setToast(isArabic ? 'مكتبة الوصفات الكاملة ستتوفر في المرحلة الثالثة.' : 'The full recipe library opens in Phase 3.')}>{t.common.viewAll}<ArrowUpRight size={16} /></button></Reveal><div className="recipe-grid">{recipes.slice(0, 3).map((recipe, index) => <Reveal key={recipe.id} delay={index * 0.07}><RecipeCard recipe={recipe} language={language} copy={t} onClick={() => setToast(isArabic ? 'تفاصيل الوصفة الكاملة ستتوفر قريباً.' : 'Full recipe details are coming soon.')} /></Reveal>)}</div><p className="disclaimer">{t.common.generalDisclaimer}</p></div></section>

      <section className="testimonial-section section-space"><div className="container testimonial-layout"><Reveal className="testimonial-intro"><div className="eyebrow"><span className="eyebrow-line" />{t.testimonials.eyebrow}</div><h2>{t.testimonials.title}</h2><div className="quote-mark">“</div><div className="slider-buttons"><button onClick={() => setTestimonialIndex((testimonialIndex - 1 + testimonials.length) % testimonials.length)} aria-label="Previous testimonial"><ChevronLeft size={17} /></button><button onClick={() => setTestimonialIndex((testimonialIndex + 1) % testimonials.length)} aria-label="Next testimonial"><ChevronRight size={17} /></button></div></Reveal><AnimatePresence mode="wait"><motion.div key={currentTestimonial.id} className="testimonial-card" initial={{ opacity: 0, x: isArabic ? -20 : 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: isArabic ? 20 : -20 }} transition={{ duration: 0.35 }}><div className="stars">{Array.from({ length: currentTestimonial.rating }).map((_, index) => <Star key={index} size={16} fill="currentColor" />)}</div><blockquote>“{localize(currentTestimonial, 'quote', language)}”</blockquote><div className="testimonial-meta"><div className="testimonial-avatar">{localize(currentTestimonial, 'name', language).charAt(0)}</div><div><strong>{localize(currentTestimonial, 'name', language)}</strong><span>{localize(currentTestimonial, 'result', language)}</span></div></div></motion.div></AnimatePresence></div></section>

      <section className="faq-section section-space" id="faq"><div className="container faq-grid"><Reveal className="section-intro"><div className="eyebrow"><span className="eyebrow-line" />{t.faq.eyebrow}</div><h2>{t.faq.title}</h2><p>{t.common.generalDisclaimer}</p><button className="text-link" onClick={() => openBooking()}>{t.common.start}<DirectionArrow size={17} /></button></Reveal><div className="faq-list">{t.faq.items.map((item, index) => <Reveal key={item.q} delay={index * 0.05}><div className={`faq-item ${faqOpen === index ? 'open' : ''}`}><button onClick={() => setFaqOpen(faqOpen === index ? -1 : index)}><span>{item.q}</span><ChevronDown size={18} /></button><AnimatePresence initial={false}>{faqOpen === index && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}><p>{item.a}</p></motion.div>}</AnimatePresence></div></Reveal>)}</div></div></section>

      <footer className="site-footer"><div className="container footer-top"><div className="footer-brand"><div className="brand footer-brand-mark"><span className="brand-mark"><Leaf size={18} strokeWidth={2.5} /></span><span>DITORA</span></div><p>{t.footer.body}</p><div className="footer-socials"><a href="https://wa.me/20XXXXXXXXXX" target="_blank" rel="noreferrer" aria-label="WhatsApp"><MessageCircleMore size={17} /></a><a href="#top" aria-label="Back to top"><ArrowUpRight size={17} /></a></div></div><div className="footer-links"><div><strong>{t.footer.explore}</strong><button onClick={() => scrollTo('approach')}>{t.nav.story}</button><button onClick={() => scrollTo('doctors')}>{t.nav.doctors}</button><button onClick={() => scrollTo('recipes')}>{t.nav.recipes}</button></div><div><strong>{t.footer.contact}</strong><span>{t.footer.area}</span><a href="mailto:hello@ditora.care"><Mail size={14} />hello@ditora.care</a><a href="https://wa.me/20XXXXXXXXXX" target="_blank" rel="noreferrer"><MessageCircleMore size={14} />WhatsApp</a></div></div></div><div className="container footer-bottom"><span>{t.footer.copyright}</span><span>{t.common.generalDisclaimer}</span></div></footer>

      <a className="whatsapp-float" href="https://wa.me/20XXXXXXXXXX?text=Hello%20DITORA%2C%20I%20would%20like%20to%20learn%20more." target="_blank" rel="noreferrer" aria-label="Chat with DITORA on WhatsApp"><MessageCircleMore size={23} /><span>{isArabic ? 'تحدث معنا' : 'Chat with us'}</span></a>

      <AnimatePresence>{authMode && <AuthDialog mode={authMode} language={language} copy={t} onClose={() => setAuthMode(null)} onModeChange={setAuthMode} onSuccess={(message) => { setAuthMode(null); setToast(message); }} />}</AnimatePresence>
      <AnimatePresence>{profileOpen && <ProfileDialog language={language} copy={t} profile={profile} onClose={() => setProfileOpen(false)} onSave={(nextProfile) => { setProfile(nextProfile); setProfileOpen(false); setToast(t.auth.saved); }} onLogout={signOut} />}</AnimatePresence>
      <AnimatePresence>{selectedDoctor && <DoctorDialog doctor={selectedDoctor} language={language} copy={t} onClose={() => setSelectedDoctor(null)} onBook={() => { setSelectedDoctor(null); openBooking(selectedDoctor); }} />}</AnimatePresence>
      <AnimatePresence>{toast && <motion.div className="toast" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}><Check size={16} />{toast}</motion.div>}</AnimatePresence>
    </main>
  );
}

function Metric({ value, label }: { value: string; label: string }) { return <div><strong>{value}</strong><span>{label}</span></div>; }
function TrustItem({ icon, text }: { icon: React.ReactNode; text: string }) { return <span>{icon}{text}</span>; }
function Stat({ icon, title }: { icon: React.ReactNode; title: string }) { return <span><i>{icon}</i>{title}</span>; }
function MapPinIcon() { return <span className="pin-dot" aria-hidden="true" />; }

function DoctorCard({ doctor, language, copy: t, onBook, onView }: { doctor: Doctor; language: Language; copy: Copy; onBook: () => void; onView: () => void }) {
  return <motion.article className="doctor-card" whileHover={{ y: -7 }}><div className="doctor-photo"><img src={doctor.photo_url} alt={language === 'ar' ? doctor.name_ar : doctor.name_en} /><span className="available-pill"><span />{t.doctors.availability}</span><button className="doctor-view" onClick={onView} aria-label={t.doctors.viewProfile}><ArrowUpRight size={17} /></button></div><div className="doctor-details"><div className="doctor-heading"><div><h3>{language === 'ar' ? doctor.name_ar : doctor.name_en}</h3><p>{language === 'ar' ? doctor.specialty_ar : doctor.specialty_en}</p></div><div className="rating"><Star size={14} fill="currentColor" />{doctor.rating.toFixed(1)}<small>({doctor.review_count})</small></div></div><p className="doctor-bio">{language === 'ar' ? doctor.bio_ar : doctor.bio_en}</p><div className="doctor-tags"><span><BadgeCheck size={14} />{t.common.verified}</span><span><Dumbbell size={14} />{doctor.years_experience} {language === 'ar' ? 'سنوات خبرة' : 'years experience'}</span></div><div className="doctor-footer"><div><small>{t.common.from}</small><strong>{doctor.price_egp} <small>{t.common.egp}</small></strong></div><button className="button button-primary small" onClick={onBook}>{t.common.book}<ArrowUpRight size={15} /></button></div></div></motion.article>;
}

function RecipeCard({ recipe, language, copy: t, onClick }: { recipe: Recipe; language: Language; copy: Copy; onClick: () => void }) {
  return <motion.button className="recipe-card" whileHover={{ y: -7 }} onClick={onClick}><div className="recipe-image"><img src={recipe.image_url} alt={language === 'ar' ? recipe.title_ar : recipe.title_en} /><span><Clock3 size={13} />{recipe.prep_minutes} {t.recipes.minutes}</span></div><div className="recipe-details"><div className="recipe-title"><h3>{language === 'ar' ? recipe.title_ar : recipe.title_en}</h3><ArrowUpRight size={17} /></div><p>{language === 'ar' ? recipe.description_ar : recipe.description_en}</p><div className="recipe-stats"><span>{recipe.calories} <small>{t.recipes.kcal}</small></span><span>{recipe.protein_g}g <small>{t.recipes.protein}</small></span><span>{recipe.fiber_g}g <small>{t.recipes.fiber}</small></span></div></div></motion.button>;
}

function AuthDialog({ mode, language, copy: t, onClose, onModeChange, onSuccess }: { mode: AuthMode; language: Language; copy: Copy; onClose: () => void; onModeChange: (mode: AuthMode) => void; onSuccess: (message: string) => void }) {
  const [formMode, setFormMode] = useState<AuthMode>(mode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isArabic = language === 'ar';
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = formMode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } });
      if (result.error) {
        setError(result.error.message || t.auth.error);
        return;
      }
      onSuccess(formMode === 'login' ? (isArabic ? 'مرحباً بعودتك إلى ديتورا.' : 'Welcome back to DITORA.') : t.auth.emailSent);
    } catch {
      setError(t.auth.error);
    } finally {
      setBusy(false);
    }
  }
  function switchMode(nextMode: AuthMode): void { setFormMode(nextMode); onModeChange(nextMode); setError(''); }
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}><motion.div className="auth-modal" initial={{ opacity: 0, y: 22, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 22, scale: 0.98 }} onMouseDown={(event) => event.stopPropagation()}><button className="modal-close" onClick={onClose} aria-label={t.common.close}><X size={19} /></button><div className="auth-side"><div className="brand"><span className="brand-mark"><Leaf size={18} /></span><span>DITORA</span></div><div><span className="auth-side-kicker">{isArabic ? 'رفيقك الغذائي' : 'Your nutrition companion'}</span><h2>{isArabic ? 'خطوة صغيرة نحو حياة أخف.' : 'One small step toward a lighter life.'}</h2><p>{isArabic ? 'احفظ رحلتك واستعد لاستشارة مصممة حولك.' : 'Save your journey and get ready for care designed around you.'}</p></div><div className="auth-side-note"><LockKeyhole size={17} /><span>{isArabic ? 'بياناتك محمية ومخصصة لتجربتك فقط.' : 'Your details stay private and personal to your care.'}</span></div></div><div className="auth-form-wrap"><div className="auth-heading"><div className="eyebrow"><span className="eyebrow-line" />{formMode === 'login' ? t.auth.welcome : t.auth.create}</div><h2>{formMode === 'login' ? t.auth.loginHint : t.auth.signupHint}</h2></div><form onSubmit={submit} className="auth-form">{formMode === 'signup' && <label><span>{t.auth.name}</span><div className="input-icon"><UserRound size={16} /><input required value={name} onChange={(event) => setName(event.target.value)} /></div></label>}<label><span>{t.auth.email}</span><div className="input-icon"><Mail size={16} /><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></div></label><label><span>{t.auth.password}</span><div className="input-icon"><LockKeyhole size={16} /><input required minLength={6} type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></div></label>{error && <p className="form-error">{error}</p>}<button className="button button-primary full" disabled={busy}>{busy ? (isArabic ? 'جارٍ التحميل...' : 'Loading...') : formMode === 'login' ? t.auth.continue : t.auth.createAccount}<ArrowUpRight size={16} /></button></form><button className="switch-auth" onClick={() => switchMode(formMode === 'login' ? 'signup' : 'login')}>{formMode === 'login' ? t.auth.switchSignup : t.auth.switchLogin}</button></div></motion.div></motion.div>;
}

function ProfileDialog({ language, copy: t, profile, onClose, onSave, onLogout }: { language: Language; copy: Copy; profile: Profile | null; onClose: () => void; onSave: (profile: Profile) => void; onLogout: () => void }) {
  const [form, setForm] = useState<Profile>(profile ?? { id: '', full_name: '', phone: '', age: '', gender: '', height_cm: '', weight_kg: '', goal: '', area: 'Old Damietta' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function change(field: keyof Profile, value: string): void { setForm((current) => ({ ...current, [field]: value })); }
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault(); setBusy(true); setError('');
    const { error: saveError } = await supabase.from('profiles').update({ full_name: form.full_name, phone: form.phone, age: form.age ? Number(form.age) : null, gender: form.gender, height_cm: form.height_cm ? Number(form.height_cm) : null, weight_kg: form.weight_kg ? Number(form.weight_kg) : null, goal: form.goal, area: form.area, updated_at: new Date().toISOString() }).eq('id', form.id);
    setBusy(false);
    if (saveError) { setError(t.auth.error); return; }
    onSave(form);
  }
  const fields: { key: keyof Profile; label: string; type?: string }[] = [{ key: 'full_name', label: t.profile.name }, { key: 'phone', label: t.profile.phone, type: 'tel' }, { key: 'age', label: t.profile.age, type: 'number' }, { key: 'height_cm', label: t.profile.height, type: 'number' }, { key: 'weight_kg', label: t.profile.weight, type: 'number' }];
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}><motion.div className="profile-modal" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 22 }} onMouseDown={(event) => event.stopPropagation()}><div className="modal-heading"><div><div className="eyebrow"><span className="eyebrow-line" />{t.auth.profile}</div><h2>{t.profile.title}</h2><p>{t.profile.subtitle}</p></div><button className="modal-close" onClick={onClose} aria-label={t.common.close}><X size={19} /></button></div><form className="profile-form" onSubmit={submit}><div className="profile-fields">{fields.map((field) => <label key={field.key}><span>{field.label}</span><input type={field.type ?? 'text'} value={form[field.key]} onChange={(event) => change(field.key, event.target.value)} /></label>)}<label><span>{t.profile.gender}</span><select value={form.gender} onChange={(event) => change('gender', event.target.value)}><option value="">—</option><option value="female">{language === 'ar' ? 'أنثى' : 'Female'}</option><option value="male">{language === 'ar' ? 'ذكر' : 'Male'}</option></select></label><label><span>{t.profile.area}</span><input value={form.area} onChange={(event) => change('area', event.target.value)} /></label><label className="profile-wide"><span>{t.profile.goal}</span><input placeholder={t.profile.goalPlaceholder} value={form.goal} onChange={(event) => change('goal', event.target.value)} /></label></div>{error && <p className="form-error">{error}</p>}<div className="profile-actions"><button className="button button-primary" disabled={busy}>{busy ? '...' : t.profile.save}<Check size={16} /></button><button type="button" className="logout-button" onClick={onLogout}><LogOut size={16} />{t.auth.logout}</button></div></form></motion.div></motion.div>;
}

function DoctorDialog({ doctor, language, copy: t, onClose, onBook }: { doctor: Doctor; language: Language; copy: Copy; onClose: () => void; onBook: () => void }) {
  const isArabic = language === 'ar';
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}><motion.div className="doctor-modal" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 22 }} onMouseDown={(event) => event.stopPropagation()}><button className="modal-close" onClick={onClose} aria-label={t.common.close}><X size={19} /></button><div className="doctor-modal-image"><img src={doctor.photo_url} alt={isArabic ? doctor.name_ar : doctor.name_en} /></div><div className="doctor-modal-content"><div className="eyebrow"><span className="eyebrow-line" />{t.doctors.eyebrow}</div><h2>{isArabic ? doctor.name_ar : doctor.name_en}</h2><p className="doctor-modal-specialty">{isArabic ? doctor.specialty_ar : doctor.specialty_en}</p><p>{isArabic ? doctor.bio_ar : doctor.bio_en}</p><div className="modal-facts"><span><Dumbbell size={16} />{doctor.years_experience} {isArabic ? 'سنوات خبرة' : 'years experience'}</span><span><Star size={16} fill="currentColor" />{doctor.rating} ({doctor.review_count})</span><span><CircleUserRound size={16} />{t.doctors.availability}</span></div><div className="certificate-list">{doctor.certificates?.map((certificate) => <span key={certificate.id}><BadgeCheck size={15} />{isArabic ? certificate.title_ar : certificate.title_en}</span>)}</div><button className="button button-primary full" onClick={onBook}>{t.common.book}<ArrowUpRight size={16} /></button><p className="disclaimer">{t.common.generalDisclaimer}</p></div></motion.div></motion.div>;
}
