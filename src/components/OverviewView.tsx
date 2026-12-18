import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Flame,
  Home,
  PiggyBank,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react'
import { CATEGORIES, CATEGORY_MAP, PRESET_PLANS, QUICK_EXPENSES } from '../data/defaults.ts'
import type { CategoryId, Expense, ExtraIncome, MeezanState, PresetMode, TabId } from '../types.ts'
import {
  formatOMR,
  formatPct,
  getDaysInMonth,
  getDaysUntilPayday,
  getTodayISO,
  roundOMR,
  uid,
} from '../utils/format.ts'
import { AnimatedNumber, TiltCard } from './HorizonMotion.tsx'

interface OverviewViewProps {
  state: MeezanState
  activeMonth: string
  onOpenQuickAdd: (prefill?: { category?: CategoryId; date?: string }) => void
  onQuickLogExpense: (expense: Expense) => void
  onDeleteExpense: (id: string) => void
  onSelectPreset: (preset: PresetMode) => void
  onUpdateEnvelope: (category: CategoryId, value: number) => void
  onAddExtraIncome: (income: ExtraIncome) => void
  onDeleteExtraIncome: (id: string) => void
  onNavigate: (tab: TabId) => void
}

export function OverviewView({
  state,
  activeMonth,
  onOpenQuickAdd,
  onQuickLogExpense,
  onDeleteExpense,
  onSelectPreset,
  onUpdateEnvelope,
  onAddExtraIncome,
  onDeleteExtraIncome,
  onNavigate,
}: OverviewViewProps) {
  const ar = state.lang === 'ar'
  const [editingEnvelopes, setEditingEnvelopes] = useState(false)
  const [showIncomeForm, setShowIncomeForm] = useState(false)
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [incAmount, setIncAmount] = useState('')
  const [incSource, setIncSource] = useState(ar ? 'أرباح منصة إتقان / دروس' : 'Itqan Store / Tutoring')

  const monthExpenses = state.expenses.filter((e) => e.monthKey === activeMonth)
  const monthIncomes = state.extraIncomes.filter((i) => i.monthKey === activeMonth)

  const totalExtraIncome = roundOMR(monthIncomes.reduce((acc, i) => acc + i.amount, 0))
  const totalBudgetCap = roundOMR(Object.values(state.envelopes).reduce((a, b) => a + b, 0))
  const plannedSalarySavings = roundOMR(Math.max(0, state.salary - totalBudgetCap))
  const totalSpent = roundOMR(monthExpenses.reduce((acc, e) => acc + e.amount, 0))
  const remainingSpendingBudget = roundOMR(totalBudgetCap - totalSpent)
  const totalMonthlyInflow = roundOMR(state.salary + totalExtraIncome)
  const projectedNetSavings = roundOMR(totalMonthlyInflow - totalSpent)
  const savingsRate = totalMonthlyInflow > 0 ? Math.max(0, Math.min(100, (projectedNetSavings / totalMonthlyInflow) * 100)) : 0

  const daysUntilPayday = getDaysUntilPayday(state.paydayDay)
  const safeDailySpend = roundOMR(Math.max(0, remainingSpendingBudget) / daysUntilPayday)

  const essentialTotal = roundOMR(
    monthExpenses.filter((e) => e.essential).reduce((a, b) => a + b.amount, 0),
  )
  const nonEssentialTotal = roundOMR(totalSpent - essentialTotal)

  const resistedTotal = roundOMR(
    state.coolDownItems.filter((c) => c.status === 'resisted').reduce((a, b) => a + b.price, 0),
  )

  const spentByCategory = CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat.id] = roundOMR(
        monthExpenses.filter((e) => e.category === cat.id).reduce((s, e) => s + e.amount, 0),
      )
      return acc
    },
    {} as Record<CategoryId, number>,
  )

  const daysCount = getDaysInMonth(activeMonth)
  const todayIso = getTodayISO()
  const isCurrentMonth = todayIso.startsWith(activeMonth)
  const todayDayNum = isCurrentMonth ? Number(todayIso.slice(8, 10)) : daysCount

  const spentByDay: Record<number, number> = {}
  const expensesByDay: Record<number, Expense[]> = {}
  for (const exp of monthExpenses) {
    const day = Number(exp.date.slice(8, 10))
    if (day >= 1 && day <= daysCount) {
      spentByDay[day] = roundOMR((spentByDay[day] ?? 0) + exp.amount)
      expensesByDay[day] = [...(expensesByDay[day] ?? []), exp]
    }
  }

  let noSpendDays = 0
  for (let d = 1; d <= todayDayNum; d++) {
    if (!spentByDay[d]) noSpendDays++
  }

  const dailyTarget = totalBudgetCap / daysCount

  // Hero Vault Ring math
  const vaultRadius = 60
  const vaultCircumference = 2 * Math.PI * vaultRadius
  const vaultFill = (savingsRate / 100) * vaultCircumference

  // Category Donut
  const donutRadius = 56
  const circumference = 2 * Math.PI * donutRadius
  const categoryBreakdown = CATEGORIES.map((c) => ({
    ...c,
    spent: spentByCategory[c.id],
    budget: state.envelopes[c.id],
  })).filter((item) => item.spent > 0 || item.budget > 0)

  const donutSegments = (() => {
    if (totalSpent <= 0) return []
    let cumulative = 0
    return categoryBreakdown
      .filter((c) => c.spent > 0)
      .map((c) => {
        const fraction = c.spent / totalSpent
        const dash = fraction * circumference
        const offset = -cumulative * circumference
        cumulative += fraction
        return { ...c, dash, offset }
      })
  })()

  function handleSaveIncome(e: React.FormEvent) {
    e.preventDefault()
    const val = Number.parseFloat(incAmount)
    if (!Number.isFinite(val) || val <= 0 || !incSource.trim()) return
    onAddExtraIncome({
      id: uid('inc'),
      amount: roundOMR(val),
      source: incSource.trim(),
      date: todayIso.startsWith(activeMonth) ? todayIso : `${activeMonth}-01`,
      monthKey: activeMonth,
    })
    setIncAmount('')
    setShowIncomeForm(false)
  }

  const selectedDayDateStr =
    selectedDay !== null ? `${activeMonth}-${String(selectedDay).padStart(2, '0')}` : undefined
  const selectedDayItems = selectedDay !== null ? (expensesByDay[selectedDay] ?? []) : []

  return (
    <div className="space-y-6">
      {/* Living Hero Card with Interactive 777 OMR Vault Ring */}
      <section className="surface relative overflow-hidden p-5 sm:p-6 bg-gradient-to-br from-brand-50/90 via-white to-accent-50/35">
        {/* Subtle decorative architectural arc inside hero */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 220"
          fill="none"
          className="pointer-events-none absolute -bottom-10 -end-10 w-80 h-auto opacity-45"
        >
          <circle cx="290" cy="180" r="150" stroke="#0f7f6b" strokeOpacity="0.16" strokeWidth="1.2" />
          <circle
            cx="290"
            cy="180"
            r="105"
            stroke="#d95a34"
            strokeOpacity="0.15"
            strokeWidth="1.2"
            strokeDasharray="5 6"
          />
        </svg>

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-100 text-brand-800 text-xs font-semibold">
                <Wallet className="w-3.5 h-3.5" />
                <span>
                  {ar
                    ? `راتب المعلم الأساسي: ${formatOMR(state.salary, state.lang, 3)}`
                    : `Teacher Base Salary: ${formatOMR(state.salary, state.lang, 3)}`}
                </span>
              </span>
              {state.livesWithFamily && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-ink-soft text-xs font-semibold">
                  <Home className="w-3.5 h-3.5 text-brand-600" />
                  <span>{ar ? 'ميزة السكن مع الأهل (صفر إيجار)' : 'Living with Family (0 Rent)'}</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-ink leading-[1.25] text-balance">
              {ar ? (
                <>
                  احفظ{' '}
                  <AnimatedNumber
                    value={plannedSalarySavings}
                    decimals={0}
                    suffix=" ر.ع"
                    className="text-brand-600"
                  />{' '}
                  من راتبك قبل أن تصرف
                </>
              ) : (
                <>
                  Lock{' '}
                  <AnimatedNumber
                    value={plannedSalarySavings}
                    decimals={0}
                    prefix="OMR "
                    className="text-brand-600"
                  />{' '}
                  before spending a single baisa
                </>
              )}
            </h1>

            <p className="text-sm text-ink-soft max-w-2xl leading-relaxed">
              {ar
                ? `سكنك مع الأهل يمنحك ميزة ذهبية لتجميع ${formatOMR(plannedSalarySavings * 12, state.lang, 0)} في سنة واحدة من الراتب فقط — كل بيسة تحفظها اليوم تقرّبك من أهدافك.`
                : `Living with family gives you a rare edge to build ${formatOMR(plannedSalarySavings * 12, state.lang, 0)} per year from salary alone.`}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onOpenQuickAdd()}
                className="btn-primary px-5 py-3 text-sm"
              >
                <Plus className="w-4 h-4" />
                <span>{ar ? 'تسجيل مصروف الآن' : 'Log Expense'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowIncomeForm((s) => !s)}
                className="btn-secondary px-4 py-3 text-sm"
              >
                <TrendingUp className="w-4 h-4 text-brand-600" />
                <span>{ar ? 'إضافة دخل جانبي' : 'Add Side Income'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Live Savings Vault Ring */}
          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <TiltCard className="rounded-2xl border border-brand-200/80 bg-white/95 p-4 w-full max-w-[260px] shadow-card">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-2">
                <span>{ar ? 'خزنة التوفير المباشرة' : 'Live Savings Vault'}</span>
                <span className="font-latin text-brand-700 font-bold">{formatPct(savingsRate)}</span>
              </div>

              <div className="relative w-36 h-36 mx-auto">
                <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
                  <circle
                    cx="72"
                    cy="72"
                    r={vaultRadius}
                    fill="none"
                    stroke="#e7f1ef"
                    strokeWidth="12"
                  />
                  <motion.circle
                    cx="72"
                    cy="72"
                    r={vaultRadius}
                    fill="none"
                    stroke="#0f7f6b"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={vaultCircumference}
                    initial={{ strokeDashoffset: vaultCircumference }}
                    animate={{ strokeDashoffset: vaultCircumference - vaultFill }}
                    transition={{ type: 'spring', stiffness: 70, damping: 18 }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                  <span className="text-[10px] font-semibold text-slate-500">
                    {ar ? 'المتبقي للادخار' : 'Net Saved'}
                  </span>
                  <AnimatedNumber
                    value={projectedNetSavings}
                    decimals={1}
                    className="text-lg font-bold text-brand-800"
                  />
                  <span className="text-[10px] font-semibold text-brand-600">
                    {ar ? 'ريال عماني' : 'OMR'}
                  </span>
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">{ar ? 'هدف السنة:' : '1-Yr Pace:'}</span>
                <span className="font-bold font-latin text-ink">
                  {formatOMR(Math.max(0, projectedNetSavings) * 12, state.lang, 0)}
                </span>
              </div>
            </TiltCard>
          </div>
        </div>

        {/* Optional Quick Side Income Form + Recorded Side Income List */}
        <AnimatePresence>
          {showIncomeForm && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleSaveIncome}
              className="mt-5 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end overflow-hidden"
            >
              <div className="sm:col-span-5">
                <label className="block text-xs font-semibold text-ink-soft mb-1">
                  {ar ? 'مصدر الدخل الإضافي' : 'Side Income Source'}
                </label>
                <input
                  type="text"
                  required
                  value={incSource}
                  onChange={(e) => setIncSource(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-ink-soft mb-1">
                  {ar ? 'المبلغ (ريال عماني)' : 'Amount (OMR)'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.001"
                  min="0.1"
                  required
                  placeholder="25.000"
                  value={incAmount}
                  onChange={(e) => setIncAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold font-latin text-ink focus:border-brand-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3 flex gap-2">
                <button type="submit" className="btn-brand flex-1 py-2 px-3 text-sm">
                  {ar ? 'حفظ الدخل' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowIncomeForm(false)}
                  className="btn-secondary py-2 px-3 text-sm"
                >
                  {ar ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Recorded Side Incomes Pills (viewable & deletable) */}
        {monthIncomes.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-brand-800">
              {ar ? 'الدخل الإضافي المسجل:' : 'Logged Side Income:'}
            </span>
            {monthIncomes.map((inc) => (
              <span
                key={inc.id}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-brand-200 px-2.5 py-1 text-xs"
              >
                <span className="font-semibold text-ink">{inc.source}</span>
                <span className="font-bold font-latin text-brand-700">
                  +{formatOMR(inc.amount, state.lang, 3)}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteExtraIncome(inc.id)}
                  className="text-slate-400 hover:text-accent-600 cursor-pointer"
                  aria-label={ar ? 'حذف الدخل الإضافي' : 'Delete side income'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 1-Tap Instant Spend Bar */}
      <section className="surface px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5 no-print">
        <span className="text-xs font-bold text-ink-soft shrink-0">
          {ar ? 'تسجيل بضغطة واحدة:' : '1-Tap Quick Log:'}
        </span>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {QUICK_EXPENSES.slice(0, 6).map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() =>
                onQuickLogExpense({
                  id: uid('exp'),
                  amount: q.amount,
                  category: q.category,
                  title: ar ? q.titleAr : q.titleEn,
                  date: todayIso.startsWith(activeMonth) ? todayIso : `${activeMonth}-01`,
                  monthKey: activeMonth,
                  payment: 'card',
                  essential: q.essential,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-canvas hover:border-brand-500 hover:bg-brand-50 active:scale-95 text-xs font-semibold text-ink whitespace-nowrap transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-3 h-3 text-brand-600" />
              <span>{ar ? q.titleAr : q.titleEn}</span>
              <span className="font-latin text-brand-700">{q.amount.toFixed(3)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 4 Interactive Tilt KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <TiltCard className="surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-slate-500">
              {ar ? 'صافي التوفير المتوقع للشهر' : 'Projected Monthly Savings'}
            </span>
            <PiggyBank className="w-4 h-4 text-brand-600 shrink-0" />
          </div>
          <p className="text-2xl font-bold text-brand-700">
            <AnimatedNumber
              value={projectedNetSavings}
              decimals={3}
              prefix={ar ? '' : 'OMR '}
              suffix={ar ? ' ر.ع' : ''}
            />
          </p>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>{ar ? 'نسبة الادخار الفعلية' : 'Actual Savings Rate'}</span>
            <span className="font-bold font-latin text-brand-700">{formatPct(savingsRate)}</span>
          </div>
          {totalExtraIncome > 0 && (
            <p className="mt-1.5 text-[11px] font-medium text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md inline-block">
              {ar
                ? `يشمل دخل جانبي +${formatOMR(totalExtraIncome, state.lang, 3)}`
                : `Includes +${formatOMR(totalExtraIncome, state.lang, 3)} side income`}
            </p>
          )}
        </TiltCard>

        <TiltCard className="surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-slate-500">
              {ar ? 'حدك الآمن للصرف اليوم' : 'Safe Daily Spend Limit'}
            </span>
            <CalendarDays className="w-4 h-4 text-accent-500 shrink-0" />
          </div>
          <p className="text-2xl font-bold text-ink">
            <AnimatedNumber
              value={safeDailySpend}
              decimals={3}
              prefix={ar ? '' : 'OMR '}
              suffix={ar ? ' ر.ع' : ''}
            />
          </p>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>{ar ? `متبقي حتى راتب يوم ${state.paydayDay}` : `Days until payday (${state.paydayDay}th)`}</span>
            <span className="font-bold font-latin text-ink">
              {ar ? `${daysUntilPayday} يوم` : `${daysUntilPayday}d`}
            </span>
          </div>
        </TiltCard>

        <TiltCard className="surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-slate-500">
              {ar ? 'المصروف الفعلي مقابل السقف' : 'Spent vs Spending Cap'}
            </span>
            {remainingSpendingBudget < 0 ? (
              <AlertTriangle className="w-4 h-4 text-accent-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
            )}
          </div>
          <p className="text-2xl font-bold text-ink">
            <AnimatedNumber
              value={totalSpent}
              decimals={3}
              prefix={ar ? '' : 'OMR '}
              suffix={ar ? ' ر.ع' : ''}
            />
          </p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${
                totalSpent > totalBudgetCap ? 'bg-accent-600' : 'bg-brand-600'
              }`}
              initial={{ width: 0 }}
              animate={{
                width: `${Math.min(100, totalBudgetCap > 0 ? (totalSpent / totalBudgetCap) * 100 : 0)}%`,
              }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
            <span>
              {ar ? `السقف: ${formatOMR(totalBudgetCap, state.lang, 0)}` : `Cap: ${formatOMR(totalBudgetCap, state.lang, 0)}`}
            </span>
            <span
              className={`font-semibold font-latin ${
                remainingSpendingBudget < 0 ? 'text-accent-600' : 'text-brand-700'
              }`}
            >
              {remainingSpendingBudget >= 0
                ? ar
                  ? `متبقي ${formatOMR(remainingSpendingBudget, state.lang, 3)}`
                  : `${formatOMR(remainingSpendingBudget, state.lang, 3)} left`
                : ar
                  ? `تجاوز ${formatOMR(Math.abs(remainingSpendingBudget), state.lang, 3)}`
                  : `Over ${formatOMR(Math.abs(remainingSpendingBudget), state.lang, 3)}`}
            </span>
          </div>
        </TiltCard>

        <TiltCard className="surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-slate-500">
              {ar ? 'أيام بلا صرف + قرارات ذكية' : 'No-Spend Days & Shield'}
            </span>
            <Flame className="w-4 h-4 text-accent-500 shrink-0" />
          </div>
          <div className="flex items-baseline gap-2">
            <AnimatedNumber value={noSpendDays} decimals={0} className="text-2xl font-bold text-ink" />
            <span className="text-xs text-slate-500">
              {ar ? `يوم من أصل ${todayDayNum}` : `of ${todayDayNum} days`}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
              {ar ? 'مشتريات تراجعت عنها' : 'Impulse Resisted'}
            </span>
            <span className="font-bold font-latin text-brand-700">
              {formatOMR(resistedTotal, state.lang, 0)}
            </span>
          </div>
        </TiltCard>
      </section>

      {/* Preset Strategy Picker + Interactive Envelope Allocator */}
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-ink">
              {ar
                ? `خطة توزيع راتب ${formatOMR(state.salary, state.lang, 0)} (الأظرف الشهرية)`
                : `${formatOMR(state.salary, state.lang, 0)} Salary Envelope Plan`}
            </h2>
            <p className="text-xs text-slate-500">
              {ar
                ? 'اختر مستوى التوفير المناسب لك، واضغط على أي ظرف لتسجيل مصروف مباشر فيه'
                : 'Choose a saving mode or tap any category envelope to log an expense directly'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditingEnvelopes((e) => !e)}
            className="btn-secondary px-3.5 py-2 text-xs self-start sm:self-auto"
          >
            {editingEnvelopes
              ? ar
                ? 'إنهاء التعديل'
                : 'Done Editing'
              : ar
                ? 'تخصيص سقف الأظرف'
                : 'Customize Caps'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
          {(['strict', 'balanced', 'flexible'] as PresetMode[]).map((presetId) => {
            const p = PRESET_PLANS[presetId]
            const active = state.activePreset === presetId
            const envSum = Object.values(p.envelopes).reduce((a, b) => a + b, 0)
            const dynamicSaved = Math.max(0, state.salary - envSum)
            const dynamicPct = state.salary > 0 ? Math.round((dynamicSaved / state.salary) * 100) : 0
            return (
              <button
                key={presetId}
                type="button"
                onClick={() => onSelectPreset(presetId)}
                className={`text-start rounded-xl border p-4 transition-all cursor-pointer active:scale-[0.99] ${
                  active
                    ? 'border-brand-600 bg-brand-50/80 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-sm text-ink">{ar ? p.labelAr : p.labelEn}</span>
                  <span
                    className={`text-[11px] font-semibold font-latin px-2 py-0.5 rounded-full ${
                      active ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {ar
                      ? `توفير ${dynamicPct}% (${Math.round(dynamicSaved)} ر.ع)`
                      : `${dynamicPct}% (${Math.round(dynamicSaved)} OMR)`}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{ar ? p.descAr : p.descEn}</p>
              </button>
            )
          })}
        </div>

        {/* Category Progress + Inline Editors */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-2.5">
            {CATEGORIES.map((cat) => {
              const spent = spentByCategory[cat.id]
              const cap = state.envelopes[cat.id]
              const ratio = cap > 0 ? (spent / cap) * 100 : spent > 0 ? 100 : 0
              const isOver = spent > cap
              const isWarn = !isOver && ratio >= 80
              return (
                <div
                  key={cat.id}
                  className="rounded-xl border border-slate-200 bg-canvas/70 hover:bg-white hover:border-slate-300 transition-colors px-3.5 py-3"
                >
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="text-sm font-semibold text-ink truncate">
                        {ar ? cat.labelAr : cat.labelEn}
                      </span>
                    </div>

                    {editingEnvelopes ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs text-slate-500">{ar ? 'السقف:' : 'Cap:'}</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="1"
                          value={cap}
                          onChange={(e) =>
                            onUpdateEnvelope(cat.id, Math.max(0, Number.parseFloat(e.target.value) || 0))
                          }
                          className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold font-latin text-ink text-center"
                        />
                        <span className="text-xs text-slate-400">{ar ? 'ر.ع' : 'OMR'}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-xs font-latin">
                          <span className={`font-bold ${isOver ? 'text-accent-600' : 'text-ink'}`}>
                            {formatOMR(spent, state.lang, 3)}
                          </span>
                          <span className="text-slate-400 mx-1">/</span>
                          <span className="text-slate-500">{formatOMR(cap, state.lang, 0)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenQuickAdd({ category: cat.id })}
                          className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:border-brand-500 hover:bg-brand-50 text-brand-700 flex items-center justify-center cursor-pointer"
                          title={ar ? `إضافة مصروف في ${cat.labelAr}` : `Log ${cat.labelEn}`}
                          aria-label={ar ? `إضافة مصروف في ${cat.labelAr}` : `Log ${cat.labelEn}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, ratio)}%` }}
                      transition={{ duration: 0.4, ease: 'easeOut' }}
                      style={{
                        backgroundColor: isOver ? '#bf4723' : isWarn ? '#d95a34' : cat.color,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          {/* Donut + Essential vs Non-Essential Breakdown */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">
                {ar ? 'توزيع الصرف الفعلي' : 'Actual Spending Split'}
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="text-xs font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-0.5 cursor-pointer"
              >
                <span>{ar ? 'السجل الكامل' : 'Full Log'}</span>
                <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
              </button>
            </div>

            <div className="flex justify-center py-2">
              <div className="relative w-36 h-36">
                <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
                  <circle
                    cx="72"
                    cy="72"
                    r={donutRadius}
                    fill="none"
                    stroke="#eef2f6"
                    strokeWidth="16"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.id}
                      cx="72"
                      cy="72"
                      r={donutRadius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
                      strokeDashoffset={seg.offset}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                  <span className="text-[11px] text-slate-500">{ar ? 'المصروف' : 'Spent'}</span>
                  <AnimatedNumber
                    value={totalSpent}
                    decimals={2}
                    className="text-sm font-bold text-ink"
                  />
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div className="rounded-lg bg-brand-50 p-2.5">
                <dt className="text-slate-600 mb-0.5">{ar ? 'مصاريف ضرورية' : 'Essential'}</dt>
                <dd className="font-bold font-latin text-brand-800">
                  {formatOMR(essentialTotal, state.lang, 3)}
                </dd>
              </div>
              <div className="rounded-lg bg-accent-50 p-2.5">
                <dt className="text-slate-600 mb-0.5">{ar ? 'كماليات ورغبات' : 'Non-Essential'}</dt>
                <dd className="font-bold font-latin text-accent-700">
                  {formatOMR(nonEssentialTotal, state.lang, 3)}
                </dd>
              </div>
            </dl>

            <div className="rounded-lg bg-canvas border border-slate-200 p-3 text-xs text-ink-soft leading-relaxed">
              {ar ? (
                <>
                  كل ساعة عمل لك كمعلم تعادل{' '}
                  <strong className="font-latin text-ink">
                    {formatOMR(state.salary / Math.max(1, state.monthlyWorkHours), state.lang, 3)}
                  </strong>
                  . قبل أي شراء كمالي، جرّب{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('shield')}
                    className="text-brand-700 font-semibold underline cursor-pointer"
                  >
                    درع منع الصرف
                  </button>
                  .
                </>
              ) : (
                <>
                  Each teaching hour equals{' '}
                  <strong className="font-latin text-ink">
                    {formatOMR(state.salary / Math.max(1, state.monthlyWorkHours), state.lang, 3)}
                  </strong>
                  . Try the{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('shield')}
                    className="text-brand-700 font-semibold underline cursor-pointer"
                  >
                    Spend Shield
                  </button>{' '}
                  before impulse buys.
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Clickable No-Spend Calendar Heatmap */}
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-ink">
              {ar ? 'خريطة الالتزام اليومي التفاعلية (اضغط على أي يوم)' : 'Interactive Daily Spend Map (Tap Any Day)'}
            </h2>
            <p className="text-xs text-slate-500">
              {ar
                ? 'اضغط على أي يوم لعرض مصاريفه بالتفصيل أو إضافة مصروف مباشر لذلك اليوم'
                : 'Tap any day cell to inspect its transactions or log an expense for that day'}
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-brand-500" />
              {ar ? 'صفر صرف' : 'Zero Spend'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-slate-200" />
              {ar ? 'ضمن الحد' : 'Within Limit'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-accent-400" />
              {ar ? 'صرف مرتفع' : 'High Spend'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-11 gap-1.5">
          {Array.from({ length: daysCount }, (_, idx) => {
            const day = idx + 1
            const amount = spentByDay[day] ?? 0
            const isFuture = isCurrentMonth && day > todayDayNum
            const isSelected = selectedDay === day
            const style = isFuture
              ? 'bg-slate-50 border-slate-200/70 text-slate-400 hover:border-slate-300'
              : amount === 0
                ? 'bg-brand-50 border-brand-300 text-brand-800 hover:bg-brand-100/70'
                : amount <= dailyTarget * 1.4
                  ? 'bg-slate-100 border-slate-300 text-ink hover:bg-slate-200/70'
                  : 'bg-accent-50 border-accent-300 text-accent-700 hover:bg-accent-100/70'

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(isSelected ? null : day)}
                title={`${day}: ${formatOMR(amount, state.lang, 3)}`}
                className={`rounded-lg border p-2 text-center transition-all cursor-pointer active:scale-95 ${style} ${
                  isSelected ? 'ring-2 ring-brand-600 ring-offset-1' : ''
                }`}
              >
                <div className="text-xs font-bold font-latin">{day}</div>
                <div className="text-[10px] font-latin truncate mt-0.5">
                  {isFuture ? '—' : amount === 0 ? '0' : amount.toFixed(1)}
                </div>
              </button>
            )
          })}
        </div>

        {/* Selected Day Interactive Inspector Drawer */}
        <AnimatePresence>
          {selectedDay !== null && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-4 rounded-xl border border-brand-200 bg-brand-50/50 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-ink">
                    {ar
                      ? `تفاصيل يوم ${selectedDay} (${selectedDayDateStr})`
                      : `Day ${selectedDay} Breakdown (${selectedDayDateStr})`}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {selectedDayItems.length === 0
                      ? ar
                        ? 'يوم مثالي بدون أي صرف! استمر بهذا الانضباط.'
                        : 'Zero-spend day! Great discipline.'
                      : ar
                        ? `الإجمالي المصروف: ${formatOMR(spentByDay[selectedDay] ?? 0, state.lang, 3)}`
                        : `Total spent: ${formatOMR(spentByDay[selectedDay] ?? 0, state.lang, 3)}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenQuickAdd({ date: selectedDayDateStr })}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{ar ? 'إضافة مصروف لهذا اليوم' : 'Add for this Day'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDay(null)}
                    className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 flex items-center justify-center cursor-pointer"
                    aria-label={ar ? 'إغلاق' : 'Close'}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {selectedDayItems.length > 0 && (
                <div className="space-y-2">
                  {selectedDayItems.map((exp) => (
                    <div
                      key={exp.id}
                      className="rounded-lg bg-white border border-slate-200 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: CATEGORY_MAP[exp.category].color }}
                        />
                        <span className="font-semibold text-ink truncate">{exp.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold font-latin text-ink">
                          {formatOMR(exp.amount, state.lang, 3)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(exp.id)}
                          className="text-slate-400 hover:text-accent-600 cursor-pointer"
                          aria-label={ar ? 'حذف' : 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  )
}
