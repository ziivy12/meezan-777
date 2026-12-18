import { useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarClock, Coins, Minus, Plus, Target, Trash2, TrendingUp } from 'lucide-react'
import type { MeezanState, SavingsGoal } from '../types.ts'
import { formatOMR, roundOMR, uid } from '../utils/format.ts'
import { AnimatedNumber, TiltCard } from './HorizonMotion.tsx'

interface GoalsWealthViewProps {
  state: MeezanState
  onContributeGoal: (goalId: string, delta: number) => void
  onAddGoal: (goal: SavingsGoal) => void
  onDeleteGoal: (goalId: string) => void
  onContributeSinking: (fundId: string, delta: number) => void
}

export function GoalsWealthView({
  state,
  onContributeGoal,
  onAddGoal,
  onDeleteGoal,
  onContributeSinking,
}: GoalsWealthViewProps) {
  const ar = state.lang === 'ar'
  const totalBudgetCap = roundOMR(Object.values(state.envelopes).reduce((a, b) => a + b, 0))
  const defaultMonthlySave = Math.max(50, Math.round(state.salary - totalBudgetCap))

  const [monthlySave, setMonthlySave] = useState(defaultMonthlySave)
  const [extraMonthlyIncome, setExtraMonthlyIncome] = useState(150)
  const [annualYieldPct, setAnnualYieldPct] = useState(4)
  const [activeYear, setActiveYear] = useState<number>(3)
  const [showNewGoal, setShowNewGoal] = useState(false)
  const [goalTitle, setGoalTitle] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalMonthly, setGoalMonthly] = useState('100')
  const [customDeposits, setCustomDeposits] = useState<Record<string, string>>({})

  const totalSavedInGoals = roundOMR(state.goals.reduce((a, g) => a + g.saved, 0))
  const totalGoalTarget = roundOMR(state.goals.reduce((a, g) => a + g.target, 0))

  const projection = (() => {
    const years = [0, 1, 2, 3, 4, 5]
    const r = annualYieldPct / 100 / 12
    const simulate = (monthlyContribution: number, withYield: boolean) =>
      years.map((yr) => {
        const months = yr * 12
        let balance = totalSavedInGoals
        for (let m = 0; m < months; m++) {
          balance = (balance + monthlyContribution) * (withYield ? 1 + r : 1)
        }
        return Math.round(balance)
      })

    const cashOnly = simulate(monthlySave, false)
    const combinedBoost = simulate(monthlySave + extraMonthlyIncome, true)
    return { years, cashOnly, combinedBoost }
  })()

  const maxVal = Math.max(1000, ...projection.combinedBoost)
  const chartW = 560
  const chartH = 210
  const padX = 44
  const padY = 22

  const getCoords = (values: number[]) =>
    values.map((v, i) => ({
      x: padX + (i / (values.length - 1)) * (chartW - padX * 2),
      y: chartH - padY - (v / maxVal) * (chartH - padY * 2),
      v,
    }))

  const boostCoords = getCoords(projection.combinedBoost)
  const cashCoords = getCoords(projection.cashOnly)
  const boostLine = boostCoords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const cashLine = cashCoords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const boostArea = `${padX},${chartH - padY} ${boostLine} ${chartW - padX},${chartH - padY}`

  const totalAnnualSinking = roundOMR(state.sinkingFunds.reduce((a, s) => a + s.annualCost, 0))
  const monthlySinkingNeeded = roundOMR(totalAnnualSinking / 12)

  function handleCreateGoal(e: React.FormEvent) {
    e.preventDefault()
    const target = Number.parseFloat(goalTarget)
    const monthly = Number.parseFloat(goalMonthly) || 50
    if (!goalTitle.trim() || !Number.isFinite(target) || target <= 0) return
    onAddGoal({
      id: uid('goal'),
      titleAr: goalTitle.trim(),
      titleEn: goalTitle.trim(),
      target: roundOMR(target),
      saved: 0,
      monthlyAllocation: roundOMR(monthly),
      kind: 'custom',
    })
    setGoalTitle('')
    setGoalTarget('')
    setShowNewGoal(false)
  }

  function handleCustomDeposit(goalId: string) {
    const val = Number.parseFloat(customDeposits[goalId] ?? '')
    if (!Number.isFinite(val) || val === 0) return
    onContributeGoal(goalId, val)
    setCustomDeposits((prev) => ({ ...prev, [goalId]: '' }))
  }

  const yrDiff = projection.combinedBoost[activeYear] - projection.cashOnly[activeYear]

  return (
    <div className="space-y-6">
      {/* Savings Goals Grid */}
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-ink">
              {ar ? 'أهداف التجميع وبناء الثروة' : 'Savings Goals & Wealth Milestones'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {ar
                ? `إجمالي المدخر في أهدافك: ${formatOMR(totalSavedInGoals, state.lang, 0)} من أصل ${formatOMR(totalGoalTarget, state.lang, 0)}`
                : `Total saved across goals: ${formatOMR(totalSavedInGoals, state.lang, 0)} of ${formatOMR(totalGoalTarget, state.lang, 0)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewGoal((s) => !s)}
            className="btn-primary px-4 py-2.5 text-xs sm:text-sm self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{ar ? 'إضافة هدف جديد' : 'New Goal'}</span>
          </button>
        </div>

        {showNewGoal && (
          <form
            onSubmit={handleCreateGoal}
            className="mb-5 rounded-xl bg-canvas border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-ink-soft mb-1">
                {ar ? 'اسم الهدف' : 'Goal Name'}
              </label>
              <input
                type="text"
                required
                placeholder={ar ? 'مثال: قطعة أرض، عمرة للوالدين، استثمار...' : 'e.g., Land deposit, Umrah...'}
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-ink"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-ink-soft mb-1">
                {ar ? 'المبلغ المستهدف (ر.ع)' : 'Target (OMR)'}
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="10"
                required
                placeholder="2000"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold font-latin text-ink"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink-soft mb-1">
                {ar ? 'قسط شهري' : 'Monthly'}
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="5"
                value={goalMonthly}
                onChange={(e) => setGoalMonthly(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold font-latin text-ink"
              />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="btn-brand w-full py-2 px-3 text-sm">
                {ar ? 'حفظ' : 'Save'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.goals.map((goal) => {
            const pct = goal.target > 0 ? Math.min(100, (goal.saved / goal.target) * 100) : 0
            const remaining = Math.max(0, goal.target - goal.saved)
            const monthsLeft =
              goal.monthlyAllocation > 0 ? Math.ceil(remaining / goal.monthlyAllocation) : 0

            return (
              <TiltCard
                key={goal.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-card"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                        <Target className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-ink truncate">
                          {ar ? goal.titleAr : goal.titleEn}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {remaining <= 0
                            ? ar
                              ? 'اكتمل الهدف بالكامل'
                              : 'Goal reached'
                            : ar
                              ? `يتبقى ${monthsLeft} شهر بمعدل ${formatOMR(goal.monthlyAllocation, state.lang, 0)}/شهر`
                              : `${monthsLeft} mo left at ${formatOMR(goal.monthlyAllocation, state.lang, 0)}/mo`}
                        </p>
                      </div>
                    </div>
                    {goal.kind === 'custom' && (
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal.id)}
                        className="text-slate-400 hover:text-accent-600 p-1 cursor-pointer"
                        aria-label={ar ? 'حذف الهدف' : 'Delete goal'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-baseline justify-between mt-3 mb-1.5 text-xs">
                    <AnimatedNumber
                      value={goal.saved}
                      decimals={0}
                      prefix={ar ? '' : 'OMR '}
                      suffix={ar ? ' ر.ع' : ''}
                      className="font-bold text-brand-700 text-sm"
                    />
                    <span className="font-latin text-slate-500">
                      {Math.round(pct)}% • {formatOMR(goal.target, state.lang, 0)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-brand-600"
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                  {[25, 50, 100].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => onContributeGoal(goal.id, amt)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-canvas hover:border-brand-500 hover:bg-brand-50 active:scale-95 text-xs font-semibold font-latin text-ink transition-all cursor-pointer"
                    >
                      +{amt}
                    </button>
                  ))}
                  {goal.saved > 0 && (
                    <button
                      type="button"
                      onClick={() => onContributeGoal(goal.id, -25)}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-accent-300 text-xs font-semibold text-slate-500 cursor-pointer"
                      title={ar ? 'إنقاص 25 ر.ع' : 'Subtract 25 OMR'}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <div className="flex items-center gap-1 ms-auto">
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder={ar ? 'مبلغ' : 'OMR'}
                      value={customDeposits[goal.id] ?? ''}
                      onChange={(e) =>
                        setCustomDeposits((prev) => ({ ...prev, [goal.id]: e.target.value }))
                      }
                      className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-latin text-ink"
                    />
                    <button
                      type="button"
                      onClick={() => handleCustomDeposit(goal.id)}
                      className="px-2 py-1 rounded-lg bg-brand-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      {ar ? 'إيداع' : 'Add'}
                    </button>
                  </div>
                </div>
              </TiltCard>
            )
          })}
        </div>
      </section>

      {/* Interactive 5-Year Wealth Simulator */}
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-ink flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-brand-600" />
              <span>
                {ar
                  ? 'خريطة ثروتك التفاعلية خلال 5 سنوات (اضغط على أي سنة)'
                  : 'Interactive 5-Year Wealth Trajectory (Tap Any Year)'}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {ar
                ? 'حرّك المؤشرات واضغط على نقاط الرسم لتقارن بين التوفير من الراتب فقط مقابل الراتب + دخل إتقان'
                : 'Slide controls and click any year dot to compare salary savings vs combined wealth'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-canvas p-3.5">
              <div className="flex justify-between text-xs mb-2">
                <span className="font-semibold text-ink-soft">
                  {ar ? 'التوفير الشهري من الراتب' : 'Monthly Salary Savings'}
                </span>
                <strong className="font-latin text-brand-700">
                  {formatOMR(monthlySave, state.lang, 0)}
                </strong>
              </div>
              <input
                type="range"
                min={150}
                max={680}
                step={5}
                value={monthlySave}
                onChange={(e) => setMonthlySave(Number(e.target.value))}
                className="horizon-range w-full"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-canvas p-3.5">
              <div className="flex justify-between text-xs mb-2">
                <span className="font-semibold text-ink-soft">
                  {ar ? 'دخل شهري إضافي (مشروع إتقان)' : 'Monthly Side Income (Itqan)'}
                </span>
                <strong className="font-latin text-accent-600">
                  +{formatOMR(extraMonthlyIncome, state.lang, 0)}
                </strong>
              </div>
              <input
                type="range"
                min={0}
                max={500}
                step={10}
                value={extraMonthlyIncome}
                onChange={(e) => setExtraMonthlyIncome(Number(e.target.value))}
                className="horizon-range w-full"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-canvas p-3.5">
              <div className="flex justify-between text-xs mb-2">
                <span className="font-semibold text-ink-soft">
                  {ar ? 'عائد وديعة إسلامية / استثمار سنوي' : 'Annual Islamic Deposit / Yield'}
                </span>
                <strong className="font-latin text-ink">{annualYieldPct}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={0.5}
                value={annualYieldPct}
                onChange={(e) => setAnnualYieldPct(Number(e.target.value))}
                className="horizon-range w-full"
              />
            </div>

            {/* Active Year Callout */}
            <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-3.5 text-xs space-y-1">
              <div className="flex justify-between font-bold text-brand-900">
                <span>{ar ? `توقّع السنة ${activeYear}:` : `Year ${activeYear} Snapshot:`}</span>
                <AnimatedNumber
                  value={projection.combinedBoost[activeYear]}
                  decimals={0}
                  prefix={ar ? '' : 'OMR '}
                  suffix={ar ? ' ر.ع' : ''}
                />
              </div>
              <p className="text-slate-600">
                {ar
                  ? `فارق القوة الإضافية من إتقان والعائد: +${formatOMR(yrDiff, state.lang, 0)} فوق التوفير النقدي وحده.`
                  : `Extra wealth advantage from Itqan + yield: +${formatOMR(yrDiff, state.lang, 0)}.`}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {[1, 3, 5].map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setActiveYear(yr)}
                  className={`rounded-xl border p-3 text-center transition-all cursor-pointer ${
                    activeYear === yr
                      ? 'border-brand-600 bg-brand-50/70 shadow-xs'
                      : 'border-slate-200 bg-canvas hover:bg-white'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-slate-500">
                    {ar ? `بعد ${yr} ${yr === 1 ? 'سنة' : 'سنوات'}` : `Year ${yr}`}
                  </div>
                  <div className="text-base sm:text-lg font-bold text-brand-700 mt-1">
                    <AnimatedNumber
                      value={projection.combinedBoost[yr]}
                      decimals={0}
                      prefix={ar ? '' : 'OMR '}
                      suffix={ar ? ' ر.ع' : ''}
                    />
                  </div>
                  <div className="text-[11px] font-latin text-slate-400">
                    {ar ? 'راتب فقط: ' : 'Salary: '}
                    {formatOMR(projection.cashOnly[yr], state.lang, 0)}
                  </div>
                </button>
              ))}
            </div>

            {/* Interactive SVG Area + Line Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto overflow-visible">
                <defs>
                  <linearGradient id="mz-area-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0f7f6b" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#0f7f6b" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {[0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = chartH - padY - frac * (chartH - padY * 2)
                  return (
                    <line
                      key={frac}
                      x1={padX}
                      x2={chartW - padX}
                      y1={y}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="3 4"
                    />
                  )
                })}

                <polygon points={boostArea} fill="url(#mz-area-grad)" />

                <polyline
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  points={cashLine}
                />
                <polyline
                  fill="none"
                  stroke="#0f7f6b"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={boostLine}
                />

                {boostCoords.map((pt, i) => {
                  const isSel = activeYear === i
                  return (
                    <g
                      key={i}
                      className="cursor-pointer"
                      onClick={() => setActiveYear(i)}
                      onMouseEnter={() => setActiveYear(i)}
                    >
                      {isSel && (
                        <line
                          x1={pt.x}
                          x2={pt.x}
                          y1={pt.y}
                          y2={chartH - padY}
                          stroke="#0f7f6b"
                          strokeOpacity="0.35"
                          strokeDasharray="3 3"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSel ? 7 : 5}
                        fill={isSel ? '#d95a34' : '#0d6e5d'}
                        stroke="#ffffff"
                        strokeWidth="2.2"
                      />
                      <text
                        x={pt.x}
                        y={chartH - 3}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight={isSel ? '700' : '500'}
                        fill={isSel ? '#0b1f33' : '#64748b'}
                        className="font-latin"
                      >
                        {ar ? `س${i}` : `Y${i}`}
                      </text>
                    </g>
                  )
                })}
              </svg>
              <div className="flex flex-wrap items-center justify-center gap-5 text-[11px] text-slate-600 mt-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-brand-600 inline-block" />
                  {ar ? 'الراتب + الدخل الإضافي + العائد' : 'Salary + Side Income + Yield'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-slate-400 inline-block" />
                  {ar ? 'التوفير النقدي من الراتب فقط' : 'Salary Cash Savings Only'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Annual Omani Sinking Funds */}
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-ink flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-accent-500" />
              <span>{ar ? 'صناديق المناسبات والمصاريف السنوية (بدون مفاجآت)' : 'Annual Sinking Funds (Zero Surprises)'}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {ar
                ? `ادخار ${formatOMR(monthlySinkingNeeded, state.lang, 2)} شهرياً يغطي التأمين والملكية والأعياد بالكامل دون كسر مدخراتك`
                : `Setting aside ${formatOMR(monthlySinkingNeeded, state.lang, 2)}/month covers Mulkiya, Eids & car service without touching savings`}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-50 text-accent-700 text-xs font-bold font-latin self-start">
            <Coins className="w-3.5 h-3.5" />
            {formatOMR(totalAnnualSinking, state.lang, 0)} / {ar ? 'السنة' : 'yr'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {state.sinkingFunds.map((sf) => {
            const perMonth = roundOMR(sf.annualCost / 12)
            const pct = Math.min(100, (sf.savedSoFar / Math.max(1, sf.annualCost)) * 100)
            return (
              <div key={sf.id} className="rounded-xl border border-slate-200 bg-canvas p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-ink">{ar ? sf.titleAr : sf.titleEn}</h3>
                    <p className="text-[11px] text-slate-500">
                      {ar ? sf.dueLabelAr : sf.dueLabelEn} •{' '}
                      <span className="font-latin font-semibold text-brand-700">
                        {formatOMR(perMonth, state.lang, 2)}/{ar ? 'شهر' : 'mo'}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onContributeSinking(sf.id, perMonth)}
                    className="btn-secondary px-2.5 py-1.5 text-[11px] shrink-0"
                  >
                    +{Math.round(perMonth)} {ar ? 'ر.ع' : 'OMR'}
                  </button>
                </div>

                <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-brand-600"
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-latin text-slate-500">
                  <span>{formatOMR(sf.savedSoFar, state.lang, 0)}</span>
                  <span>{formatOMR(sf.annualCost, state.lang, 0)}</span>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
