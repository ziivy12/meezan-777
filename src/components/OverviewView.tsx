import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUpRight,
  CalendarDays,
  Home,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react'
import { CATEGORIES, PRESET_PLANS, QUICK_EXPENSES } from '../data/defaults.ts'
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
  const savingsRate =
    totalMonthlyInflow > 0
      ? Math.max(0, Math.min(100, (projectedNetSavings / totalMonthlyInflow) * 100))
      : 0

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

  // Physical segmented salary bar proportions
  const spentPct = totalMonthlyInflow > 0 ? Math.min(100, (totalSpent / totalMonthlyInflow) * 100) : 0
  const remainingCapPct =
    totalMonthlyInflow > 0
      ? Math.max(0, Math.min(100 - spentPct, (Math.max(0, remainingSpendingBudget) / totalMonthlyInflow) * 100))
      : 0
  const lockedSavePct = Math.max(0, 100 - spentPct - remainingCapPct)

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
      {/* SIGNATURE ARTIFACT: Omani Mint 777 OMR Salary Card + Live Split Instrument */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Physical Mint Vault Card (5 cols) */}
        <TiltCard maxTilt={4.5} className="lg:col-span-5 mint-card p-6 flex flex-col justify-between gap-6 relative">
          {/* Guilloche precision currency rings */}
          <svg
            aria-hidden="true"
            viewBox="0 0 320 220"
            fill="none"
            className="pointer-events-none absolute -top-6 -end-8 w-64 h-auto opacity-30"
          >
            <circle cx="220" cy="70" r="105" stroke="#ffffff" strokeWidth="1" />
            <circle cx="220" cy="70" r="82" stroke="#ffffff" strokeWidth="1" strokeDasharray="4 6" />
            <circle cx="220" cy="70" r="56" stroke="#f6a490" strokeWidth="1.2" />
          </svg>

          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-brand-100/90">
                {ar ? 'خزنة الراتب — صافي الادخار المتوقع' : 'Salary Vault — Projected Savings'}
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <AnimatedNumber
                  value={projectedNetSavings}
                  decimals={3}
                  className="text-3xl sm:text-4xl font-bold tracking-tight text-white"
                />
                <span className="text-sm font-semibold text-brand-200">{ar ? 'ر.ع' : 'OMR'}</span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-bold font-latin text-white shrink-0">
              {formatPct(savingsRate)}
            </span>
          </div>

          <div className="relative space-y-3">
            {/* Live Mint Balance Row */}
            <dl className="grid grid-cols-2 gap-3 pt-4 border-t border-white/15 text-xs">
              <div>
                <dt className="text-brand-200/85">{ar ? 'الراتب الأساسي' : 'Base Salary'}</dt>
                <dd className="font-bold font-latin text-base text-white mt-0.5">
                  {formatOMR(state.salary, state.lang, 3)}
                </dd>
              </div>
              <div>
                <dt className="text-brand-200/85">{ar ? 'إجمالي المصروف' : 'Total Spent'}</dt>
                <dd className="font-bold font-latin text-base text-accent-200 mt-0.5">
                  {formatOMR(totalSpent, state.lang, 3)}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-between gap-2 pt-2 text-[11px] text-brand-100/90">
              <span className="inline-flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 text-accent-300" />
                {state.livesWithFamily
                  ? ar
                    ? 'السكن مع الأهل (صفر إيجار)'
                    : 'Living with family (0 rent)'
                  : ar
                    ? 'سكن مستقل'
                    : 'Independent housing'}
              </span>
              <span className="font-latin font-semibold text-white">
                {ar
                  ? `${formatOMR(Math.max(0, projectedNetSavings) * 12, state.lang, 0)} / سنة`
                  : `${formatOMR(Math.max(0, projectedNetSavings) * 12, state.lang, 0)} / yr`}
              </span>
            </div>
          </div>
        </TiltCard>

        {/* Live Salary Control Deck (7 cols) */}
        <div className="lg:col-span-7 surface p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-bold text-ink leading-[1.25]">
                {ar
                  ? `حدك الآمن للصرف اليوم: ${formatOMR(safeDailySpend, state.lang, 3)}`
                  : `Safe to spend today: ${formatOMR(safeDailySpend, state.lang, 3)}`}
              </h1>
              <p className="text-xs sm:text-sm text-ink-soft leading-relaxed">
                {ar
                  ? `متبقي ${daysUntilPayday} يوماً على راتب يوم ${state.paydayDay} — حافظت على ${noSpendDays} يوماً بلا صرف هذا الشهر.`
                  : `${daysUntilPayday} days left until payday (${state.paydayDay}th) — ${noSpendDays} zero-spend days achieved.`}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenQuickAdd()}
                className="btn-primary px-4 py-2.5 text-sm"
              >
                <Plus className="w-4 h-4" />
                <span>{ar ? 'تسجيل مصروف' : 'Log Expense'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowIncomeForm((s) => !s)}
                className="btn-secondary px-3.5 py-2.5 text-sm"
                title={ar ? 'إضافة دخل جانبي' : 'Add side income'}
              >
                <TrendingUp className="w-4 h-4 text-brand-700" />
                <span className="hidden sm:inline">{ar ? 'دخل جانبي' : 'Income'}</span>
              </button>
            </div>
          </div>

          {/* Physical Segmented Salary Flow Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-ink-soft">{ar ? 'توزيع تدفق راتب الشهر لحظياً' : 'Live Monthly Salary Split'}</span>
              <span className="font-latin text-brand-700">
                {ar
                  ? `مخطط التوفير: ${formatOMR(plannedSalarySavings, state.lang, 0)}`
                  : `Target Lock: ${formatOMR(plannedSalarySavings, state.lang, 0)}`}
              </span>
            </div>

            <div className="h-4 w-full rounded-full bg-slate-100 overflow-hidden flex p-0.5 gap-0.5 border border-slate-200">
              <motion.div
                className="h-full rounded-full bg-brand-600"
                animate={{ width: `${lockedSavePct}%` }}
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                title={ar ? 'التوفير المحجوز' : 'Locked Savings'}
              />
              <motion.div
                className="h-full rounded-full bg-brand-300"
                animate={{ width: `${remainingCapPct}%` }}
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                title={ar ? 'المتبقي للصرف' : 'Remaining Spend Cap'}
              />
              <motion.div
                className="h-full rounded-full bg-accent-500"
                animate={{ width: `${spentPct}%` }}
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                title={ar ? 'المصروف الفعلي' : 'Spent'}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-600" />
                {ar ? 'توفير محجوز' : 'Locked'}: <strong className="font-latin">{formatOMR(plannedSalarySavings + totalExtraIncome, state.lang, 0)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-300" />
                {ar ? 'متبقي للمصاريف' : 'Left to Spend'}: <strong className="font-latin">{formatOMR(Math.max(0, remainingSpendingBudget), state.lang, 2)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-accent-500" />
                {ar ? 'صُرف' : 'Spent'}: <strong className="font-latin">{formatOMR(totalSpent, state.lang, 2)}</strong>
              </span>
            </div>
          </div>

          {/* Preset Mode Segmented Switcher */}
          <div className="grid grid-cols-3 gap-2 pt-1">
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
                  className={`rounded-xl border px-3 py-2.5 text-start transition-colors cursor-pointer ${
                    active
                      ? 'border-brand-700 bg-brand-50 text-brand-900'
                      : 'border-slate-200 bg-white/80 text-ink-soft'
                  }`}
                >
                  <div className="text-xs font-bold truncate">{ar ? p.labelAr : p.labelEn}</div>
                  <div className="text-[11px] font-latin text-brand-700 font-semibold mt-0.5">
                    {dynamicPct}% ({Math.round(dynamicSaved)} {ar ? 'ر.ع' : 'OMR'})
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Expandable Side Income Form + Recorded Side Incomes */}
      <AnimatePresence>
        {(showIncomeForm || monthIncomes.length > 0) && (
          <motion.section
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="surface p-4 sm:p-5 space-y-3"
          >
            {showIncomeForm && (
              <form onSubmit={handleSaveIncome} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-ink-soft mb-1">
                    {ar ? 'مصدر الدخل الإضافي' : 'Side Income Source'}
                  </label>
                  <input
                    type="text"
                    required
                    value={incSource}
                    onChange={(e) => setIncSource(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-ink"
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
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold font-latin text-ink"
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
              </form>
            )}

            {monthIncomes.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-brand-800">
                  {ar ? 'الدخل الجانبي المسجل:' : 'Logged Side Income:'}
                </span>
                {monthIncomes.map((inc) => (
                  <span
                    key={inc.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 border border-brand-200 px-3 py-1 text-xs"
                  >
                    <span className="font-semibold text-ink">{inc.source}</span>
                    <span className="font-bold font-latin text-brand-700">
                      +{formatOMR(inc.amount, state.lang, 3)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteExtraIncome(inc.id)}
                      className="text-slate-400 hover:text-accent-600 cursor-pointer"
                      aria-label={ar ? 'حذف الدخل' : 'Delete income'}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Instant 1-Tap Omani Daily Spend Strip */}
      <section className="surface px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5 no-print">
        <span className="text-xs font-bold text-ink shrink-0">
          {ar ? 'تسجيل فوري بضغطة واحدة:' : '1-Tap Quick Spend:'}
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
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-slate-200 bg-white hover:border-brand-500 active:scale-95 text-xs font-semibold text-ink whitespace-nowrap transition-transform cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-brand-700" />
              <span>{ar ? q.titleAr : q.titleEn}</span>
              <span className="font-latin text-brand-700">{q.amount.toFixed(3)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* ASYMMETRIC LEDGER WORKSPACE (7 cols Envelopes | 5 cols Interactive Daily Matrix + Reality Check) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Envelopes Ledger */}
        <div className="lg:col-span-7 surface p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-ink">
                {ar ? 'الأظرف الشهرية للمصاريف' : 'Monthly Expense Envelopes'}
              </h2>
              <p className="text-xs text-slate-500">
                {ar ? 'راقب كل بند واضغط + لتسجيل مصروف مباشر فيه' : 'Monitor each category and tap + to log directly'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingEnvelopes((e) => !e)}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{editingEnvelopes ? (ar ? 'حفظ' : 'Done') : ar ? 'تعديل الأسقف' : 'Edit Caps'}</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {CATEGORIES.map((cat) => {
              const spent = spentByCategory[cat.id]
              const cap = state.envelopes[cat.id]
              const ratio = cap > 0 ? (spent / cap) * 100 : spent > 0 ? 100 : 0
              const isOver = spent > cap
              const isWarn = !isOver && ratio >= 80
              return (
                <div key={cat.id} className="py-3 first:pt-1 last:pb-1 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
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
                          className="w-7 h-7 rounded-full border border-slate-200 bg-white text-brand-700 flex items-center justify-center cursor-pointer active:scale-95"
                          aria-label={ar ? `إضافة مصروف في ${cat.labelAr}` : `Log ${cat.labelEn}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, ratio)}%` }}
                      transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
                      style={{
                        backgroundColor: isOver ? '#bf4723' : isWarn ? '#d95a34' : cat.color,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-4">
              <span className="text-slate-600">
                {ar ? 'ضروري:' : 'Essential:'}{' '}
                <strong className="font-latin text-brand-800">{formatOMR(essentialTotal, state.lang, 3)}</strong>
              </span>
              <span className="text-slate-600">
                {ar ? 'كمالي:' : 'Discretionary:'}{' '}
                <strong className="font-latin text-accent-700">{formatOMR(nonEssentialTotal, state.lang, 3)}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="font-semibold text-brand-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{ar ? 'عرض السجل الكامل' : 'Full Ledger'}</span>
              <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
            </button>
          </div>
        </div>

        {/* Interactive Daily Discipline Calendar + Shield Snapshot */}
        <div className="lg:col-span-5 space-y-5">
          <div className="surface p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-brand-700" />
                <h2 className="text-base font-bold text-ink">
                  {ar ? 'خريطة الأيام (اضغط لأي يوم)' : 'Daily Discipline Grid'}
                </h2>
              </div>
              <span className="text-xs font-bold font-latin text-brand-700">
                {noSpendDays}/{todayDayNum} {ar ? 'صفر صرف' : 'clean'}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: daysCount }, (_, idx) => {
                const day = idx + 1
                const amount = spentByDay[day] ?? 0
                const isFuture = isCurrentMonth && day > todayDayNum
                const isSelected = selectedDay === day
                const style = isFuture
                  ? 'bg-slate-50/80 border-slate-200/70 text-slate-400'
                  : amount === 0
                    ? 'bg-brand-50 border-brand-300 text-brand-800'
                    : amount <= dailyTarget * 1.4
                      ? 'bg-white border-slate-300 text-ink'
                      : 'bg-accent-50 border-accent-300 text-accent-700'

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(isSelected ? null : day)}
                    className={`rounded-lg border py-2 px-1 text-center transition-transform cursor-pointer active:scale-95 ${style} ${
                      isSelected ? 'ring-2 ring-brand-600' : ''
                    }`}
                  >
                    <div className="text-[11px] font-bold font-latin">{day}</div>
                    <div className="text-[9px] font-latin truncate">
                      {isFuture ? '·' : amount === 0 ? '0' : amount.toFixed(0)}
                    </div>
                  </button>
                )
              })}
            </div>

            <AnimatePresence>
              {selectedDay !== null && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="pt-3 border-t border-slate-200 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink">
                      {ar ? `يوم ${selectedDay} (${selectedDayDateStr})` : `Day ${selectedDay} (${selectedDayDateStr})`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenQuickAdd({ date: selectedDayDateStr })}
                      className="btn-primary px-2.5 py-1 text-[11px]"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{ar ? 'تسجيل مصروف' : 'Add'}</span>
                    </button>
                  </div>
                  {selectedDayItems.length === 0 ? (
                    <p className="text-xs text-brand-700 font-medium">
                      {ar ? 'صفر مصاريف مسجلة في هذا اليوم.' : 'Zero spend recorded on this day.'}
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {selectedDayItems.map((exp) => (
                        <div
                          key={exp.id}
                          className="flex items-center justify-between gap-2 text-xs py-1"
                        >
                          <span className="truncate text-ink font-medium">{exp.title}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-latin font-bold">{formatOMR(exp.amount, state.lang, 3)}</span>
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
          </div>

          {/* Hourly Teaching Worth & Spend Shield Bridge */}
          <div className="surface p-5 flex items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-brand-700">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{ar ? 'درع منع الصرف الاندفاعي' : 'Impulse Spend Shield'}</span>
              </div>
              <p className="text-xs text-ink-soft leading-relaxed">
                {ar
                  ? `قيمة ساعة التدريس: ${formatOMR(state.salary / Math.max(1, state.monthlyWorkHours), state.lang, 3)} — وفّرت بالتراجع ${formatOMR(resistedTotal, state.lang, 0)}.`
                  : `1 teaching hour = ${formatOMR(state.salary / Math.max(1, state.monthlyWorkHours), state.lang, 3)} — resisted ${formatOMR(resistedTotal, state.lang, 0)} so far.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('shield')}
              className="btn-secondary px-3.5 py-2 text-xs shrink-0"
            >
              {ar ? 'اختبر شراءً' : 'Test Buy'}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
