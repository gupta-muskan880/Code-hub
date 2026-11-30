/**
 * NexQode Brand Logo Component
 * Icon badge (SVG) + "NexQode" wordmark (CSS gradient text).
 * Transparent background — works on any surface, no clipping.
 */
export default function NexQodeLogo({ size = 'md', className = '' }) {
  const sizes = {
    sm: { icon: 26, text: '14px', gap: '6px' },
    md: { icon: 34, text: '18px', gap: '8px' },
    lg: { icon: 46, text: '24px', gap: '10px' },
  }
  const s = sizes[size] || sizes.md

  return (
    <span
      className={`inline-flex items-center select-none ${className}`}
      style={{ gap: s.gap }}
      aria-label="NexQode"
    >
      {/* </> icon badge — fixed 36×36 viewBox, scaled via width/height */}
      <svg
        width={s.icon}
        height={s.icon}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <defs>
          <linearGradient id="nq-grad-a" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00D9FF" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        {/* Navy rounded square */}
        <rect width="36" height="36" rx="9" fill="#090E19" />
        {/* Orbital ring */}
        <ellipse
          cx="18" cy="18" rx="13" ry="6"
          stroke="url(#nq-grad-a)" strokeWidth="1.6"
          fill="none"
          transform="rotate(-20 18 18)"
        />
        {/* Sparkle dot */}
        <circle cx="27" cy="9" r="1.4" fill="#00D9FF" opacity="0.9" />
        {/* </> symbol */}
        <text
          x="18" y="23"
          textAnchor="middle"
          fontFamily="'Courier New', Courier, monospace"
          fontWeight="900"
          fontSize="13"
          fill="url(#nq-grad-a)"
        >
          &lt;/&gt;
        </text>
      </svg>

      {/* Wordmark: CSS gradient text — no SVG clipping risk */}
      <span
        style={{
          fontSize: s.text,
          fontWeight: 900,
          letterSpacing: '-0.4px',
          fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
          lineHeight: 1,
          whiteSpace: 'nowrap',
          background: 'linear-gradient(90deg, #FFFFFF 0%, #FFFFFF 40%, #8B5CF6 42%, #00D9FF 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        NexQode
      </span>
    </span>
  )
}
