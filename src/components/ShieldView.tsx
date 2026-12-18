import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Clock, ShieldAlert, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react'
import type { CoolDownItem, Expense, MeezanState } from '../types.ts'
import { formatOMR, getTodayISO, roundOMR, uid } from '../utils/format.ts'
import { AnimatedNumber } from './HorizonMotion.tsx'

interface ShieldViewProps {
  state: MeezanState
  activeMonth: string
  onAddCoolDown: (item: CoolDownItem) => void
  onResolveCoolDown: (id: string, status: 'resisted' | 'bought', expenseIfBought?: Expense) => void
  onDeleteCoolDown: (id: string) => void
}

const TEMPTATION_SAMPLES = [
  { titleAr: 'عطر فاخر جديد', titleEn: 'Luxury Perfume', price: 38 },
  { titleAr: 'ساعة ذكية جديدة', titleEn: 'New Smartwatch', price: 75 },
  { titleAr: 'عشاء مطعم راقٍ', titleEn: 'Fine Dining Dinner', price: 18 },
  { titleAr: 'ترقية الهاتف', titleEn: 'Phone Upgrade', price: 290 },
]

export function ShieldView({
  state,
  activeMonth,
  onAddCoolDown,
  onResolveCoolDown,
  onDeleteCoolDown,
}: ShieldViewProps) {
  const ar = state.lang === 'ar'
  const [itemTitle, setItemTitle] = useState('')
  const [priceStr, setPriceStr] = useState('')
  const [reason, setReason] = useState('')

  const hourlyWage = state.salary / Math.max(1, state.monthlyWorkHours)
  const dailySavingsAvg = Math.max(
    1,
    (state.salary - Object.values(state.envelopes).reduce((a, b) => a + b, 0)) / 30,
  )

  const parsedPrice = Number.parseFloat(priceStr)
  const validPrice = Number.isFinite(parsedPrice) && parsedPrice > 0
  const workHoursNeeded = validPrice ? parsedPrice / hourlyWage : 0
  const savingsDaysDelayed = validPrice ? parsedPrice / dailySavingsAvg : 0
  const pctOfSalary = validPrice ? (parsedPrice / state.salary) * 100 : 0

  const waitingItems = state.coolDownItems.filter((c) => c.status === 'waiting')
  const resistedItems = state.coolDownItems.filter((c) => c.status === 'resisted')
  const totalResisted = roundOMR(resistedItems.reduce((a, c) => a + c.price, 0))

  function handlePark72h(e: React.FormEvent) {
    e.preventDefault()
    if (!itemTitle.trim() || !validPrice) return
    onAddCoolDown({
      id: uid('cd'),
      title: itemTitle.trim(),
      price: roundOMR(parsedPrice),
      createdAt: new Date().toISOString(),
      status: 'waiting',
      reason: reason.trim() || undefined,
    })
    setItemTitle('')
    setPriceStr('')
    setReason('')
  }

  function hoursRemaining(createdAt: string): number {
    const elapsed = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60)
    return Math.max(0, Math.ceil(72 - elapsed))
  }

  function handleBought(item: CoolDownItem) {
    const today = getTodayISO()
    const date = today.startsWith(activeMonth) ? today : `${activeMonth}-01`
    onResolveCoolDown(item.id, 'bought', {
      id: uid('exp'),
      amount: item.price,
      category: 'personal',
      title: item.title,
      date,
      monthKey: activeMonth,
      payment: 'card',
      essential: false,
      note: ar ? 'بعد فترة انتظار 72 ساعة' : 'Purchased after 72h wait',
    })
  }

  return (
    <div className="space-y-6">
      {/* Main Impulse Check */}
      <section className="surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-ink">
              {ar ? 'درع منع الصرف — اختبار قبل الشراء' : 'Impulse Spend Shield — Pause Before Paying'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {ar
                ? 'جرّب تسعير أي رغبة شرائية بساعات التدريس الحقيقية، وأجّلها 72 ساعة لتحفظ مالك'
                : 'Convert any impulse price into real teaching hours and park wants for 72 hours'}
            </p>
          </div>

          <div className="rounded-xl bg-brand-50 border border-brand-200 px-4 py-2.5 flex items-center gap-2.5 self-start">
            <ShieldCheck className="w-5 h-5 text-brand-700 shrink-0" />
            <div>
              <div className="text-[11px] text-brand-800">
                {ar ? 'إجمالي ما وفّرته بالتراجع' : 'Total Saved by Resisting'}
              </div>
              <div className="text-base font-bold text-brand-900">
                <AnimatedNumber
                  value={totalResisted}
                  decimals={3}
                  prefix={ar ? '' : 'OMR '}
                  suffix={ar ? ' ر.ع' : ''}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 1-Tap Test Chips */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <span className="text-xs font-semibold text-slate-500">
            {ar ? 'أمثلة سريعة للاختبار:' : 'Quick test scenarios:'}
          </span>
          {TEMPTATION_SAMPLES.map((s) => (
            <button
              key={s.price}
              type="button"
              onClick={() => {
                setItemTitle(ar ? s.titleAr : s.titleEn)
                setPriceStr(String(s.price))
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-canvas hover:border-accent-400 hover:bg-accent-50 text-xs font-semibold text-ink transition-colors cursor-pointer"
            >
              <span>{ar ? s.titleAr : s.titleEn}</span>
              <span className="font-latin text-accent-600 ms-1.5">{s.price}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handlePark72h} className="lg:col-span-6 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1">
                {ar ? 'ماذا تفكر أن تشتري؟' : 'What are you tempted to buy?'}
              </label>
              <input
                type="text"
                required
                placeholder={ar ? 'مثال: عطر جديد، مطعم فاخر، إكسسوار سيارة...' : 'e.g., New perfume, gadget, car accessory...'}
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1">
                {ar ? 'السعر بالريال العماني' : 'Price in OMR'}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0.5"
                required
                placeholder="35.000"
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base font-bold font-latin text-ink focus:border-brand-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1">
                {ar ? 'هل تحتاجه فعلاً الآن؟ (ملاحظة لنفسك)' : 'Do you truly need it today?'}
              </label>
              <input
                type="text"
                placeholder={ar ? 'مثال: لدي بديل يعمل حالياً، سأراجع نفسي بعد 3 أيام' : 'e.g., My current one still works fine'}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={!validPrice || !itemTitle.trim()}
              className="btn-primary w-full py-3 px-4 text-sm disabled:opacity-45"
            >
              <Clock className="w-4 h-4" />
              <span>{ar ? 'أجّل القرار 72 ساعة (قاعدة التبريد)' : 'Park for 72 Hours (Cool-Down Rule)'}</span>
            </button>
          </form>

          {/* Reality Check Panel */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-canvas p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center gap-2 text-ink">
              <ShieldAlert className="w-5 h-5 text-accent-500" />
              <h2 className="font-bold text-base">
                {ar ? 'التكلفة الحقيقية من وقتك وراتبك' : 'True Cost in Teaching Time'}
              </h2>
            </div>

            {validPrice ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl bg-white border border-slate-200 p-3 text-center">
                    <div className="text-[11px] text-slate-500">{ar ? 'ساعات تدريس' : 'Work Hours'}</div>
                    <div className="text-xl font-bold text-accent-600 mt-1">
                      <AnimatedNumber value={workHoursNeeded} decimals={1} suffix="h" />
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3 text-center">
                    <div className="text-[11px] text-slate-500">{ar ? 'نسبة من الراتب' : '% of Salary'}</div>
                    <div className="text-xl font-bold text-ink mt-1">
                      <AnimatedNumber value={pctOfSalary} decimals={1} suffix="%" />
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3 text-center">
                    <div className="text-[11px] text-slate-500">{ar ? 'تأخير هدفك' : 'Goal Delay'}</div>
                    <div className="text-xl font-bold text-brand-700 mt-1">
                      <AnimatedNumber
                        value={Math.ceil(savingsDaysDelayed)}
                        decimals={0}
                        suffix={ar ? ' يوم' : 'd'}
                      />
                    </div>
                  </div>
                </div>

                {/* Visual Impact Meter */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>{ar ? 'أثر الشراء على راتب الشهر' : 'Monthly Salary Impact'}</span>
                    <span className="font-latin font-semibold text-accent-600">
                      {Math.min(100, pctOfSalary).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-accent-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, pctOfSalary * 2.5)}%` }}
                      transition={{ type: 'spring', stiffness: 90, damping: 18 }}
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-accent-200 p-4 text-xs sm:text-sm text-ink-soft leading-relaxed">
                  {ar ? (
                    <>
                      شراء هذا الغرض بسعر{' '}
                      <strong className="font-latin text-ink">{formatOMR(parsedPrice, state.lang, 3)}</strong>{' '}
                      يعني أنك عملت{' '}
                      <strong className="font-latin text-accent-600">{workHoursNeeded.toFixed(1)} ساعة</strong>{' '}
                      في المدرسة مقابل هذا المنتج فقط. إذا أجّلته 72 ساعة، غالباً تختفي 80% من الرغبة الفورية!
                    </>
                  ) : (
                    <>
                      Spending <strong className="font-latin text-ink">{formatOMR(parsedPrice, state.lang, 3)}</strong>{' '}
                      trades <strong className="font-latin text-accent-600">{workHoursNeeded.toFixed(1)} hours</strong> of
                      classroom work. Waiting 72 hours eliminates most impulse purchases.
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-white border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                {ar
                  ? 'اضغط على أحد الأمثلة أعلاه أو أدخل سعراً بالريال العماني لترى تكلفته الحقيقية بساعات عملك.'
                  : 'Tap a quick scenario above or enter an OMR price to see its real cost in teaching hours.'}
              </div>
            )}

            <p className="text-[11px] text-slate-500">
              {ar
                ? `الحساب مبني على راتب ${formatOMR(state.salary, state.lang, 0)} ÷ ${state.monthlyWorkHours} ساعة عمل شهرياً (${formatOMR(hourlyWage, state.lang, 3)}/ساعة).`
                : `Based on ${formatOMR(state.salary, state.lang, 0)} ÷ ${state.monthlyWorkHours} hrs/mo (${formatOMR(hourlyWage, state.lang, 3)}/hr).`}
            </p>
          </div>
        </div>
      </section>

      {/* Active 72-Hour Waiting List */}
      <section className="surface p-5 sm:p-6">
        <h2 className="text-base font-bold text-ink mb-3">
          {ar ? `قائمة الانتظار (72 ساعة) — ${waitingItems.length}` : `72-Hour Waiting List (${waitingItems.length})`}
        </h2>

        {waitingItems.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            {ar
              ? 'لا توجد مشتريات معلّقة حالياً — ممتاز، استمر في حفظ راتبك!'
              : 'No pending impulse items — great discipline!'}
          </p>
        ) : (
          <div className="space-y-3">
            {waitingItems.map((item) => {
              const hrs = hoursRemaining(item.createdAt)
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-canvas p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-ink">{item.title}</h3>
                      <span className="font-bold font-latin text-sm text-accent-600">
                        {formatOMR(item.price, state.lang, 3)}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                        {hrs > 0
                          ? ar
                            ? `متبقي ${hrs} ساعة`
                            : `${hrs}h remaining`
                          : ar
                            ? 'انتهت 72 ساعة'
                            : '72h complete'}
                      </span>
                    </div>
                    {item.reason && <p className="text-xs text-slate-500 mt-1">{item.reason}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onResolveCoolDown(item.id, 'resisted')}
                      className="btn-brand px-3 py-2 text-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{ar ? 'تراجعت ووفّرت' : 'Resisted & Saved'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBought(item)}
                      className="btn-secondary px-3 py-2 text-xs"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{ar ? 'اشتريته' : 'Bought'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCoolDown(item.id)}
                      className="p-2 text-slate-400 hover:text-accent-600 cursor-pointer"
                      aria-label={ar ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Resisted Wins Archive */}
      {resistedItems.length > 0 && (
        <section className="surface p-5 sm:p-6">
          <h2 className="text-base font-bold text-ink mb-3">
            {ar ? 'سجل المبالغ التي حفظتها بذكاء' : 'Impulse Purchases You Resisted'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {resistedItems.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-brand-200 bg-brand-50/50 p-3.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink truncate">{item.title}</div>
                  {item.reason && <div className="text-[11px] text-slate-500 truncate">{item.reason}</div>}
                </div>
                <span className="text-sm font-bold font-latin text-brand-700 shrink-0">
                  +{formatOMR(item.price, state.lang, 0)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
