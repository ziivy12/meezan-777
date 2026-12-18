import { useEffect, useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import { CATEGORIES, PAYMENT_METHODS, QUICK_EXPENSES } from '../data/defaults.ts'
import type { CategoryId, Expense, Lang, PaymentMethod } from '../types.ts'
import { formatOMR, getTodayISO, roundOMR, uid } from '../utils/format.ts'

interface QuickExpenseModalProps {
  open: boolean
  onClose: () => void
  onAdd: (expense: Expense) => void
  lang: Lang
  defaultMonthKey: string
  prefill?: { category?: CategoryId; date?: string } | null
}

export function QuickExpenseModal({
  open,
  onClose,
  onAdd,
  lang,
  defaultMonthKey,
  prefill,
}: QuickExpenseModalProps) {
  const ar = lang === 'ar'
  const today = getTodayISO()
  const initialDate = today.startsWith(defaultMonthKey) ? today : `${defaultMonthKey}-01`

  const [amountStr, setAmountStr] = useState('')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<CategoryId>('fuel')
  const [payment, setPayment] = useState<PaymentMethod>('card')
  const [date, setDate] = useState(initialDate)
  const [essential, setEssential] = useState(true)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (open) {
      const t = getTodayISO()
      setDate(prefill?.date || (t.startsWith(defaultMonthKey) ? t : `${defaultMonthKey}-01`))
      if (prefill?.category) setCategory(prefill.category)
    }
  }, [open, defaultMonthKey, prefill])

  if (!open) return null

  const parsedAmount = Number.parseFloat(amountStr.replace(',', '.'))
  const isValid = Number.isFinite(parsedAmount) && parsedAmount > 0 && title.trim().length > 0

  function applyQuick(preset: (typeof QUICK_EXPENSES)[number]) {
    setAmountStr(preset.amount.toFixed(3))
    setTitle(ar ? preset.titleAr : preset.titleEn)
    setCategory(preset.category)
    setEssential(preset.essential)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isValid) return
    const cleanDate = date || getTodayISO()
    const expense: Expense = {
      id: uid('exp'),
      amount: roundOMR(parsedAmount),
      category,
      title: title.trim(),
      date: cleanDate,
      monthKey: cleanDate.slice(0, 7),
      payment,
      essential,
      note: note.trim() || undefined,
    }
    onAdd(expense)
    setAmountStr('')
    setTitle('')
    setNote('')
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={ar ? 'تسجيل مصروف جديد' : 'Log New Expense'}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-float p-5 sm:p-6 pb-8 sm:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-ink">
              {ar ? 'تسجيل مصروف جديد' : 'Log New Expense'}
            </h2>
            <p className="text-xs text-slate-500">
              {ar ? 'أدخل المبلغ بالريال والبيسة أو اختر اختصاراً جاهزاً' : 'Enter OMR amount or pick a quick preset'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-slate-200 text-slate-500 hover:text-ink hover:bg-slate-50 flex items-center justify-center cursor-pointer"
            aria-label={ar ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mb-4">
          <p className="text-xs font-semibold text-slate-500 mb-2">
            {ar ? 'اختصارات سريعة' : 'Quick Fill'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_EXPENSES.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => applyQuick(q)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-canvas hover:border-brand-400 hover:bg-brand-50 text-xs font-medium text-ink transition-colors cursor-pointer"
              >
                <span>{ar ? q.titleAr : q.titleEn}</span>
                <span className="font-latin text-brand-700 ms-1.5">
                  {formatOMR(q.amount, lang, 3)}
                </span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                {ar ? 'المبلغ (ريال عماني)' : 'Amount (OMR)'}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.001"
                  min="0.001"
                  required
                  placeholder="0.000"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base font-bold font-latin text-ink focus:border-brand-600 focus:outline-none"
                />
                <span className="absolute inset-y-0 end-3 flex items-center text-xs font-semibold text-slate-400 pointer-events-none">
                  {ar ? 'ر.ع' : 'OMR'}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                {ar ? 'التاريخ' : 'Date'}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-latin text-ink focus:border-brand-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1.5">
              {ar ? 'وصف المصروف' : 'Description'}
            </label>
            <input
              type="text"
              required
              placeholder={ar ? 'مثال: بترول M91 للدوام، غداء، كرك...' : 'e.g., School petrol M91, lunch...'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1.5">
              {ar ? 'التصنيف' : 'Category'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((c) => {
                const active = category === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-semibold text-start transition-colors cursor-pointer truncate ${
                      active
                        ? 'border-brand-600 bg-brand-50 text-brand-800'
                        : 'border-slate-200 bg-white text-ink-soft hover:border-slate-300'
                    }`}
                  >
                    {ar ? c.labelAr : c.labelEn}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                {ar ? 'نوع المصروف' : 'Priority Type'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEssential(true)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    essential
                      ? 'border-brand-600 bg-brand-50 text-brand-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {ar ? 'ضروري' : 'Essential'}
                </button>
                <button
                  type="button"
                  onClick={() => setEssential(false)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    !essential
                      ? 'border-accent-500 bg-accent-50 text-accent-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {ar ? 'كمالي / رغبة' : 'Non-Essential'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                {ar ? 'طريقة الدفع' : 'Payment Method'}
              </label>
              <select
                value={payment}
                onChange={(e) => setPayment(e.target.value as PaymentMethod)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.id} value={pm.id}>
                    {ar ? pm.labelAr : pm.labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1.5">
              {ar ? 'ملاحظة اختيارية' : 'Optional Note'}
            </label>
            <input
              type="text"
              placeholder={ar ? 'اسم المحطة أو سبب الصرف...' : 'Station name or context...'}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="submit"
              disabled={!isValid}
              className="btn-primary flex-1 py-3 px-4 text-sm disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isValid ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{ar ? 'حفظ المصروف' : 'Save Expense'}</span>
            </button>
            <button type="button" onClick={onClose} className="btn-secondary py-3 px-4 text-sm">
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
