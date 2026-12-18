import type { Lang } from '../types.ts'

export function roundOMR(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000
}

export function formatOMR(value: number, lang: Lang, decimals: 0 | 2 | 3 = 3): string {
  const safe = Number.isFinite(value) ? value : 0
  const formatted = safe.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return lang === 'ar' ? `${formatted} ر.ع` : `OMR ${formatted}`
}

export function formatPct(value: number): string {
  const safe = Number.isFinite(value) ? value : 0
  return `${Math.round(safe)}%`
}

export function getMonthKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

export function getTodayISO(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

export function getDaysUntilPayday(paydayDay: number, now = new Date()): number {
  const clampedPayday = Math.min(28, Math.max(1, Math.round(paydayDay)))
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let target = new Date(now.getFullYear(), now.getMonth(), clampedPayday)
  if (today.getDate() >= clampedPayday) {
    target = new Date(now.getFullYear(), now.getMonth() + 1, clampedPayday)
  }
  const diffMs = target.getTime() - today.getTime()
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)))
}

export function formatMonthLabel(monthKey: string, lang: Lang): string {
  const [y, m] = monthKey.split('-').map(Number)
  const d = new Date(y, m - 1, 1)
  return d.toLocaleDateString(lang === 'ar' ? 'ar-OM' : 'en-US', {
    month: 'long',
    year: 'numeric',
  })
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return getMonthKey(d)
}

export function formatShortDate(isoDate: string, lang: Lang): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return isoDate
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString(lang === 'ar' ? 'ar-OM' : 'en-US', {
    day: 'numeric',
    month: 'short',
  })
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
