import type {
  CategoryId,
  CoolDownItem,
  Expense,
  ExtraIncome,
  FuelSettings,
  MeezanState,
  PaymentMethod,
  PresetMode,
  SavingsGoal,
  SinkingFund,
} from '../types.ts'
import { getMonthKey } from '../utils/format.ts'

export interface CategoryMeta {
  id: CategoryId
  labelAr: string
  labelEn: string
  color: string
  softBg: string
  descriptionAr: string
  descriptionEn: string
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'fuel',
    labelAr: 'البترول والمواصلات',
    labelEn: 'Fuel & Commute',
    color: '#0f7f6b',
    softBg: '#eefaf7',
    descriptionAr: 'تعبئة M91/M95، غسيل وتنقل الدوام',
    descriptionEn: 'M91/M95 petrol, car wash & school commute',
  },
  {
    id: 'food',
    labelAr: 'الأكل والقهوة',
    labelEn: 'Food & Coffee',
    color: '#d95a34',
    softBg: '#fef4f1',
    descriptionAr: 'مطاعم، كرك، قهوة، سناك خارج البيت',
    descriptionEn: 'Dining, karak, coffee & snacks outside home',
  },
  {
    id: 'family',
    labelAr: 'برّ الأهل والمساهمة',
    labelEn: 'Family Contribution',
    color: '#1d5b79',
    softBg: '#eff6fa',
    descriptionAr: 'إهداء الوالدين أو مساهمة مقاضي البيت',
    descriptionEn: 'Parents gift or optional household contribution',
  },
  {
    id: 'telecom',
    labelAr: 'الاتصالات والإنترنت',
    labelEn: 'Telecom & Data',
    color: '#4f5d75',
    softBg: '#f1f5f9',
    descriptionAr: 'عمانتل / أوريدو واشتراكات أساسية',
    descriptionEn: 'Omantel / Ooredoo & essential subscriptions',
  },
  {
    id: 'personal',
    labelAr: 'شخصي وعناية',
    labelEn: 'Personal & Grooming',
    color: '#7c5295',
    softBg: '#f7f2fa',
    descriptionAr: 'حلاقة، ملابس، عطور، مصروف جيب',
    descriptionEn: 'Barber, clothes, grooming & pocket money',
  },
  {
    id: 'school',
    labelAr: 'مستلزمات التدريس',
    labelEn: 'Teaching Supplies',
    color: '#2d7a4d',
    softBg: '#eef8f2',
    descriptionAr: 'قرطاسية، طباعة، تحفيز الطلاب',
    descriptionEn: 'Stationery, printing & classroom rewards',
  },
  {
    id: 'car_fund',
    labelAr: 'صيانة وتأمين السيارة',
    labelEn: 'Car Reserve',
    color: '#b87a14',
    softBg: '#fdf8ec',
    descriptionAr: 'تجديد الملكية، تبديل زيت وإطارات',
    descriptionEn: 'Mulkiya renewal, oil service & tires',
  },
  {
    id: 'other',
    labelAr: 'مصاريف أخرى',
    labelEn: 'Other Expenses',
    color: '#64748b',
    softBg: '#f8fafc',
    descriptionAr: 'مناسبات، هدايا، طوارئ بسيطة',
    descriptionEn: 'Gifts, occasions & minor extras',
  },
]

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<CategoryId, CategoryMeta>

export const PRESET_PLANS: Record<
  PresetMode,
  {
    id: PresetMode
    labelAr: string
    labelEn: string
    badgeAr: string
    badgeEn: string
    descAr: string
    descEn: string
    envelopes: Record<CategoryId, number>
  }
