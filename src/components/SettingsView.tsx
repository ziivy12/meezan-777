import { useRef, useState } from 'react'
import {
  Download,
  ExternalLink,
  RotateCcw,
  Smartphone,
  Sparkles,
  Upload,
} from 'lucide-react'
import type { MeezanState } from '../types.ts'

interface SettingsViewProps {
  state: MeezanState
  onUpdateProfile: (patch: Partial<Pick<MeezanState, 'salary' | 'paydayDay' | 'monthlyWorkHours' | 'livesWithFamily'>>) => void
  onOpenInstall: () => void
  onExportJson: () => void
  onImportJson: (raw: string) => boolean
  onStartClean: () => void
  onResetAll: () => void
}

export function SettingsView({
  state,
  onUpdateProfile,
  onOpenInstall,
  onExportJson,
  onImportJson,
  onStartClean,
  onResetAll,
}: SettingsViewProps) {
  const ar = state.lang === 'ar'
  const fileRef = useRef<HTMLInputElement>(null)
  const [importFeedback, setImportFeedback] = useState<'ok' | 'err' | null>(null)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const ok = onImportJson(String(reader.result ?? ''))
      setImportFeedback(ok ? 'ok' : 'err')
      setTimeout(() => setImportFeedback(null), 3500)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="space-y-6">
      {/* Salary & Personal Profile */}
      <section className="surface p-5 sm:p-6 space-y-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-ink">
            {ar ? 'إعدادات الراتب والبيانات' : 'Salary Profile & Data Controls'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {ar
              ? 'مضبوط افتراضياً لراتب المعلم 777.000 ريال عماني مع إمكانية التعديل في أي وقت'
              : 'Pre-configured for a 777.000 OMR teacher salary — customize anytime'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1.5">
              {ar ? 'الراتب الشهري (ر.ع)' : 'Monthly Salary (OMR)'}
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              min="50"
              value={state.salary}
              onChange={(e) =>
                onUpdateProfile({ salary: Math.max(50, Number.parseFloat(e.target.value) || 777) })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold font-latin text-ink"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1.5">
              {ar ? 'يوم نزول الراتب في الشهر' : 'Monthly Payday (Day)'}
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max="28"
              value={state.paydayDay}
              onChange={(e) =>
                onUpdateProfile({
                  paydayDay: Math.min(28, Math.max(1, Number.parseInt(e.target.value, 10) || 24)),
                })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold font-latin text-ink"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1.5">
              {ar ? 'ساعات العمل الشهرية' : 'Monthly Work Hours'}
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="40"
              max="260"
              value={state.monthlyWorkHours}
              onChange={(e) =>
                onUpdateProfile({
                  monthlyWorkHours: Math.max(40, Number.parseInt(e.target.value, 10) || 132),
                })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold font-latin text-ink"
            />
          </div>
        </div>

        <label className="flex items-center gap-3 pt-1 cursor-pointer">
          <input
            type="checkbox"
            checked={state.livesWithFamily}
            onChange={(e) => onUpdateProfile({ livesWithFamily: e.target.checked })}
            className="w-4 h-4 accent-brand-700 rounded"
          />
          <span className="text-sm text-ink">
            {ar
              ? 'ساكن مع الأهل (بدون التزام إيجار شهري — أولوية قصوى للتوفير)'
              : 'Living with family (zero monthly rent — maximize savings)'}
          </span>
        </label>
      </section>

      {/* iPhone Home Screen + Sister Income Project */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="surface p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-ink">
              {ar ? 'تثبيت على شاشة الآيفون الرئيسية' : 'Add to iPhone Home Screen'}
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              {ar
                ? 'أضف ميزان 777 لشاشة الآيفون ليعمل كتطبيق كامل بملء الشاشة ويدعم الاستخدام السريع اليومي حتى بدون إنترنت.'
                : 'Install Meezan 777 to your iPhone Home Screen for fullscreen standalone app access and offline support.'}
            </p>
          </div>
          <button type="button" onClick={onOpenInstall} className="btn-brand py-2.5 px-4 text-sm self-start">
            <Smartphone className="w-4 h-4" />
            <span>{ar ? 'طريقة التثبيت على الآيفون' : 'Show iPhone Install Guide'}</span>
          </button>
        </div>

        <div className="surface p-5 flex flex-col justify-between gap-4 border-brand-200 bg-brand-50/40">
          <div className="space-y-1.5">
            <div className="w-9 h-9 rounded-xl bg-white border border-brand-200 text-brand-700 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-ink">
              {ar ? 'مشروعك الربحي المساند: منصة إتقان' : 'Your Companion Income Project: Itqan'}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {ar
                ? 'ضاعف ادخارك عبر بيع مذكرات المناهج العمانية وحصص المراجعة في منصة إتقان، ثم سجّل أرباحك هنا كدخل جانبي.'
                : 'Accelerate wealth by selling Omani curriculum packs & tutoring on Itqan, then log your profits right here.'}
            </p>
          </div>
          <a
            href="https://ziivy12.github.io/itqan-edu/"
            target="_blank"
            rel="noreferrer"
            className="btn-primary py-2.5 px-4 text-sm self-start"
          >
            <span>{ar ? 'افتح منصة إتقان الربحية' : 'Open Itqan Income Platform'}</span>
            <ExternalLink className="w-4 h-4 rtl:-scale-x-100" />
          </a>
        </div>
      </section>

      {/* Backup & Reset */}
      <section className="surface p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-ink">
            {ar ? 'النسخ الاحتياطي وإدارة البيانات' : 'Backup & Reset'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {ar
              ? 'بياناتك محفوظة محلياً داخل متصفحك. يمكنك تصدير نسخة احتياطية JSON واستعادتها على أي جهاز آخر.'
              : 'All data is stored privately in your browser. Export or restore a JSON backup anytime.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={onExportJson} className="btn-secondary px-4 py-2.5 text-xs sm:text-sm">
            <Download className="w-4 h-4" />
            <span>{ar ? 'تصدير نسخة احتياطية (JSON)' : 'Export JSON Backup'}</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="btn-secondary px-4 py-2.5 text-xs sm:text-sm"
          >
            <Upload className="w-4 h-4" />
            <span>{ar ? 'استعادة نسخة احتياطية' : 'Restore Backup'}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button type="button" onClick={onStartClean} className="btn-secondary px-4 py-2.5 text-xs sm:text-sm">
            <span>{ar ? 'بدء شهر نظيف (تصفير المصاريف فقط)' : 'Clear Expenses Only'}</span>
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-2 rounded-[10px] border border-accent-200 bg-accent-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-accent-700 hover:bg-accent-100 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{ar ? 'إعادة الضبط الافتراضي' : 'Reset Everything'}</span>
          </button>
        </div>

        {importFeedback && (
          <p
            className={`text-xs font-semibold ${
              importFeedback === 'ok' ? 'text-brand-700' : 'text-accent-600'
            }`}
          >
            {importFeedback === 'ok'
              ? ar
                ? 'تم استعادة النسخة الاحتياطية بنجاح.'
                : 'Backup restored successfully.'
              : ar
                ? 'ملف النسخة الاحتياطية غير صالح.'
                : 'Invalid backup file.'}
          </p>
        )}
      </section>
    </div>
  )
}
