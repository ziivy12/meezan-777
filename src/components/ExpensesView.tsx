import { useMemo, useState } from 'react'
import { Download, Filter, Plus, Printer, Search, Trash2 } from 'lucide-react'
import { CATEGORIES, CATEGORY_MAP, PAYMENT_METHODS, QUICK_EXPENSES } from '../data/defaults.ts'
import type { CategoryId, Expense, MeezanState } from '../types.ts'
import { formatOMR, formatShortDate, getTodayISO, roundOMR, uid } from '../utils/format.ts'

interface ExpensesViewProps {
  state: MeezanState
  activeMonth: string
  onOpenQuickAdd: () => void
  onQuickLog: (expense: Expense) => void
  onDeleteExpense: (id: string) => void
  onExportCsv: () => void
}

export function ExpensesView({
  state,
  activeMonth,
  onOpenQuickAdd,
  onQuickLog,
  onDeleteExpense,
  onExportCsv,
}: ExpensesViewProps) {
  const ar = state.lang === 'ar'
  const [query, setQuery] = useState('')
  const [catFilter, setCatFilter] = useState<'all' | CategoryId>('all')
  const [typeFilter, setTypeFilter] = useState<'all' | 'essential' | 'non'>('all')

  const monthExpenses = useMemo(() => {
    return state.expenses
      .filter((e) => e.monthKey === activeMonth)
      .filter((e) => (catFilter === 'all' ? true : e.category === catFilter))
      .filter((e) =>
        typeFilter === 'all' ? true : typeFilter === 'essential' ? e.essential : !e.essential,
      )
      .filter((e) => {
        if (!query.trim()) return true
        const q = query.trim().toLowerCase()
        return e.title.toLowerCase().includes(q) || (e.note ?? '').toLowerCase().includes(q)
      })
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [state.expenses, activeMonth, catFilter, typeFilter, query])

  const filteredSum = roundOMR(monthExpenses.reduce((acc, e) => acc + e.amount, 0))

  function handleInstantTap(preset: (typeof QUICK_EXPENSES)[number]) {
    const today = getTodayISO()
    const date = today.startsWith(activeMonth) ? today : `${activeMonth}-01`
    onQuickLog({
      id: uid('exp'),
      amount: preset.amount,
      category: preset.category,
      title: ar ? preset.titleAr : preset.titleEn,
      date,
      monthKey: activeMonth,
      payment: 'card',
      essential: preset.essential,
    })
  }

  return (
    <div className="space-y-5">
      {/* Instant 1-Tap Logger Bar */}
      <section className="surface p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <div>
            <h1 className="text-lg font-bold text-ink">
              {ar ? 'سجل المصاريف اليومي' : 'Daily Expense Ledger'}
            </h1>
            <p className="text-xs text-slate-500">
              {ar
                ? 'اضغط ضغطة واحدة لتسجيل المصاريف المتكررة فوراً، أو أضف مبلغاً مخصصاً'
                : 'Tap once to log recurring Omani daily spends, or add a custom entry'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onOpenQuickAdd} className="btn-primary px-4 py-2.5 text-xs sm:text-sm">
              <Plus className="w-4 h-4" />
              <span>{ar ? 'مصروف مخصص' : 'Custom Entry'}</span>
            </button>
            <button type="button" onClick={onExportCsv} className="btn-secondary px-3 py-2.5 text-xs">
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary px-3 py-2.5 text-xs no-print"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{ar ? 'طباعة' : 'Print'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_EXPENSES.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => handleInstantTap(q)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-canvas hover:border-brand-500 hover:bg-brand-50 text-xs font-semibold text-ink transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-brand-600" />
              <span>{ar ? q.titleAr : q.titleEn}</span>
              <span className="font-latin text-brand-700">{formatOMR(q.amount, state.lang, 3)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Filters & Search */}
      <section className="surface p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={ar ? 'ابحث في المصاريف (بترول، قهوة، محطة...)' : 'Search expenses...'}
              className="w-full rounded-xl border border-slate-300 bg-white ps-9 pe-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4 relative">
            <Filter className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as 'all' | CategoryId)}
              className="w-full rounded-xl border border-slate-300 bg-white ps-9 pe-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
            >
              <option value="all">{ar ? 'جميع التصنيفات' : 'All Categories'}</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {ar ? c.labelAr : c.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3 grid grid-cols-3 rounded-xl border border-slate-200 p-1 bg-canvas text-xs font-semibold">
            {(
              [
                ['all', ar ? 'الكل' : 'All'],
                ['essential', ar ? 'ضروري' : 'Need'],
                ['non', ar ? 'كمالي' : 'Want'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTypeFilter(val)}
                className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                  typeFilter === val ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Ribbon */}
        <div className="flex items-center justify-between rounded-xl bg-canvas border border-slate-200 px-4 py-2.5 text-xs sm:text-sm">
          <span className="text-slate-600">
            {ar ? `عدد العمليات المعروضة: ${monthExpenses.length}` : `Showing ${monthExpenses.length} entries`}
          </span>
          <span className="font-bold font-latin text-ink">
            {ar ? 'المجموع: ' : 'Total: '}
            {formatOMR(filteredSum, state.lang, 3)}
          </span>
        </div>

        {/* Expense Items */}
        {monthExpenses.length === 0 ? (
          <div className="text-center py-12 px-4">
            <p className="text-base font-bold text-ink mb-1">
              {ar ? 'لا توجد مصاريف مسجلة في هذا العرض' : 'No expenses logged for this filter'}
            </p>
            <p className="text-xs text-slate-500 mb-4">
              {ar
                ? 'كل يوم بدون مصاريف يعني رصيداً أكبر في صندوق التوفير.'
                : 'Every zero-expense day boosts your monthly savings.'}
            </p>
            <button type="button" onClick={onOpenQuickAdd} className="btn-primary px-4 py-2.5 text-xs">
              <Plus className="w-4 h-4" />
              <span>{ar ? 'أضف أول مصروف' : 'Add Expense'}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {monthExpenses.map((exp) => {
              const meta = CATEGORY_MAP[exp.category]
              const pm = PAYMENT_METHODS.find((m) => m.id === exp.payment)
              return (
                <div
                  key={exp.id}
                  className="py-3.5 flex items-center justify-between gap-3 hover:bg-canvas/50 px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-ink truncate">{exp.title}</p>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            exp.essential
                              ? 'bg-brand-50 text-brand-700'
                              : 'bg-accent-50 text-accent-700'
                          }`}
                        >
                          {exp.essential ? (ar ? 'ضروري' : 'Essential') : ar ? 'كمالي' : 'Non-Essential'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        <span>{ar ? meta.labelAr : meta.labelEn}</span>
                        <span className="mx-1.5">•</span>
                        <span className="font-latin">{formatShortDate(exp.date, state.lang)}</span>
                        {pm && (
                          <>
                            <span className="mx-1.5">•</span>
                            <span>{ar ? pm.labelAr : pm.labelEn}</span>
                          </>
                        )}
                        {exp.note && (
                          <>
                            <span className="mx-1.5">•</span>
                            <span>{exp.note}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-sm font-bold font-latin text-ink">
                      {formatOMR(exp.amount, state.lang, 3)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(exp.id)}
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-accent-600 hover:bg-accent-50 flex items-center justify-center cursor-pointer no-print"
                      aria-label={ar ? 'حذف المصروف' : 'Delete expense'}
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
    </div>
  )
}