> = {
  strict: {
    id: 'strict',
    labelAr: 'التجميع الصارم',
    labelEn: 'Aggressive Saver',
    badgeAr: 'توفير 75% (582 ر.ع)',
    badgeEn: '75% Saved (582 OMR)',
    descAr: 'أقصى توفير مستفيداً من السكن مع الأهل — 6,984 ر.ع سنوياً',
    descEn: 'Maximum wealth speed while living with family — 6,984 OMR/yr',
    envelopes: {
      fuel: 45,
      food: 40,
      family: 50,
      telecom: 15,
      personal: 20,
      school: 10,
      car_fund: 15,
      other: 0,
    },
  },
  balanced: {
    id: 'balanced',
    labelAr: 'التوازن الذكي',
    labelEn: 'Smart Balance',
    badgeAr: 'توفير 65% (505 ر.ع)',
    badgeEn: '65% Saved (505 OMR)',
    descAr: 'الأكثر استدامة لمعلم ساكن مع أهله — 6,060 ر.ع سنوياً',
    descEn: 'Best sustainable plan for a teacher living with family — 6,060 OMR/yr',
    envelopes: {
      fuel: 55,
      food: 60,
      family: 60,
      telecom: 17,
      personal: 35,
      school: 15,
      car_fund: 20,
      other: 10,
    },
  },
  flexible: {
    id: 'flexible',
    labelAr: 'المرن المريح',
    labelEn: 'Comfortable Flex',
    badgeAr: 'توفير 50% (389 ر.ع)',
    badgeEn: '50% Saved (389 OMR)',
    descAr: 'هامش مريح للالتزامات والمناسبات مع حفظ نصف الراتب بالكامل',
    descEn: 'Extra breathing room while still locking away half your salary',
    envelopes: {
      fuel: 70,
      food: 90,
      family: 80,
      telecom: 20,
      personal: 60,
      school: 20,
      car_fund: 28,
      other: 20,
    },
  },
}

export interface QuickExpensePreset {
  id: string
  titleAr: string
  titleEn: string
  amount: number
  category: CategoryId
  essential: boolean
}

export const QUICK_EXPENSES: QuickExpensePreset[] = [
  { id: 'q-fuel-5', titleAr: 'بترول 5 ر.ع', titleEn: 'Petrol 5 OMR', amount: 5, category: 'fuel', essential: true },
  { id: 'q-fuel-10', titleAr: 'تعبئة فل 10 ر.ع', titleEn: 'Full Tank 10 OMR', amount: 10, category: 'fuel', essential: true },
  { id: 'q-karak', titleAr: 'كرك / شاي', titleEn: 'Karak / Tea', amount: 0.3, category: 'food', essential: false },
  { id: 'q-coffee', titleAr: 'قهوة مختصة', titleEn: 'Specialty Coffee', amount: 1.8, category: 'food', essential: false },
  { id: 'q-meal', titleAr: 'وجبة مطعم', titleEn: 'Restaurant Meal', amount: 2.5, category: 'food', essential: false },
  { id: 'q-grocery', titleAr: 'بقالة وسناك', titleEn: 'Snacks / Mart', amount: 1.5, category: 'food', essential: true },
  { id: 'q-barber', titleAr: 'حلاقة / مغسلة', titleEn: 'Barber / Laundry', amount: 3, category: 'personal', essential: true },
  { id: 'q-school', titleAr: 'طباعة وقرطاسية', titleEn: 'School Printing', amount: 2, category: 'school', essential: true },
]

export const PAYMENT_METHODS: { id: PaymentMethod; labelAr: string; labelEn: string }[] = [
  { id: 'card', labelAr: 'بطاقة بنكية', labelEn: 'Bank Card' },
  { id: 'cash', labelAr: 'نقدي (كاش)', labelEn: 'Cash' },
  { id: 'thawani', labelAr: 'ثواني / محفظة', labelEn: 'Thawani / Wallet' },
  { id: 'transfer', labelAr: 'تحويل بنكي', labelEn: 'Bank Transfer' },
]

