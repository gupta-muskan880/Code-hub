import { describe, it, expect } from 'vitest'
import {
  provenanceLabel,
  provenanceBadgeClass,
  formatStat,
  aggregateSolvedLabel,
  syncStatusLabel,
  formatSyncTime,
  chunkHeatmapWeeks,
} from './profileFormat'

describe('provenance labelling', () => {
  it('distinguishes api, manual and unknown sources', () => {
    expect(provenanceLabel('api')).toBe('Live API')
    expect(provenanceLabel('manual')).toBe('Manual entry')
    expect(provenanceLabel(null)).toBe(null)
    expect(provenanceLabel(undefined)).toBe(null)
  })

  it('maps sources to distinct badge classes', () => {
    expect(provenanceBadgeClass('api')).toContain('emerald')
    expect(provenanceBadgeClass('manual')).toContain('amber')
    expect(provenanceBadgeClass(null)).toContain('slate')
  })
})

describe('stat formatting', () => {
  it('renders unavailable metrics as an em dash without inventing zeros', () => {
    expect(formatStat(null)).toBe('—')
    expect(formatStat(undefined)).toBe('—')
    expect(formatStat('')).toBe('—')
    expect(formatStat(0)).toBe('0')
    expect(formatStat(3408)).toBe('3408')
    expect(formatStat('legendary grandmaster')).toBe('legendary grandmaster')
  })
})

describe('aggregate solved labelling', () => {
  it('flags cross-platform sums as non-unique when dedupe is unavailable', () => {
    const agg = aggregateSolvedLabel({ solvedSum: 500, solvedReported: 4, solvedSumIsUniqueTotal: false })
    expect(agg.value).toBe(500)
    expect(agg.isUniqueTotal).toBe(false)
    expect(agg.note).toMatch(/not deduplicated/i)
  })

  it('returns null when no platform reports solved totals', () => {
    expect(aggregateSolvedLabel({ solvedSum: 0, solvedReported: 0, solvedSumIsUniqueTotal: false })).toBe(null)
  })
})

describe('sync status presentation', () => {
  it('classifies sync states deterministically', () => {
    expect(syncStatusLabel('ok').label).toBe('Synced')
    expect(syncStatusLabel('failed').label).toBe('Sync failed')
    expect(syncStatusLabel('unsupported').label).toBe('Manual platform')
    expect(syncStatusLabel(null).label).toBe('Never synced')
  })

  it('formats sync timestamps defensively', () => {
    expect(formatSyncTime(null)).toBe('—')
    expect(formatSyncTime('not-a-date')).toBe('—')
    expect(formatSyncTime('2026-12-18T16:46:05.648Z')).toMatch(/2026/)
  })
})

describe('heatmap week chunking', () => {
  it('groups days into 7-row columns', () => {
    const days = Array.from({ length: 14 }, (_, i) => ({ date: `d${i}`, count: i % 3 }))
    const weeks = chunkHeatmapWeeks(days)
    expect(weeks.length).toBe(2)
    expect(weeks[0].length).toBe(7)
    expect(weeks[1][6].date).toBe('d13')
  })

  it('keeps a trailing partial week intact', () => {
    const weeks = chunkHeatmapWeeks([{ date: 'only', count: 1 }])
    expect(weeks.length).toBe(1)
    expect(weeks[0]).toEqual([{ date: 'only', count: 1 }])
  })

  it('handles empty input', () => {
    expect(chunkHeatmapWeeks([])).toEqual([])
    expect(chunkHeatmapWeeks(undefined)).toEqual([])
  })
})
