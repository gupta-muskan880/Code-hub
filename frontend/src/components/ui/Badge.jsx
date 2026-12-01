const variants = {
  default: 'bg-nx-border/50 text-nx-muted border-nx-border',
  success: 'bg-green-500/10 text-green-400 border-green-500/20',
  warning: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  error: 'bg-red-500/10 text-red-400 border-red-500/20',
  info: 'bg-nx-cyan/10 text-nx-cyan border-nx-cyan/20',
}

export default function Badge({ variant = 'default', icon, children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${
        variants[variant]
      } ${className}`}
    >
      {icon && <span className="w-3 h-3">{icon}</span>}
      {children}
    </span>
  )
}
