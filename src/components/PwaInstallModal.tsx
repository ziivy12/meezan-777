import { CheckCircle2, Download, PlusSquare, Share, Smartphone, X } from 'lucide-react'
import type { Lang } from '../types.ts'

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface PwaInstallModalProps {
  open: boolean
  onClose: () => void
  lang: Lang
  isStandalone: boolean
  deferredPrompt: BeforeInstallPromptEvent | null
  onInstallNative: () => void
}

export function PwaInstallModal({
  open,
  onClose,
  lang,
  isStandalone,
  deferredPrompt,
  onInstallNative,
}: PwaInstallModalProps) {
  if (!open) return null
  const ar = lang === 'ar'

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={ar ? 'إضافة التطبيق للشاشة الرئيسية' : 'Install as App'}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-float p-6 pb-8 sm:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-ink truncate">
                {ar ? 'أضف ميزان 777 لشاشة الآيفون' : 'Add Meezan 777 to Home Screen'}
              </h2>
              <p className="text-xs text-slate-500">
                {ar ? 'يعمل كتطبيق مستقل بملء الشاشة وبدون إنترنت' : 'Runs fullscreen like a native app, even offline'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-slate-200 text-slate-500 hover:text-ink hover:bg-slate-50 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label={ar ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isStandalone ? (
          <div className="rounded-xl bg-brand-50 border border-brand-200 p-4 flex items-center gap-3 text-brand-800">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-brand-600" />
            <p className="text-sm font-medium">
              {ar
                ? 'التطبيق مثبت بالفعل ويعمل الآن من الشاشة الرئيسية بنجاح.'
                : 'Already installed and running in standalone app mode.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {deferredPrompt && (
              <button
                type="button"
                onClick={onInstallNative}
                className="btn-primary w-full py-3 px-4 text-sm"
              >
                <Download className="w-4 h-4" />
                <span>{ar ? 'تثبيت التطبيق مباشرة الآن' : 'Install App Directly Now'}</span>
              </button>
            )}

            <div className="rounded-xl bg-canvas border border-slate-200 p-4 space-y-3.5">
              <p className="text-xs font-semibold text-brand-700">
                {ar ? 'خطوات التثبيت على الآيفون (Safari):' : 'iPhone Setup Steps (Safari):'}
              </p>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-700 text-white text-xs font-bold font-latin flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <p className="text-sm text-ink-soft leading-relaxed">
                  {ar
                    ? 'افتح الرابط في متصفح Safari على جهاز الآيفون.'
                    : 'Open this page in Safari on your iPhone.'}
                </p>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-700 text-white text-xs font-bold font-latin flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <p className="text-sm text-ink-soft leading-relaxed flex items-center flex-wrap gap-1">
                  <span>{ar ? 'اضغط على زر المشاركة' : 'Tap the Share button'}</span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-slate-200 text-brand-700">
                    <Share className="w-3.5 h-3.5" />
                  </span>
                  <span>{ar ? 'في أسفل الشاشة.' : 'at the bottom bar.'}</span>
                </p>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-700 text-white text-xs font-bold font-latin flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <p className="text-sm text-ink-soft leading-relaxed flex items-center flex-wrap gap-1">
                  <span>{ar ? 'اختر «إضافة إلى الشاشة الرئيسية»' : 'Choose "Add to Home Screen"'}</span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-slate-200 text-brand-700">
                    <PlusSquare className="w-3.5 h-3.5" />
                  </span>
                  <span>{ar ? 'ثم اضغط «إضافة».' : 'then tap "Add".'}</span>
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              {ar
                ? 'جميع بياناتك ومصاريفك تُحفظ محلياً على جهازك بخصوصية تامة، ويمكنك أخذ نسخة احتياطية في أي وقت من الإعدادات.'
                : 'All expenses and budgets stay private on your device with instant JSON/CSV backup in Settings.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
