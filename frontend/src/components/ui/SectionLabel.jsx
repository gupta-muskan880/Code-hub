export default function SectionLabel({ children, className = '' }) {
  return (
    <div className={`inline-flex items-center gap-2 mb-4 ${className}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-nx-cyan" />
      <span className="text-xs font-semibold tracking-widest uppercase text-nx-cyan">
        {children}
      </span>
    </div>
  )
}
