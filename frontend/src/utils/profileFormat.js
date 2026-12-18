/**
 * Pure formatting helpers for the Universal Coding Profile UI.
 * Unit-tested with Vitest (see src/utils/profileFormat.test.js).
 */

export function provenanceLabel(source) {
  if (source === 'api') return 'Live API'
  if (source === 'manual') return 'Manual entry'
  return null
}

export function provenanceBadgeClass(source) {
  if (source === 'api') return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
  if (source === 'manual') return 'bg-amber-500/10 border-amber-500/30 text-amber-400'
  return 'bg-slate-500/10 border-slate-500/30 text-slate-400'
}

export function formatStat(value) {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

export function hasStat(stats, key) {
  return typeof stats?.[key] === 'number' || typeof stats?.[key] === 'string'
}

/**
 * Aggregated cross-platform solved total label. Cross-platform problem identity
 * cannot be reliably deduplicated, so the UI must never present the sum as a
 * unique count.
 */
export function aggregateSolvedLabel(aggregates) {
  if (!aggregates || !aggregates.solvedReported) return null
  return {
    value: aggregates.solvedSum,
    reportedPlatforms: aggregates.solvedReported,
    isUniqueTotal: aggregates.solvedSumIsUniqueTotal === true,
    note: aggregates.solvedSumIsUniqueTotal === true
      ? 'Unique problems across platforms'
      : 'Sum of per-platform totals — cross-platform duplicates are not deduplicated',
  }
}

export function syncStatusLabel(status) {
  switch (status) {
    case 'ok': return { label: 'Synced', cls: 'text-emerald-400' }
    case 'failed': return { label: 'Sync failed', cls: 'text-rose-400' }
    case 'unsupported': return { label: 'Manual platform', cls: 'text-amber-400' }
    default: return { label: 'Never synced', cls: 'text-slate-400' }
  }
}

export function formatSyncTime(iso) {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return '—'
    return d.toLocaleString()
  } catch {
    return '—'
  }
}

/** Split heatmap days into week columns (7 rows each) for SVG rendering. */
export function chunkHeatmapWeeks(days) {
  const weeks = []
  let current = []
  for (const day of days || []) {
    current.push(day)
    if (current.length === 7) {
      weeks.push(current)
      current = []
    }
  }
  if (current.length) weeks.push(current)
  return weeks
}
