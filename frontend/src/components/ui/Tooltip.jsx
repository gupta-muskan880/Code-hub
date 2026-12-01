import { useState } from 'react'

export default function Tooltip({ text, children }) {
  const [show, setShow] = useState(false)
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 whitespace-nowrap bg-nx-card border border-nx-border text-nx-text text-xs px-2.5 py-1 rounded-lg pointer-events-none shadow-lg">
          {text}
        </span>
      )}
    </span>
  )
}
