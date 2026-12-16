import { useId } from 'react'

/**
 * NexQode Brand Logo Component
 * Geometric node-bracket emblem + crisp theme-aware wordmark.
 */
export default function NexQodeLogo({ size = 'md', className = '' }) {
  const gradId = useId()
  const sizes = {
    sm: { icon: 28, text: 'text-[15px]', gap: 'gap-2' },
    md: { icon: 34, text: 'text-[18px]', gap: 'gap-2.5' },
    lg: { icon: 42, text: 'text-[22px]', gap: 'gap-3' },
  }
  const s = sizes[size] || sizes.md

  return (
    <span className={`inline-flex items-center select-none ${s.gap} ${className}`}>
      <svg
        width={s.icon}
        height={s.icon}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradId} x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="9"
          fill="#0B1017"
          stroke="#263342"
          strokeWidth="1.5"
        />
        {/* Subtle bracket-node geometry */}
        <path
          d="M13.5 12.5L8.5 18L13.5 23.5"
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22.5 12.5L27.5 18L22.5 23.5"
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19.8 11L16.2 25"
          stroke="#F8FAFC"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.9"
        />
        <circle cx="28" cy="8" r="2" fill="#22D3EE" />
      </svg>

      <span
        className={`font-display font-extrabold tracking-tight leading-none whitespace-nowrap text-nq-text ${s.text}`}
      >
        Nex<span className="text-nq-accent-text">Qode</span>
      </span>
    </span>
  )
}
