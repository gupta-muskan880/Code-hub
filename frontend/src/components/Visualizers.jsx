/* Shared frame-rendering components for the algorithm visualizer. */

const CELL_STATES = {
  default:   { border: '#263342',  bg: '#111923',   text: '#F8FAFC' },
  comparing: { border: '#F59E0B',  bg: '#3a2a10',   text: '#FCD34D' },
  pivot:     { border: '#8B5CF6',  bg: '#2a1f3d',   text: '#C4B5FD' },
  sorted:    { border: '#10B981',  bg: '#0f2e24',   text: '#6EE7B7' },
  found:     { border: '#22D3EE',  bg: '#0e2a31',   text: '#67E8F9' },
  swapped:   { border: '#F43F5E',  bg: '#331420',   text: '#FDA4AF' },
  min:       { border: '#22D3EE',  bg: '#0e2a31',   text: '#67E8F9' },
  window:    { border: '#3B82F6',  bg: '#12233a',   text: '#93C5FD' },
}

export function ArrayVisualizer({ frame }) {
  if (!frame?.array) return null
  const cells = frame.array
  const pointers = frame.pointers || {}
  const pointerEntries = Object.entries(pointers)

  return (
    <div className="w-full overflow-x-auto pb-2">
      {/* Pointer arrows row */}
      <div className="flex items-end gap-2 min-w-max px-0.5 mb-1 h-6">
        {cells.map((_, idx) => {
          const active = pointerEntries.filter(([, p]) => p === idx)
          return (
            <div key={idx} className="w-14 shrink-0 flex flex-col items-center justify-end gap-0.5">
              {active.map(([name]) => (
                <span key={name} className="text-[10px] font-mono font-bold text-cyan-700 dark:text-[#22D3EE] leading-none">
                  {name} ↓
                </span>
              ))}
            </div>
          )
        })}
      </div>

      {/* Cells */}
      <div className="flex items-end gap-2 min-w-max">
        {cells.map((cell, idx) => {
          const style = CELL_STATES[cell.state] || CELL_STATES.default
          return (
            <div
              key={idx}
              className="w-14 h-14 rounded-xl border-2 flex flex-col items-center justify-center shrink-0 transition-all duration-300"
              style={{ borderColor: style.border, backgroundColor: style.bg, color: style.text }}
              aria-label={`index ${idx} value ${cell.value}${cell.state !== 'default' ? `, ${cell.state}` : ''}`}
            >
              <span className="font-mono font-extrabold text-lg leading-none">{cell.value}</span>
              <span className="text-[9px] opacity-60 mt-1 font-mono">{idx}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const NODE_STATES = {
  default:   { border: '#263342', fill: '#111923', text: '#94A3B8' },
  comparing: { border: '#F59E0B', fill: '#3a2a10',  text: '#FCD34D' },
  sorted:    { border: '#10B981', fill: '#0f2e24', text: '#6EE7B7' },
  found:     { border: '#22D3EE', fill: '#0e2a31', text: '#67E8F9' },
}

export function GraphVisualizer({ frame }) {
  if (!frame?.graph) return null
  const { nodes, edges } = frame.graph

  // Circular layout — robust for any small graph
  const R = 130
  const CX = 180
  const CY = 170
  const pos = new Map(
    nodes.map((n, i) => {
      const angle = (2 * Math.PI * i) / nodes.length - Math.PI / 2
      return [n.id ?? n, { x: CX + R * Math.cos(angle), y: CY + R * Math.sin(angle) }]
    })
  )

  return (
    <svg
      viewBox="0 0 360 340"
      className="w-full max-w-md mx-auto"
      role="img"
      aria-label="Graph traversal visualization"
    >
      {/* Edges */}
      {edges.map((e, i) => {
        const a = pos.get(e.from)
        const b = pos.get(e.to)
        if (!a || !b) return null
        return (
          <line
            key={i}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke="#263342"
            strokeWidth={2}
          />
        )
      })}
      {/* Nodes */}
      {nodes.map((n) => {
        const id = n.id ?? n
        const p = pos.get(id)
        const style = NODE_STATES[n.state] || NODE_STATES.default
        return (
          <g key={id}>
            <circle cx={p.x} cy={p.y} r={24} fill={style.fill} stroke={style.border} strokeWidth={2.5} />
            <text x={p.x} y={p.y + 5} textAnchor="middle" fill={style.text} fontSize="14" fontFamily="JetBrains Mono, monospace" fontWeight="700">
              {id}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
