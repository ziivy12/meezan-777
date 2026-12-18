export type Lang = 'ar' | 'en'

export type TabId = 'overview' | 'expenses' | 'fuel' | 'goals' | 'shield' | 'settings'

export type PresetMode = 'strict' | 'balanced' | 'flexible'

export type CategoryId =
  | 'fuel'
  | 'food'
  | 'family'
  | 'telecom'
  | 'personal'
  | 'school'
  | 'car_fund'
  | 'other'

export type PaymentMethod = 'card' | 'cash' | 'thawani' | 'transfer'

export interface Expense {
  id: string
  amount: number
  category: CategoryId
  title: string
  date: string // YYYY-MM-DD
  monthKey: string // YYYY-MM
  payment: PaymentMethod
  essential: boolean
  note?: string
}

export interface ExtraIncome {
  id: string
  amount: number
  source: string
  date: string
  monthKey: string
  note?: string
}

export interface SavingsGoal {
  id: string
  titleAr: string
  titleEn: string
  target: number
  saved: number
  monthlyAllocation: number
  kind: 'emergency' | 'car' | 'marriage' | 'gold' | 'investment' | 'custom'
}

export interface SinkingFund {
  id: string
  titleAr: string
  titleEn: string
  annualCost: number
  savedSoFar: number
  dueLabelAr: string
  dueLabelEn: string
}

export interface CoolDownItem {
  id: string
  title: string
  price: number
  createdAt: string // ISO string
  status: 'waiting' | 'resisted' | 'bought'
  reason?: string
}

export interface FuelSettings {
  grade: 'M91' | 'M95' | 'diesel'
  pricePerLiter: number
  dailyRoundTripKm: number
  workDaysPerMonth: number
  weekendKmPerMonth: number
  litersPer100Km: number
}

export interface MeezanState {
  salary: number
  paydayDay: number
  monthlyWorkHours: number
  livesWithFamily: boolean
  activePreset: PresetMode
  envelopes: Record<CategoryId, number>
  expenses: Expense[]
  extraIncomes: ExtraIncome[]
  goals: SavingsGoal[]
  sinkingFunds: SinkingFund[]
  coolDownItems: CoolDownItem[]
  fuel: FuelSettings
  isDemoData: boolean
  lang: Lang
}
