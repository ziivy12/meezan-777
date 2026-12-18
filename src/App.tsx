import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  Fuel,
  Globe,
  LayoutDashboard,
  Plus,
  ReceiptText,
  RotateCcw,
  Settings,
  ShieldCheck,
  Smartphone,
  Target,
} from 'lucide-react'
import { ExpensesView } from './components/ExpensesView.tsx'
import { FuelCalculatorView } from './components/FuelCalculatorView.tsx'
import { GoalsWealthView } from './components/GoalsWealthView.tsx'
import { CelebrationBurst, HorizonBackdrop } from './components/HorizonMotion.tsx'
import { LogoMark } from './components/LogoMark.tsx'
import { OverviewView } from './components/OverviewView.tsx'
import { PwaInstallModal, type BeforeInstallPromptEvent } from './components/PwaInstallModal.tsx'
import { QuickExpenseModal } from './components/QuickExpenseModal.tsx'
import { SettingsView } from './components/SettingsView.tsx'
import { ShieldView } from './components/ShieldView.tsx'
import {
  CATEGORY_MAP,
  PRESET_PLANS,
  createCleanMonthState,
  createInitialState,
} from './data/defaults.ts'
import type {
  CategoryId,
  CoolDownItem,
  Expense,
  ExtraIncome,
  FuelSettings,
  MeezanState,
  PresetMode,
  SavingsGoal,
  TabId,
} from './types.ts'
import { formatMonthLabel, getMonthKey, roundOMR, shiftMonthKey } from './utils/format.ts'

const STORAGE_KEY = 'meezan-777-state-v1'

function loadState(): MeezanState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw) as Partial<MeezanState>
    const base = createInitialState()
    return {
      ...base,
      ...parsed,
      envelopes: { ...base.envelopes, ...parsed.envelopes },
      fuel: { ...base.fuel, ...parsed.fuel },
    }
  } catch {
    return createInitialState()
  }
}

interface ToastState {
  message: string
  undoExpenseId?: string
}

