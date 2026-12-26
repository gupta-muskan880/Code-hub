import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Gauge,
  Network,
  Search,
  ArrowUpDown,
  Shapes,
  ArrowRight,
  BrainCircuit,
} from 'lucide-react'
import {
  ALGORITHM_CATALOG,
  VISUALIZER_CATEGORIES,
  useVisualizer,
} from '../hooks/useVisualizer'
import { ArrayVisualizer, GraphVisualizer } from '../components/Visualizers'

const CATEGORY_ICONS = {
  Searching: Search,
  Sorting:   ArrowUpDown,
  Patterns:  Shapes,
  Graphs:    Network,
}

export default function AlgorithmVisualizer() {
  const [algoId, setAlgoId] = useState('binarySearch')
  const algorithm = useMemo(
    () => ALGORITHM_CATALOG.find((a) => a.id === algoId) || ALGORITHM_CATALOG[0],
    [algoId]
  )

  // Raw text inputs bound to the current algorithm's defaults
  const [arrayText, setArrayText] = useState('1, 3, 5, 7, 9, 11, 13')
  const [targetText, setTargetText] = useState('7')
  const [windowText, setWindowText] = useState('3')
  const [inputError, setInputError] = useState(null)

  const parsedInput = useMemo(() => {
    const raw = arrayText
      .split(/[,\s]+/)
      .filter(Boolean)
      .map(Number)
    if (raw.length < 2 || raw.some((n) => Number.isNaN(n))) return null
    const input = { array: raw }
    if (algorithm.inputKind === 'array+target') {
      const target = Number(targetText)
      if (Number.isNaN(target)) return null
      input.target = target
    }
    if (algorithm.inputKind === 'array+window') {
      const w = Number(windowText)
      if (Number.isNaN(w) || w < 1) return null
      input.window = w
    }
    return input
  }, [arrayText, targetText, windowText, algorithm])

  // When switching algorithms, reset inputs to that algorithm's defaults
  const handleAlgoChange = (id) => {
    const next = ALGORITHM_CATALOG.find((a) => a.id === id)
    setAlgoId(id)
    setInputError(null)
    if (next) {
      setArrayText((next.defaults.array || []).join(', '))
      if (next.defaults.target !== undefined) setTargetText(String(next.defaults.target))
      if (next.defaults.window !== undefined) setWindowText(String(next.defaults.window))
    }
  }

  const { frames, index, current, playing, speed, controls } = useVisualizer(algorithm, parsedInput)

  const isGraph = current?.graph != null

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">

        {/* ── Page header ────────────────────────────────────────────────── */}
        <div className="mb-8">
          <span className="nq-section-eyebrow inline-flex items-center gap-1.5">
            <BrainCircuit className="w-3.5 h-3.5" aria-hidden="true" />
            Interactive Learning Tool
          </span>
          <h1 className="nq-section-title mb-2">Algorithm Visualizer</h1>
          <p className="text-sm text-nq-muted max-w-2xl leading-relaxed">
            Step through searching, sorting, two-pointer, sliding-window and graph traversal algorithms
            frame by frame. Watch pointers move, elements swap, and visit order unfold — every animation
            is computed live from your own input, not a canned recording.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* ── Left: algorithm picker + inputs ──────────────────────────── */}
          <aside className="lg:col-span-4 space-y-5" aria-label="Algorithm selection and input">

            {/* Category-grouped picker */}
            <div className="p-5 rounded-2xl border border-nq-border bg-nq-card space-y-4">
              <h2 className="text-sm font-bold">Choose an algorithm</h2>
              {VISUALIZER_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category]
                const items = ALGORITHM_CATALOG.filter((a) => a.category === category)
                return (
                  <div key={category}>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-nq-muted mb-2 flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-nq-accent-text" aria-hidden="true" />
                      {category}
                    </p>
                    <div className="grid grid-cols-1 gap-1.5">
                      {items.map((a) => {
                        const active = a.id === algoId
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => handleAlgoChange(a.id)}
                            aria-pressed={active}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-colors ${
                              active
                                ? 'bg-nq-accent-soft border-nq-accent-text/40 text-nq-text font-semibold'
                                : 'border-nq-border bg-nq-surface text-nq-muted hover:text-nq-text hover:border-nq-border-strong'
                            }`}
                          >
                            <span className="text-xs">{a.label}</span>
                            <span className="text-[10px] font-mono text-nq-subtle">{a.complexity}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Input panel */}
            <div className="p-5 rounded-2xl border border-nq-border bg-nq-card space-y-4">
              <h2 className="text-sm font-bold">Input</h2>

              {algorithm.inputKind === 'graph' ? (
                <p className="text-xs text-nq-muted leading-relaxed">
                  Graph traversals run on a fixed sample graph (6 nodes, 7 edges) so the layout stays
                  readable. Custom graph input arrives with the roadmap tooling.
                </p>
              ) : (
                <>
                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-semibold text-nq-muted">Array (comma-separated numbers)</span>
                    <input
                      type="text"
                      value={arrayText}
                      onChange={(e) => { setArrayText(e.target.value); setInputError(null) }}
                      className="w-full px-3 py-2 rounded-lg bg-nq-input border border-nq-border text-xs font-mono focus:outline-none focus:border-nq-accent"
                      placeholder="5, 2, 8, 1, 9"
                    />
                  </label>

                  {(algorithm.inputKind === 'array+target') && (
                    <label className="block space-y-1.5">
                      <span className="text-[11px] font-semibold text-nq-muted">Target value</span>
                      <input
                        type="number"
                        value={targetText}
                        onChange={(e) => { setTargetText(e.target.value); setInputError(null) }}
                        className="w-full px-3 py-2 rounded-lg bg-nq-input border border-nq-border text-xs font-mono focus:outline-none focus:border-nq-accent"
                      />
                    </label>
                  )}

                  {(algorithm.inputKind === 'array+window') && (
                    <label className="block space-y-1.5">
                      <span className="text-[11px] font-semibold text-nq-muted">Window size (k)</span>
                      <input
                        type="number"
                        min={1}
                        value={windowText}
                        onChange={(e) => { setWindowText(e.target.value); setInputError(null) }}
                        className="w-full px-3 py-2 rounded-lg bg-nq-input border border-nq-border text-xs font-mono focus:outline-none focus:border-nq-accent"
                      />
                    </label>
                  )}

                  <p className="text-[11px] text-nq-subtle">
                    Keep arrays under ~12 elements so each step stays readable.
                  </p>
                </>
              )}

              {inputError && (
                <p className="text-[11px] text-rose-700 dark:text-rose-400">{inputError}</p>
              )}
            </div>

            {/* Link to practice */}
            <Link
              to="/problems"
              className="flex items-center justify-between gap-2 p-4 rounded-2xl border border-nq-border bg-nq-card hover:border-nq-accent-text/40 transition-colors group"
            >
              <span className="text-xs font-semibold">Practice these patterns on real problems</span>
              <ArrowRight className="w-4 h-4 text-nq-accent-text group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            </Link>
          </aside>

          {/* ── Right: visualization canvas ──────────────────────────────── */}
          <section className="lg:col-span-8 rounded-2xl border border-nq-border bg-nq-card p-6 flex flex-col" aria-label="Visualization">

            {/* Canvas */}
            <div className="flex-1 min-h-[300px] flex items-center justify-center py-6">
              {parsedInput === null && algorithm.inputKind !== 'graph' ? (
                <p className="text-xs text-rose-700 dark:text-rose-400 text-center">
                  Invalid input — enter at least two comma-separated numbers.
                </p>
              ) : frames.length === 0 ? (
                <p className="text-xs text-nq-muted text-center">
                  No frames generated — check the input values.
                </p>
              ) : isGraph ? (
                <GraphVisualizer frame={current} />
              ) : (
                <ArrayVisualizer frame={current} />
              )}
            </div>

            {/* Step description */}
            <div className="min-h-[3.5rem] flex items-start gap-2 rounded-xl border border-nq-border bg-nq-surface px-4 py-3 mb-4">
              <span className="text-[10px] font-bold text-nq-accent-text font-mono pt-0.5 shrink-0">
                {frames.length > 0 ? `${index + 1}/${frames.length}` : '0/0'}
              </span>
              <p className="text-xs text-nq-text leading-relaxed">
                {current?.description || 'Choose an algorithm and press Play.'}
              </p>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={controls.prev}
                disabled={index === 0}
                className="p-2 rounded-lg border border-nq-border bg-nq-surface text-nq-muted hover:text-nq-text disabled:opacity-30"
                aria-label="Previous step"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={playing ? controls.pause : controls.play}
                disabled={frames.length < 2}
                className="px-4 py-2 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] text-xs font-bold dark:hover:bg-[#38BDF8] inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                {playing ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{playing ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={controls.next}
                disabled={index >= frames.length - 1}
                className="p-2 rounded-lg border border-nq-border bg-nq-surface text-nq-muted hover:text-nq-text disabled:opacity-30"
                aria-label="Next step"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={controls.reset}
                className="px-3 py-2 rounded-lg border border-nq-border bg-nq-surface text-nq-muted hover:text-nq-text inline-flex items-center gap-1.5 text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>

              {/* Speed */}
              <label className="ml-auto flex items-center gap-2 text-nq-muted">
                <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
                <input
                  type="range"
                  min={0.5}
                  max={3}
                  step={0.5}
                  value={speed}
                  onChange={(e) => controls.setSpeed(Number(e.target.value))}
                  className="w-24 accent-cyan-700 dark:accent-[#22D3EE]"
                  aria-label="Playback speed"
                />
                <span className="text-[11px] font-mono text-nq-accent-text">{speed}x</span>
              </label>
            </div>

            {/* Progress bar */}
            <div className="w-full h-1.5 rounded-full bg-nq-surface mt-4 overflow-hidden">
              <div
                className="h-full bg-cyan-700 dark:bg-[#22D3EE] rounded-full transition-all duration-300"
                style={{ width: frames.length ? `${((index + 1) / frames.length) * 100}%` : '0%' }}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
