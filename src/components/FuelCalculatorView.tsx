import { useState } from 'react'
import { Check, Fuel, Gauge, Plus, Route } from 'lucide-react'
import { OMAN_FUEL_GRADES } from '../data/defaults.ts'
import type { Expense, FuelSettings, MeezanState } from '../types.ts'
import { formatOMR, getTodayISO, roundOMR, uid } from '../utils/format.ts'

interface FuelCalculatorViewProps {
  state: MeezanState
  activeMonth: string
  onUpdateFuel: (fuel: FuelSettings) => void
  onSyncFuelBudget: (amount: number) => void
  onLogFuelExpense: (expense: Expense) => void
}

export function FuelCalculatorView({
  state,
  activeMonth,
  onUpdateFuel,
  onSyncFuelBudget,
  onLogFuelExpense,
}: FuelCalculatorViewProps) {
  const ar = state.lang === 'ar'
  const { fuel } = state
  const [litersInput, setLitersInput] = useState('35')
  const [syncedMsg, setSyncedMsg] = useState(false)

  const monthlyWorkKm = fuel.dailyRoundTripKm * fuel.workDaysPerMonth
  const totalMonthlyKm = monthlyWorkKm + fuel.weekendKmPerMonth
  const workLiters = (monthlyWorkKm / 100) * fuel.litersPer100Km
  const totalMonthlyLiters = (totalMonthlyKm / 100) * fuel.litersPer100Km
  const dailyWorkCost = roundOMR(((fuel.dailyRoundTripKm / 100) * fuel.litersPer100Km) * fuel.pricePerLiter)
  const monthlyWorkCost = roundOMR(workLiters * fuel.pricePerLiter)
  const totalMonthlyCost = roundOMR(totalMonthlyLiters * fuel.pricePerLiter)
  const annualFuelCost = roundOMR(totalMonthlyCost * 12)
  const pctOfSalary = state.salary > 0 ? (totalMonthlyCost / state.salary) * 100 : 0

  const parsedLiters = Math.max(0, Number.parseFloat(litersInput) || 0)
  const refuelCost = roundOMR(parsedLiters * fuel.pricePerLiter)

  const monthFuelSpent = roundOMR(
    state.expenses
      .filter((e) => e.monthKey === activeMonth && e.category === 'fuel')
      .reduce((a, b) => a + b.amount, 0),
  )

  function handleGradeChange(grade: FuelSettings['grade']) {
    const found = OMAN_FUEL_GRADES.find((g) => g.id === grade)
    onUpdateFuel({
      ...fuel,
      grade,
      pricePerLiter: found ? found.defaultPrice : fuel.pricePerLiter,
    })
  }

  function handleSync() {
    onSyncFuelBudget(Math.ceil(totalMonthlyCost))
    setSyncedMsg(true)
    setTimeout(() => setSyncedMsg(false), 2600)
  }

  function handleQuickRefuelLog() {
    if (refuelCost <= 0) return
    const today = getTodayISO()
    const date = today.startsWith(activeMonth) ? today : `${activeMonth}-01`
    onLogFuelExpense({
      id: uid('exp'),
      amount: refuelCost,
      category: 'fuel',
      title: ar
        ? `تعبئة بترول ${fuel.grade} (${parsedLiters} لتر)`
        : `Refuel ${fuel.grade} (${parsedLiters}L)`,
      date,
      monthKey: activeMonth,
      payment: 'card',
      essential: true,
    })
  }

  return (
    <div className="space-y-6">
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-ink">
              {ar ? 'حاسبة البترول ومشوار المدرسة (عُمان)' : 'Oman School Commute & Fuel Calculator'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {ar
                ? 'احسب تكلفة البترول الشهرية بدقة حسب أسعار M91 و M95 في سلطنة عُمان واضبط ظرف البترول تلقائياً'
                : 'Calculate exact monthly petrol spend using Omani M91/M95 prices and sync directly to your budget'}
            </p>
          </div>
          <div className="rounded-xl bg-brand-50 border border-brand-200 px-3.5 py-2 text-xs">
            <span className="text-brand-800">
              {ar ? 'مصروف البترول هذا الشهر: ' : 'Spent on fuel this month: '}
            </span>
            <strong className="font-latin text-brand-900">
              {formatOMR(monthFuelSpent, state.lang, 3)}
            </strong>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-2">
                {ar ? 'نوع الوقود وسعر اللتر (قابل للتعديل)' : 'Fuel Grade & Price per Liter'}
              </label>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {OMAN_FUEL_GRADES.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleGradeChange(g.id)}
                    className={`rounded-xl border px-3 py-2.5 text-start transition-colors cursor-pointer ${
                      fuel.grade === g.id
                        ? 'border-brand-600 bg-brand-50 text-brand-900'
                        : 'border-slate-200 bg-white text-ink-soft hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold">{ar ? g.labelAr : g.labelEn}</div>
                    <div className="text-[11px] font-latin text-slate-500 mt-0.5">
                      {g.defaultPrice.toFixed(3)} {ar ? 'ر.ع/لتر' : 'OMR/L'}
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <label className="text-xs text-slate-600 shrink-0">
                  {ar ? 'سعر اللتر الحالي:' : 'Current Price/L:'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.001"
                  min="0.05"
                  value={fuel.pricePerLiter}
                  onChange={(e) =>
                    onUpdateFuel({
                      ...fuel,
                      pricePerLiter: Math.max(0.05, Number.parseFloat(e.target.value) || 0.229),
                    })
                  }
                  className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold font-latin text-ink"
                />
                <span className="text-xs text-slate-500">{ar ? 'ريال عماني' : 'OMR'}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-canvas p-3.5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-ink-soft flex items-center gap-1.5">
                    <Route className="w-3.5 h-3.5 text-brand-600" />
                    {ar ? 'مسافة المدرسة ذهاباً وإياباً' : 'Daily School Round-Trip'}
                  </span>
                  <strong className="font-latin text-ink">{fuel.dailyRoundTripKm} km</strong>
                </div>
                <input
                  type="range"
                  min={4}
                  max={180}
                  step={2}
                  value={fuel.dailyRoundTripKm}
                  onChange={(e) =>
                    onUpdateFuel({ ...fuel, dailyRoundTripKm: Number(e.target.value) })
                  }
                  className="horizon-range w-full"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-canvas p-3.5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-ink-soft flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5 text-brand-600" />
                    {ar ? 'صرفية السيارة (لتر/100 كم)' : 'Car Consumption (L/100km)'}
                  </span>
                  <strong className="font-latin text-ink">{fuel.litersPer100Km} L</strong>
                </div>
                <input
                  type="range"
                  min={4.5}
                  max={18}
                  step={0.1}
                  value={fuel.litersPer100Km}
                  onChange={(e) =>
                    onUpdateFuel({ ...fuel, litersPer100Km: Number(e.target.value) })
                  }
                  className="horizon-range w-full"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-canvas p-3.5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-ink-soft">
                    {ar ? 'أيام الدوام شهرياً' : 'Teaching Days / Month'}
                  </span>
                  <strong className="font-latin text-ink">{fuel.workDaysPerMonth}</strong>
                </div>
                <input
                  type="range"
                  min={10}
                  max={26}
                  step={1}
                  value={fuel.workDaysPerMonth}
                  onChange={(e) =>
                    onUpdateFuel({ ...fuel, workDaysPerMonth: Number(e.target.value) })
                  }
                  className="horizon-range w-full"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-canvas p-3.5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-ink-soft">
                    {ar ? 'مشاوير شخصية وعطلة نهاية الأسبوع' : 'Weekend & Personal km / mo'}
                  </span>
                  <strong className="font-latin text-ink">{fuel.weekendKmPerMonth} km</strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1000}
                  step={20}
                  value={fuel.weekendKmPerMonth}
                  onChange={(e) =>
                    onUpdateFuel({ ...fuel, weekendKmPerMonth: Number(e.target.value) })
                  }
                  className="horizon-range w-full"
                />
              </div>
            </div>
          </div>

          {/* Results Summary Card */}
          <div className="lg:col-span-5 rounded-2xl border border-brand-200 bg-brand-50/50 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-brand-800">
                <Fuel className="w-5 h-5" />
                <h2 className="font-bold text-base">
                  {ar ? 'التكلفة التقديرية للوقود' : 'Estimated Fuel Cost'}
                </h2>
              </div>

              <div>
                <p className="text-xs text-slate-600 mb-1">
                  {ar ? 'إجمالي البترول الشهري المتوقع' : 'Total Monthly Petrol Cost'}
                </p>
                <p className="text-3xl font-bold font-latin text-brand-800">
                  {formatOMR(totalMonthlyCost, state.lang, 3)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {ar
                    ? `يمثل ${pctOfSalary.toFixed(1)}% من راتبك (${totalMonthlyLiters.toFixed(0)} لتر شهرياً)`
                    : `${pctOfSalary.toFixed(1)}% of salary (${totalMonthlyLiters.toFixed(0)} L / month)`}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <dt className="text-slate-500">{ar ? 'مشوار الدوام اليومي' : 'Daily Commute'}</dt>
                  <dd className="font-bold font-latin text-ink mt-1">
                    {formatOMR(dailyWorkCost, state.lang, 3)}
                  </dd>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <dt className="text-slate-500">{ar ? 'الدوام فقط / شهر' : 'Work Only / Mo'}</dt>
                  <dd className="font-bold font-latin text-ink mt-1">
                    {formatOMR(monthlyWorkCost, state.lang, 3)}
                  </dd>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <dt className="text-slate-500">{ar ? 'المسافة الشهرية' : 'Monthly Distance'}</dt>
                  <dd className="font-bold font-latin text-ink mt-1">{totalMonthlyKm} km</dd>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <dt className="text-slate-500">{ar ? 'تكلفة السنة كاملة' : 'Annual Fuel Cost'}</dt>
                  <dd className="font-bold font-latin text-accent-700 mt-1">
                    {formatOMR(annualFuelCost, state.lang, 0)}
                  </dd>
                </div>
              </dl>
            </div>

            <button type="button" onClick={handleSync} className="btn-brand w-full py-3 px-4 text-sm">
              {syncedMsg ? <Check className="w-4 h-4" /> : <Fuel className="w-4 h-4" />}
              <span>
                {syncedMsg
                  ? ar
                    ? `تم ضبط سقف البترول على ${Math.ceil(totalMonthlyCost)} ر.ع`
                    : `Fuel cap updated to ${Math.ceil(totalMonthlyCost)} OMR`
                  : ar
                    ? `اعتمد ${Math.ceil(totalMonthlyCost)} ر.ع كسقف البترول الشهري`
                    : `Set ${Math.ceil(totalMonthlyCost)} OMR as Monthly Fuel Cap`}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Instant Tank Refuel Logger */}
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-ink">
              {ar ? 'تسجيل تعبئة سريعة باللتر' : 'Quick Tank Refuel Logger'}
            </h2>
            <p className="text-xs text-slate-500">
              {ar
                ? 'أدخل عدد اللترات من شاشة مضخة المحطة وسجّل المصروف بضغطة زر'
                : 'Enter liters from the pump display and log the exact OMR amount immediately'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                min="1"
                step="1"
                value={litersInput}
                onChange={(e) => setLitersInput(e.target.value)}
                className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold font-latin text-ink"
              />
              <span className="text-xs font-semibold text-slate-500">{ar ? 'لتر' : 'Liters'}</span>
            </div>

            <div className="rounded-xl bg-canvas border border-slate-200 px-3.5 py-2.5 text-sm font-bold font-latin text-brand-700">
              = {formatOMR(refuelCost, state.lang, 3)}
            </div>

            <button
              type="button"
              onClick={handleQuickRefuelLog}
              className="btn-primary px-4 py-2.5 text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{ar ? 'تسجيل كمصروف بترول' : 'Log Refuel'}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