export default function App() {
  const [state, setState] = useState<MeezanState>(loadState)
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [activeMonth, setActiveMonth] = useState<string>(() => getMonthKey())
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [quickAddPrefill, setQuickAddPrefill] = useState<{ category?: CategoryId; date?: string } | null>(null)
  const [installOpen, setInstallOpen] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [burstKey, setBurstKey] = useState(0)
  const toastTimerRef = useRef<number | null>(null)

  const ar = state.lang === 'ar'

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore quota errors
    }
  }, [state])

  useEffect(() => {
    document.documentElement.lang = state.lang
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr'
  }, [state.lang])

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
    setIsStandalone(standalone)

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  }, [])

  function notify(message: string, undoExpenseId?: string) {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    setToast({ message, undoExpenseId })
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, undoExpenseId ? 4200 : 2800)
  }

  function celebrate() {
    setBurstKey((k) => k + 1)
  }

  async function handleNativeInstall() {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    await deferredPrompt.userChoice
    setDeferredPrompt(null)
    setInstallOpen(false)
  }

  function openQuickAdd(prefill?: { category?: CategoryId; date?: string }) {
    setQuickAddPrefill(prefill ?? null)
    setQuickAddOpen(true)
  }

  function handleAddExpense(expense: Expense) {
    setState((prev) => ({
      ...prev,
      isDemoData: false,
      expenses: [expense, ...prev.expenses],
    }))
    notify(
      ar ? `تم تسجيل المصروف (${expense.amount.toFixed(3)} ر.ع)` : `Logged OMR ${expense.amount.toFixed(3)}`,
      expense.id,
    )
  }

  function handleDeleteExpense(id: string) {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }))
    notify(ar ? 'تم حذف المصروف' : 'Expense deleted')
  }

  function handleAddExtraIncome(income: ExtraIncome) {
    setState((prev) => ({
      ...prev,
      isDemoData: false,
      extraIncomes: [income, ...prev.extraIncomes],
    }))
    celebrate()
    notify(ar ? `تم إضافة دخل جانبي +${income.amount.toFixed(3)} ر.ع` : `Added side income +OMR ${income.amount.toFixed(3)}`)
  }

  function handleDeleteExtraIncome(id: string) {
    setState((prev) => ({
      ...prev,
      extraIncomes: prev.extraIncomes.filter((i) => i.id !== id),
    }))
    notify(ar ? 'تم حذف الدخل الإضافي' : 'Side income removed')
  }

  function handleSelectPreset(preset: PresetMode) {
    setState((prev) => ({
      ...prev,
      activePreset: preset,
      envelopes: { ...PRESET_PLANS[preset].envelopes },
    }))
    notify(ar ? `تم تطبيق خطة: ${PRESET_PLANS[preset].labelAr}` : `Applied plan: ${PRESET_PLANS[preset].labelEn}`)
  }

  function handleUpdateEnvelope(category: CategoryId, value: number) {
    setState((prev) => ({
      ...prev,
      envelopes: { ...prev.envelopes, [category]: roundOMR(value) },
    }))
  }

  function handleUpdateFuel(fuel: FuelSettings) {
    setState((prev) => ({ ...prev, fuel }))
  }

  function handleContributeGoal(goalId: string, delta: number) {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? { ...g, saved: roundOMR(Math.max(0, Math.min(g.target, g.saved + delta))) }
          : g,
      ),
    }))
    if (delta > 0) celebrate()
    notify(
      delta > 0
        ? ar
          ? `تمت إضافة +${delta} ر.ع للهدف`
          : `Added +${delta} OMR to goal`
        : ar
          ? `تم تعديل رصيد الهدف (${delta} ر.ع)`
          : `Adjusted goal (${delta} OMR)`,
    )
  }

  function handleAddGoal(goal: SavingsGoal) {
    setState((prev) => ({ ...prev, goals: [...prev.goals, goal] }))
    celebrate()
    notify(ar ? 'تم إنشاء هدف توفير جديد' : 'New savings goal created')
  }

  function handleDeleteGoal(goalId: string) {
    setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== goalId) }))
  }

  function handleContributeSinking(fundId: string, delta: number) {
    setState((prev) => ({
      ...prev,
      sinkingFunds: prev.sinkingFunds.map((f) =>
        f.id === fundId
          ? { ...f, savedSoFar: roundOMR(Math.min(f.annualCost, f.savedSoFar + delta)) }
          : f,
      ),
    }))
    celebrate()
    notify(ar ? 'تم تغذية الصندوق السنوي' : 'Sinking fund updated')
  }

  function handleAddCoolDown(item: CoolDownItem) {
    setState((prev) => ({
      ...prev,
      coolDownItems: [item, ...prev.coolDownItems],
    }))
    notify(ar ? 'تم تأجيل الشراء 72 ساعة لحماية راتبك' : 'Purchase parked for 72 hours')
  }

  function handleResolveCoolDown(
    id: string,
    status: 'resisted' | 'bought',
    expenseIfBought?: Expense,
  ) {
    setState((prev) => ({
      ...prev,
      coolDownItems: prev.coolDownItems.map((c) => (c.id === id ? { ...c, status } : c)),
      expenses: expenseIfBought ? [expenseIfBought, ...prev.expenses] : prev.expenses,
    }))
    if (status === 'resisted') celebrate()
    notify(
      status === 'resisted'
        ? ar
          ? 'أحسنت! تم حفظ المبلغ في سجل الانتصارات المالية'
          : 'Great job! Added to your resisted savings'
        : ar
          ? 'تم تسجيل العملية في سجل المصاريف'
          : 'Logged purchase to expenses',
    )
  }

  function handleDeleteCoolDown(id: string) {
    setState((prev) => ({
      ...prev,
      coolDownItems: prev.coolDownItems.filter((c) => c.id !== id),
    }))
  }

  function handleExportCsv() {
    const monthExps = state.expenses.filter((e) => e.monthKey === activeMonth)
    const header = ['Date', 'Title', 'Category', 'Amount_OMR', 'Type', 'Payment', 'Note']
    const rows = monthExps.map((e) => [
      e.date,
      `"${e.title.replace(/"/g, '""')}"`,
      CATEGORY_MAP[e.category].labelEn,
      e.amount.toFixed(3),
      e.essential ? 'Essential' : 'Non-Essential',
      e.payment,
      `"${(e.note ?? '').replace(/"/g, '""')}"`,
    ])
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `meezan-777-${activeMonth}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `meezan-777-backup-${getMonthKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
    notify(ar ? 'تم تنزيل النسخة الاحتياطية' : 'Backup downloaded')
  }

  function handleImportJson(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw) as Partial<MeezanState>
      if (typeof parsed.salary !== 'number' || !Array.isArray(parsed.expenses)) return false
      const base = createInitialState()
      setState({
        ...base,
        ...parsed,
        envelopes: { ...base.envelopes, ...parsed.envelopes },
        fuel: { ...base.fuel, ...parsed.fuel },
      })
      return true
    } catch {
      return false
    }
  }

  function handleStartClean() {
    setState((prev) => createCleanMonthState(prev))
    notify(ar ? 'أصبح سجل مصاريفك نظيفاً وجاهزاً للبدء من الصفر!' : 'Started clean with 0 expenses!')
  }

  function handleResetAll() {
    setState(createInitialState())
    notify(ar ? 'تمت إعادة الإعدادات الافتراضية' : 'Reset to defaults')
  }

  const navItems: { id: TabId; labelAr: string; labelEn: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', labelAr: 'الملخص', labelEn: 'Overview', icon: LayoutDashboard },
    { id: 'expenses', labelAr: 'المصاريف', labelEn: 'Expenses', icon: ReceiptText },
    { id: 'fuel', labelAr: 'البترول', labelEn: 'Fuel', icon: Fuel },
    { id: 'goals', labelAr: 'الأهداف', labelEn: 'Goals', icon: Target },
    { id: 'shield', labelAr: 'درع الصرف', labelEn: 'Shield', icon: ShieldCheck },
    { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings },
  ]

  const mobileTabs = navItems.slice(0, 5)

  return (
    <div className="min-h-dvh flex flex-col text-ink relative isolate">
      <HorizonBackdrop />
      <CelebrationBurst burstKey={burstKey} />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/90 pt-safe no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <LogoMark className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-base sm:text-lg tracking-tight text-ink truncate">
                  {ar ? 'ميزان 777' : 'Meezan 777'}
                </span>
                <span className="hidden sm:inline-block text-[11px] font-semibold font-latin px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                  OMR
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                {ar ? 'حارس راتب المعلم وتخطيط التوفير' : 'Teacher Salary & Savings Guard'}
              </p>
            </div>
          </div>

          {/* Desktop Month Switcher */}
          <div className="hidden sm:flex items-center gap-1 rounded-xl border border-slate-200 bg-canvas px-1.5 py-1">
            <button
              type="button"
              onClick={() => setActiveMonth((m) => shiftMonthKey(m, -1))}
              className="w-7 h-7 rounded-lg hover:bg-white flex items-center justify-center text-slate-600 cursor-pointer"
              aria-label={ar ? 'الشهر السابق' : 'Previous month'}
            >
              <ChevronRight className="w-4 h-4 ltr:rotate-180" />
            </button>
            <span className="text-xs font-semibold text-ink px-2 min-w-[100px] text-center truncate">
              {formatMonthLabel(activeMonth, state.lang)}
            </span>
            <button
              type="button"
              onClick={() => setActiveMonth((m) => shiftMonthKey(m, 1))}
              className="w-7 h-7 rounded-lg hover:bg-white flex items-center justify-center text-slate-600 cursor-pointer"
              aria-label={ar ? 'الشهر التالي' : 'Next month'}
            >
              <ChevronLeft className="w-4 h-4 ltr:rotate-180" />
            </button>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {!isStandalone && (
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                className="btn-secondary px-2.5 sm:px-3 py-2 text-xs"
                title={ar ? 'تثبيت على شاشة الآيفون' : 'Add to Home Screen'}
              >
                <Smartphone className="w-4 h-4 text-brand-700" />
                <span className="hidden md:inline">{ar ? 'تثبيت كتطبيق' : 'Install App'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, lang: prev.lang === 'ar' ? 'en' : 'ar' }))}
              className="btn-secondary px-2.5 py-2 text-xs font-latin"
              aria-label="Toggle language"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              <span>{ar ? 'EN' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`md:hidden w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer ${
                activeTab === 'settings'
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
              aria-label={ar ? 'الإعدادات' : 'Settings'}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clean Mobile Month Switcher Sub-Bar (prevents iPhone header crowding) */}
        <div className="sm:hidden border-t border-slate-100 bg-canvas/70 px-4 py-1.5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveMonth((m) => shiftMonthKey(m, -1))}
            className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            aria-label={ar ? 'الشهر السابق' : 'Previous month'}
          >
            <ChevronRight className="w-4 h-4 ltr:rotate-180" />
          </button>
          <span className="text-xs font-bold text-ink">
            {formatMonthLabel(activeMonth, state.lang)}
          </span>
          <button
            type="button"
            onClick={() => setActiveMonth((m) => shiftMonthKey(m, 1))}
            className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            aria-label={ar ? 'الشهر التالي' : 'Next month'}
          >
            <ChevronLeft className="w-4 h-4 ltr:rotate-180" />
          </button>
        </div>

        {/* Desktop Animated Underline Navigation */}
        <nav
          aria-label={ar ? 'التنقل الرئيسي' : 'Primary Navigation'}
          className="hidden md:block border-t border-slate-100 bg-white/95"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between">
            <div className="flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const active = activeTab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                      active ? 'text-brand-700' : 'text-slate-600 hover:text-ink'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{ar ? item.labelAr : item.labelEn}</span>
                    {active && (
                      <motion.span
                        layoutId="meezan-desktop-tab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute bottom-0 inset-x-2 h-0.5 rounded-full bg-brand-600"
                      />
                    )}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => openQuickAdd()}
              className="btn-primary px-3.5 py-1.5 text-xs my-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{ar ? 'تسجيل مصروف' : 'Log Expense'}</span>
            </button>
          </div>
        </nav>
      </header>

      {/* Main Content with Smooth Animated View Transitions */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 pb-28 md:pb-12 space-y-5">
        {state.isDemoData && (
          <div className="rounded-xl border border-brand-200 bg-brand-50/95 backdrop-blur-sm px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print shadow-xs">
            <p className="text-xs sm:text-sm text-brand-900 leading-relaxed">
              {ar
                ? 'تعرض الصفحة حالياً أمثلة تجريبية لمصاريف معلم براتب 777 ر.ع لتوضيح الرسوم والحسابات. جاهز تبدأ حسابك الفعلي؟'
                : 'Previewing sample teacher expenses for a 777 OMR salary. Ready to track your own month?'}
            </p>
            <button
              type="button"
              onClick={handleStartClean}
              className="btn-brand px-3.5 py-2 text-xs shrink-0 self-start sm:self-auto"
            >
              {ar ? 'ابدأ شهري النظيف من الصفر' : 'Start Clean (0 Expenses)'}
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {activeTab === 'overview' && (
              <OverviewView
                state={state}
                activeMonth={activeMonth}
                onOpenQuickAdd={openQuickAdd}
                onQuickLogExpense={handleAddExpense}
                onDeleteExpense={handleDeleteExpense}
                onSelectPreset={handleSelectPreset}
                onUpdateEnvelope={handleUpdateEnvelope}
                onAddExtraIncome={handleAddExtraIncome}
                onDeleteExtraIncome={handleDeleteExtraIncome}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'expenses' && (
              <ExpensesView
                state={state}
                activeMonth={activeMonth}
                onOpenQuickAdd={() => openQuickAdd()}
                onQuickLog={handleAddExpense}
                onDeleteExpense={handleDeleteExpense}
                onExportCsv={handleExportCsv}
              />
            )}

            {activeTab === 'fuel' && (
              <FuelCalculatorView
                state={state}
                activeMonth={activeMonth}
                onUpdateFuel={handleUpdateFuel}
                onSyncFuelBudget={(amt) => handleUpdateEnvelope('fuel', amt)}
                onLogFuelExpense={handleAddExpense}
              />
            )}

            {activeTab === 'goals' && (
              <GoalsWealthView
                state={state}
                onContributeGoal={handleContributeGoal}
                onAddGoal={handleAddGoal}
                onDeleteGoal={handleDeleteGoal}
                onContributeSinking={handleContributeSinking}
              />
            )}

            {activeTab === 'shield' && (
              <ShieldView
                state={state}
                activeMonth={activeMonth}
                onAddCoolDown={handleAddCoolDown}
                onResolveCoolDown={handleResolveCoolDown}
                onDeleteCoolDown={handleDeleteCoolDown}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                state={state}
                onUpdateProfile={(patch) => setState((prev) => ({ ...prev, ...patch }))}
                onOpenInstall={() => setInstallOpen(true)}
                onExportJson={handleExportJson}
                onImportJson={handleImportJson}
                onStartClean={handleStartClean}
                onResetAll={handleResetAll}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200 bg-white/95 mt-auto no-print">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <LogoMark className="w-6 h-6" />
            <span className="font-semibold text-ink">{ar ? 'ميزان 777' : 'Meezan 777'}</span>
            <span>—</span>
            <span>
              {ar
                ? 'نظام شخصي خاص على جهازك لإدارة راتب 777 ريال عماني'
                : 'Private local-first personal finance guard in OMR'}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="https://ziivy12.github.io/itqan-edu/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-brand-700 hover:underline"
            >
              {ar ? 'منصة إتقان للدخل الإضافي' : 'Itqan Side-Income Store'}
            </a>
            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="text-slate-600 hover:text-ink cursor-pointer"
            >
              {ar ? 'تثبيت على الآيفون' : 'Install on iPhone'}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Action Button (Safe-Area Aware) */}
      <button
        type="button"
        onClick={() => openQuickAdd()}
        style={{ bottom: 'calc(4.75rem + env(safe-area-inset-bottom, 0px))' }}
        className="md:hidden fixed end-4 z-30 w-14 h-14 rounded-full bg-accent-500 hover:bg-accent-600 active:scale-95 text-white shadow-float flex items-center justify-center transition-transform cursor-pointer no-print"
        aria-label={ar ? 'تسجيل مصروف' : 'Log Expense'}
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Native iOS-Style Bottom Navigation Bar on Mobile */}
      <nav
        aria-label={ar ? 'شريط التطبيق السفلي' : 'Mobile App Navigation'}
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe no-print"
      >
        <div className="grid grid-cols-5 h-16">
          {mobileTabs.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-brand-700' : 'text-slate-500'
                }`}
              >
                <span
                  className={`px-3 py-1 rounded-full transition-colors ${
                    active ? 'bg-brand-50 text-brand-700' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="truncate max-w-full px-1">
                  {ar ? item.labelAr : item.labelEn}
                </span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Modals */}
      <QuickExpenseModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onAdd={handleAddExpense}
        lang={state.lang}
        defaultMonthKey={activeMonth}
        prefill={quickAddPrefill}
      />

      <PwaInstallModal
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        lang={state.lang}
        isStandalone={isStandalone}
        deferredPrompt={deferredPrompt}
        onInstallNative={handleNativeInstall}
      />

      {/* Centered RTL-Safe Toast Notification with 1-Tap Undo */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-20 inset-x-4 z-50 flex justify-center pointer-events-none"
          >
            <div className="pointer-events-auto inline-flex items-center gap-3 rounded-xl bg-ink text-white px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-float max-w-md">
              <span>{toast.message}</span>
              {toast.undoExpenseId && (
                <button
                  type="button"
                  onClick={() => {
                    handleDeleteExpense(toast.undoExpenseId!)
                    setToast(null)
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{ar ? 'تراجع' : 'Undo'}</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
