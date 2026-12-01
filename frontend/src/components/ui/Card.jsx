export default function Card({ children, hover = false, className = '', ...props }) {
  return (
    <div
      className={`bg-nx-card border border-nx-border rounded-2xl backdrop-blur-sm ${
        hover ? 'hover:border-nx-cyan/40 transition-colors duration-200' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