export const OMAN_FUEL_GRADES: { id: FuelSettings['grade']; labelAr: string; labelEn: string; defaultPrice: number }[] = [
  { id: 'M91', labelAr: 'ممتاز 91 (M91)', labelEn: 'Standard M91', defaultPrice: 0.229 },
  { id: 'M95', labelAr: 'ممتاز 95 (M95)', labelEn: 'Super M95', defaultPrice: 0.239 },
  { id: 'diesel', labelAr: 'ديزل (Diesel)', labelEn: 'Diesel', defaultPrice: 0.258 },
]

export const DEFAULT_FUEL: FuelSettings = {
  grade: 'M91',
  pricePerLiter: 0.229,
  dailyRoundTripKm: 44,
  workDaysPerMonth: 22,
  weekendKmPerMonth: 260,
  litersPer100Km: 8.8,
}

export const DEFAULT_GOALS: SavingsGoal[] = [
  {
    id: 'goal-emergency',
    titleAr: 'صندوق الطوارئ (4 رواتب)',
    titleEn: 'Emergency Buffer (4 Salaries)',
    target: 3108,
    saved: 750,
    monthlyAllocation: 180,
    kind: 'emergency',
  },
  {
    id: 'goal-car',
    titleAr: 'تحديث السيارة نقداً بدون قرض',
    titleEn: 'Debt-Free Car Fund',
    target: 4500,
    saved: 600,
    monthlyAllocation: 130,
    kind: 'car',
  },
  {
    id: 'goal-marriage',
    titleAr: 'صندوق الزواج وتأسيس البيت',
    titleEn: 'Marriage & Home Fund',
    target: 10000,
    saved: 1200,
    monthlyAllocation: 145,
    kind: 'marriage',
  },
  {
    id: 'goal-gold',
    titleAr: 'ادخار ذهب / استثمار حلال',
    titleEn: 'Gold Bullion / Halal Reserve',
    target: 1500,
    saved: 250,
    monthlyAllocation: 50,
    kind: 'gold',
  },
]

export const DEFAULT_SINKING_FUNDS: SinkingFund[] = [
  {
    id: 'sf-mulkiya',
    titleAr: 'تجديد التأمين والملكية السنوية',
    titleEn: 'Annual Car Insurance & Mulkiya',
    annualCost: 132,
    savedSoFar: 44,
    dueLabelAr: 'سنوياً',
    dueLabelEn: 'Yearly',
  },
  {
    id: 'sf-eids',
    titleAr: 'عيد الفطر وعيد الأضحى (العيدية والأضحية)',
    titleEn: 'Eid Al-Fitr & Eid Al-Adha',
    annualCost: 180,
    savedSoFar: 60,
    dueLabelAr: 'مرتين سنوياً',
    dueLabelEn: 'Twice yearly',
  },
  {
    id: 'sf-service',
    titleAr: 'إطارات وبطارية وصيانة السيارة',
    titleEn: 'Tires, Battery & Major Service',
    annualCost: 144,
    savedSoFar: 36,
    dueLabelAr: 'احتياطي سنوي',
    dueLabelEn: 'Annual reserve',
  },
  {
    id: 'sf-ramadan',
    titleAr: 'رمضان وهدايا العائلة',
    titleEn: 'Ramadan & Family Gifts',
    annualCost: 84,
    savedSoFar: 28,
    dueLabelAr: 'موسمي',
    dueLabelEn: 'Seasonal',
  },
]

