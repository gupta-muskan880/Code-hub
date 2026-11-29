// Simplified monochrome inline SVG logos — no external images, fill="currentColor"

const logos = [
  {
    name: 'Google',
    svg: (
      <svg viewBox="0 0 24 24" className="h-7 w-auto" aria-label="Google" fill="none">
        {/* Stylized G arc */}
        <path
          d="M21.8 12.2c0-.6-.1-1.2-.2-1.8H12v3.4h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.3c1.9-1.8 3-4.4 3-7.3z"
          fill="currentColor" opacity="0.9" />
        <path
          d="M12 22c2.7 0 5-0.9 6.7-2.5l-3.3-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3v2.7A10 10 0 0 0 12 22z"
          fill="currentColor" opacity="0.7" />
        <path
          d="M6.4 13.8A6 6 0 0 1 6 12c0-.6.1-1.3.4-1.8V7.5H3A10 10 0 0 0 2 12c0 1.6.4 3.2 1 4.5l3.4-2.7z"
          fill="currentColor" opacity="0.5" />
        <path
          d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3 7.5l3.4 2.7C7.2 7.6 9.4 5.9 12 5.9z"
          fill="currentColor" opacity="0.8" />
      </svg>
    ),
  },
  {
    name: 'Amazon',
    svg: (
      <svg viewBox="0 0 24 24" className="h-7 w-auto" aria-label="Amazon" fill="currentColor">
        {/* Simplified 'a' letterform as paths */}
        <path d="M12 4.5c-3.6 0-5.5 1.5-5.5 4 0 2.3 1.4 3.4 4.3 3.9l1.2.2c1.7.3 2.5.8 2.5 1.8 0 1.1-1 1.7-3 1.7-1.5 0-2.8-.4-3.8-1l-.7 1.6c1.1.7 2.7 1.1 4.5 1.1 3.8 0 5.8-1.6 5.8-4.1 0-2.2-1.4-3.4-4.4-3.9l-1.2-.2c-1.5-.3-2.3-.7-2.3-1.7 0-1 .9-1.6 2.6-1.6 1.3 0 2.5.3 3.5.9l.7-1.6C15.3 4.9 13.7 4.5 12 4.5z" />
        {/* smile arrow */}
        <path d="M4.5 18.5 Q12 22.5 19.5 18.5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <path d="M18 17.5 L19.5 18.5 L18 20" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: 'Microsoft',
    svg: (
      <svg viewBox="0 0 24 24" className="h-7 w-auto" aria-label="Microsoft" fill="currentColor">
        {/* 2×2 grid of squares */}
        <rect x="2" y="2" width="9" height="9" rx="0.5" />
        <rect x="13" y="2" width="9" height="9" rx="0.5" />
        <rect x="2" y="13" width="9" height="9" rx="0.5" />
        <rect x="13" y="13" width="9" height="9" rx="0.5" />
      </svg>
    ),
  },
  {
    name: 'Meta',
    svg: (
      <svg viewBox="0 0 24 24" className="h-7 w-auto" aria-label="Meta" fill="none">
        {/* Infinity / figure-8 loop */}
        <path
          d="M4.5 12 C4.5 9.5 6 8 8 8 C10 8 11.5 10 12 12 C12.5 14 14 16 16 16 C18 16 19.5 14.5 19.5 12 C19.5 9.5 18 8 16 8 C14 8 12.5 10 12 12 C11.5 14 10 16 8 16 C6 16 4.5 14.5 4.5 12 Z"
          stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Apple',
    svg: (
      <svg viewBox="0 0 24 24" className="h-7 w-auto" aria-label="Apple" fill="currentColor">
        {/* Simplified apple silhouette */}
        <path d="M17.05 11.5c-.03-2.6 2.1-3.85 2.2-3.92-1.2-1.75-3.07-1.99-3.73-2.02-1.6-.16-3.12.94-3.93.94-.8 0-2.04-.92-3.36-.9C6.6 5.64 5 6.68 4.1 8.28 2.25 11.5 3.6 16.3 5.4 18.9c.9 1.3 1.98 2.76 3.4 2.71 1.37-.06 1.88-.88 3.53-.88 1.65 0 2.12.88 3.57.85 1.47-.03 2.4-1.33 3.3-2.63.3-.44.57-.9.78-1.37-2.05-.8-2.95-3.08-2.93-6.08z" />
        <path d="M14.26 3.5c.74-.9 1.24-2.14 1.1-3.5-1.07.05-2.37.72-3.13 1.6-.68.78-1.28 2.04-1.12 3.24 1.2.09 2.41-.6 3.15-1.34z" />
      </svg>
    ),
  },
  {
    name: 'Netflix',
    svg: (
      <svg viewBox="0 0 24 24" className="h-7 w-auto" aria-label="Netflix" fill="currentColor">
        {/* Ribbon-N glyph: left bar, diagonal, right bar */}
        <rect x="4" y="3" width="3.5" height="18" rx="0.5" />
        <rect x="16.5" y="3" width="3.5" height="18" rx="0.5" />
        <path d="M7.5 3 L16.5 21" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      </svg>
    ),
  },
]

export default function CompanyLogos() {
  return (
    <div className="flex flex-wrap justify-center gap-8 items-center">
      {logos.map(({ name, svg }) => (
        <span
          key={name}
          title={name}
          className="text-gray-400 dark:text-gray-500 opacity-60 hover:opacity-100 hover:text-cyan-500 transition-all h-8 flex items-center">
          {svg}
        </span>
      ))}
    </div>
  )
}
