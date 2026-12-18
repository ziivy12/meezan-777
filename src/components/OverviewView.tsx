import { useState } from 'react'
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
  TrendingUp,
  Wallet,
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

interface OverviewViewProps {
  state: MeezanState
  activeMonth: string
  onOpenQuickAdd: () => void
  onQuickLogExpense: (expense: Expense) => void
  onSelectPreset: (preset: PresetMode) => void
  onUpdateEnvelope: (category: CategoryId, value: number) => void
  onAddExtraIncome: (income: ExtraIncome) => void
  onNavigate: (tab: TabId) => void
}

export function OverviewView({
  state,
  activeMonth,
  onOpenQuickAdd,
  onQuickLogExpense,
  onSelectPreset,
  onUpdateEnvelope,
  onAddExtraIncome,
  onNavigate,
}: OverviewViewProps) {
  const ar = state.lang === 'ar'
  const [editingEnvelopes, setEditingEnvelopes] = useState(false)
  const [showIncomeForm, setShowIncomeForm] = useState(false)
  const [incAmount, setIncAmount] = useState('')
  const [incSource, setIncSource] = useState(ar ? 'أرباح منصة إتقان / دروس' : 'Itqan Store / Tutoring')

  const monthExpenses = state.expenses.filter((e) => e.monthKey === activeMonth)
  const monthIncomes = state.extraIncomes.filter((i) => i.monthKey === activeMonth)

  const totalExtraIncome = roundOMR(monthIncomes.reduce((acc, i) => acc + i.amount, 0))
  const totalBudgetCap = roundOMR(Object.values(state.envelopes).reduce((a, b) => a + b, 0))
  const plannedSalarySavings = roundOMR(Math.max(0, state.salary - totalBudgetCap))
  const totalSpent = roundOMR(monthExpenses.reduce((acc, e) => acc + e.amount, 0))
  const remainingSpendingBudget = roundOMR(totalBudgetCap - totalSpent)
  const projectedNetSavings = roundOMR(state.salary + totalExtraIncome - totalSpent)
  const savingsRate = state.salary > 0 ? (projectedNetSavings / (state.salary + totalExtraIncome)) * 100 : 0

  const daysUntilPayday = getDaysUntilPayday(state.paydayDay)
  const safeDailySpend = roundOMR(Math.max(0, remainingSpendingBudget) / daysUntilPayday)

  const essentialTotal = roundOMR(
    monthExpenses.filter((e) => e.essential).reduce((a, b) => a + b.amount, 0),
  )
  const nonEssentialTotal = roundOMR(totalSpent - essentialTotal)

  const resistedTotal = roundOMR(
    state.coolDownItems.filter((c) => c.status === 'resisted').reduce((a, b) => a + b.price, 0),
  )

  // Spending per category
  const spentByCategory = CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat.id] = roundOMR(
        monthExpenses.filter((e) => e.category === cat.id).reduce((s, e) => s + e.amount, 0),
      )
      return acc
    },
    {} as Record<CategoryId, number>,
  )

  // Daily heatmap data for active month
  const daysCount = getDaysInMonth(activeMonth)
  const todayIso = getTodayISO()
  const isCurrentMonth = todayIso.startsWith(activeMonth)
  const todayDayNum = isCurrentMonth ? Number(todayIso.slice(8, 10)) : daysCount

  const spentByDay: Record<number, number> = {}
  for (const exp of monthExpenses) {
    const day = Number(exp.date.slice(8, 10))
    if (day >= 1 && day <= daysCount) {
      spentByDay[day] = roundOMR((spentByDay[day] ?? 0) + exp.amount)
    }
  }

  let noSpendDays = 0
  for (let d = 1; d <= todayDayNum; d++) {
    if (!spentByDay[d]) noSpendDays++
  }

  const dailyTarget = totalBudgetCap / daysCount

  // Donut segments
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

  return (
    <div className="space-y-6">
      {/* Top Hero Card */}
      <section className="surface p-5 sm:p-6 bg-gradient-to-b from-brand-50/70 via-white to-white">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 min-w-0">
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
                  احفظ <span className="text-brand-600 font-latin">{formatOMR(plannedSalarySavings, state.lang, 0)}</span> من راتبك قبل أن تصرف
                </>
              ) : (
                <>
                  Lock <span className="text-brand-600 font-latin">{formatOMR(plannedSalarySavings, state.lang, 0)}</span> before spending a single baisa
                </>
              )}
            </h1>
            <p className="text-sm text-ink-soft max-w-2xl leading-relaxed">
              {ar
                ? `سكنك مع الأهل يمنحك فرصة نادرة لتجميع ما يصل إلى ${formatOMR(plannedSalarySavings * 12, state.lang, 0)} في سنة واحدة فقط من راتبك الأساسي — دون حرمان.`
                : `Living with family gives you a rare edge to accumulate ${formatOMR(plannedSalarySavings * 12, state.lang, 0)} per year from salary alone.`}
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
            <button type="button" onClick={onOpenQuickAdd} className="btn-primary px-5 py-3 text-sm w-full sm:w-auto">
              <Plus className="w-4 h-4" />
              <span>{ar ? 'تسجيل مصروف الآن' : 'Log Expense'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowIncomeForm((s) => !s)}
              className="btn-secondary px-4 py-3 text-sm w-full sm:w-auto"
            >
              <TrendingUp className="w-4 h-4 text-brand-600" />
              <span>{ar ? 'إضافة دخل جانبي' : 'Add Side Income'}</span>
            </button>
          </div>
        </div>

        {/* Optional Quick Side Income Form */}
        {showIncomeForm && (
          <form
            onSubmit={handleSaveIncome}
            className="mt-5 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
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
          </form>
        )}
      </section>

      {/* 1-Tap Instant Spend Bar (Ideal on iPhone Home Screen) */}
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-canvas hover:border-brand-500 hover:bg-brand-50 text-xs font-semibold text-ink whitespace-nowrap transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-3 h-3 text-brand-600" />
              <span>{ar ? q.titleAr : q.titleEn}</span>
              <span className="font-latin text-brand-700">{q.amount.toFixed(3)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 4 Core KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-slate-500">
              {ar ? 'صافي التوفير المتوقع للشهر' : 'Projected Monthly Savings'}
            </span>
            <PiggyBank className="w-4 h-4 text-brand-600 shrink-0" />
          </div>
          <p className="text-2xl font-bold font-latin text-brand-700">
            {formatOMR(projectedNetSavings, state.lang, 3)}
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
        </div>

        <div className="surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-slate-500">
              {ar ? 'حدك الآمن للصرف اليوم' : 'Safe Daily Spend Limit'}
            </span>
            <CalendarDays className="w-4 h-4 text-accent-500 shrink-0" />
          </div>
          <p className="text-2xl font-bold font-latin text-ink">
            {formatOMR(safeDailySpend, state.lang, 3)}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>{ar ? `متبقي حتى راتب يوم ${state.paydayDay}` : `Days until payday (${state.paydayDay}th)`}</span>
            <span className="font-bold font-latin text-ink">
              {ar ? `${daysUntilPayday} يوم` : `${daysUntilPayday}d`}
            </span>
          </div>
        </div>

        <div className="surface p-4 sm:p-5">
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
          <p className="text-2xl font-bold font-latin text-ink">
            {formatOMR(totalSpent, state.lang, 3)}
          </p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                totalSpent > totalBudgetCap ? 'bg-accent-600' : 'bg-brand-600'
              }`}
              style={{
                width: `${Math.min(100, totalBudgetCap > 0 ? (totalSpent / totalBudgetCap) * 100 : 0)}%`,
              }}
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
        </div>

        <div className="surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-slate-500">
              {ar ? 'أيام بلا صرف + قرارات ذكية' : 'No-Spend Days & Shield'}
            </span>
            <Flame className="w-4 h-4 text-accent-500 shrink-0" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold font-latin text-ink">{noSpendDays}</p>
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
        </div>
      </section>

      {/* Preset Strategy Picker + Envelope Allocator */}
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-ink">
              {ar ? 'خطة توزيع راتب 777 ريال (الأظرف الشهرية)' : '777 OMR Salary Envelope Plan'}
            </h2>
            <p className="text-xs text-slate-500">
              {ar
                ? 'اختر مستوى التوفير المناسب لك أو عدّل سقف كل بند بحرية'
                : 'Pick a savings preset or customize any category cap directly'}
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
            return (
              <button
                key={presetId}
                type="button"
                onClick={() => onSelectPreset(presetId)}
                className={`text-start rounded-xl border p-4 transition-all cursor-pointer ${
                  active
                    ? 'border-brand-600 bg-brand-50/70 shadow-xs'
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
                    {ar ? p.badgeAr : p.badgeEn}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{ar ? p.descAr : p.descEn}</p>
              </button>
            )
          })}
        </div>

        {/* Category Progress + Inline Editors */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            {CATEGORIES.map((cat) => {
              const spent = spentByCategory[cat.id]
              const cap = state.envelopes[cat.id]
              const ratio = cap > 0 ? (spent / cap) * 100 : spent > 0 ? 100 : 0
              const isOver = spent > cap
              const isWarn = !isOver && ratio >= 80
              return (
                <div
                  key={cat.id}
                  className="rounded-xl border border-slate-200 bg-canvas/60 px-3.5 py-3"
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
                      <div className="text-xs font-latin shrink-0">
                        <span className={`font-bold ${isOver ? 'text-accent-600' : 'text-ink'}`}>
                          {formatOMR(spent, state.lang, 3)}
                        </span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className="text-slate-500">{formatOMR(cap, state.lang, 0)}</span>
                      </div>
                    )}
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, ratio)}%`,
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
                  <span className="text-sm font-bold font-latin text-ink">
                    {formatOMR(totalSpent, state.lang, 2)}
                  </span>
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
                  كل ساعة عمل لك كمعلم تعادل تقريباً{' '}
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
                  . Check the{' '}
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

      {/* No-Spend Calendar Heatmap */}
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-ink">
              {ar ? 'خريطة الالتزام اليومي (أيام بلا صرف)' : 'Daily Discipline Map (No-Spend Days)'}
            </h2>
            <p className="text-xs text-slate-500">
              {ar
                ? 'كل يوم بلون أخضر يعني أنك لم تصرف بيسة واحدة — هدفنا 15+ يوماً شهرياً'
                : 'Every green square is a zero-spend day — aim for 15+ green days per month'}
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
            const style = isFuture
              ? 'bg-slate-50 border-slate-200/70 text-slate-400'
              : amount === 0
                ? 'bg-brand-50 border-brand-300 text-brand-800'
                : amount <= dailyTarget * 1.4
                  ? 'bg-slate-100 border-slate-300 text-ink'
                  : 'bg-accent-50 border-accent-300 text-accent-700'

            return (
              <div
                key={day}
                title={`${day}: ${formatOMR(amount, state.lang, 3)}`}
                className={`rounded-lg border p-2 text-center ${style}`}
              >
                <div className="text-xs font-bold font-latin">{day}</div>
                <div className="text-[10px] font-latin truncate mt-0.5">
                  {isFuture ? '—' : amount === 0 ? (ar ? '0' : '0') : amount.toFixed(1)}
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