function buildDemoExpenses(): Expense[] {
  const now = new Date()
  const monthKey = getMonthKey(now)
  const makeDay = (day: number) => {
    const safeDay = Math.min(day, Math.max(1, now.getDate()))
    return `${monthKey}-${String(safeDay).padStart(2, '0')}`
  }

  return [
    {
      id: 'demo-1',
      amount: 8.5,
      category: 'fuel',
      title: 'تعبئة بترول M91 للدوام',
      date: makeDay(2),
      monthKey,
      payment: 'card',
      essential: true,
      note: 'محطة نفط عُمان',
    },
    {
      id: 'demo-2',
      amount: 60,
      category: 'family',
      title: 'إهداء الوالدة الشهري',
      date: makeDay(1),
      monthKey,
      payment: 'transfer',
      essential: true,
    },
    {
      id: 'demo-3',
      amount: 14.5,
      category: 'telecom',
      title: 'باقة إنترنت واتصال شهرية',
      date: makeDay(3),
      monthKey,
      payment: 'card',
      essential: true,
    },
    {
      id: 'demo-4',
      amount: 2.8,
      category: 'food',
      title: 'غداء بعد الدوام مع زملاء المدرسة',
      date: makeDay(5),
      monthKey,
      payment: 'card',
      essential: false,
    },
    {
      id: 'demo-5',
      amount: 9.2,
      category: 'fuel',
      title: 'تعبئة خزان بترول M91',
      date: makeDay(9),
      monthKey,
      payment: 'card',
      essential: true,
    },
    {
      id: 'demo-6',
      amount: 3.5,
      category: 'school',
      title: 'طباعة أوراق عمل وأقلام سبورة',
      date: makeDay(11),
      monthKey,
      payment: 'cash',
      essential: true,
    },
    {
      id: 'demo-7',
      amount: 1.8,
      category: 'food',
      title: 'قهوة باردة فترة العصر',
      date: makeDay(13),
      monthKey,
      payment: 'card',
      essential: false,
    },
    {
      id: 'demo-8',
      amount: 4,
      category: 'personal',
      title: 'حلاقة وعناية شخصية',
      date: makeDay(14),
      monthKey,
      payment: 'cash',
      essential: true,
    },
  ]
}

function buildDemoExtraIncomes(): ExtraIncome[] {
  const now = new Date()
  const monthKey = getMonthKey(now)
  const day = String(Math.min(12, Math.max(1, now.getDate()))).padStart(2, '0')
  return [
    {
      id: 'inc-demo-1',
      amount: 35,
      source: 'مبيعات مذكرات وحصص مراجعة (إتقان)',
      date: `${monthKey}-${day}`,
      monthKey,
      note: 'تم تحويله مباشرة لصندوق التوفير',
    },
  ]
}

function buildDemoCoolDown(): CoolDownItem[] {
  const now = Date.now()
  return [
    {
      id: 'cd-1',
      title: 'سماعات لاسلكية إضافية',
      price: 42,
      createdAt: new Date(now - 26 * 3600 * 1000).toISOString(),
      status: 'waiting',
      reason: 'لدي سماعة تعمل جيداً حالياً',
    },
    {
      id: 'cd-2',
      title: 'ساعة ذكية جديدة',
      price: 68,
      createdAt: new Date(now - 90 * 3600 * 1000).toISOString(),
      status: 'resisted',
      reason: 'تراجعت بعد 3 أيام ووفرت المبلغ!',
    },
  ]
}

export function createInitialState(): MeezanState {
  return {
    salary: 777,
    paydayDay: 24,
    monthlyWorkHours: 132,
    livesWithFamily: true,
    activePreset: 'balanced',
    envelopes: { ...PRESET_PLANS.balanced.envelopes },
    expenses: buildDemoExpenses(),
    extraIncomes: buildDemoExtraIncomes(),
    goals: DEFAULT_GOALS.map((g) => ({ ...g })),
    sinkingFunds: DEFAULT_SINKING_FUNDS.map((s) => ({ ...s })),
    coolDownItems: buildDemoCoolDown(),
    fuel: { ...DEFAULT_FUEL },
    isDemoData: true,
    lang: 'ar',
  }
}

export function createCleanMonthState(prev: MeezanState): MeezanState {
  return {
    ...prev,
    expenses: [],
    extraIncomes: [],
    coolDownItems: [],
    goals: prev.goals.map((g) => ({ ...g, saved: 0 })),
    sinkingFunds: prev.sinkingFunds.map((s) => ({ ...s, savedSoFar: 0 })),
    isDemoData: false,
  }
}
