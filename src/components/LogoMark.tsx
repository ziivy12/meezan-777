export function LogoMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#0d6e5d" />
      <path d="M15 44V26L24.5 34.5L32 21L39.5 34.5L49 26V44H15Z" fill="#ffffff" />
      <rect x="15" y="47.5" width="34" height="4.5" rx="2.25" fill="#ee795c" />
      <circle cx="32" cy="14" r="3.5" fill="#ee795c" />
    </svg>
  )
}
