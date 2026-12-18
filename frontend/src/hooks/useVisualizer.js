import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/* ─────────────────────────────────────────────────────────────────────────────
 * Algorithm frame generators (pure functions — no React).
 *
 * Every generator returns Frame[] where:
 *   Frame = {
 *     description: string,
 *     array?:      [{ value, state }],   // state: default|comparing|pivot|sorted|found|swapped|min|window
 *     pointers?:   { name: index },       // named indices rendered as arrows
 *     range?:      { from, to },          // active sub-range highlight (merge/quick)
 *     graph?:      { nodes, edges },      // for BFS/DFS
 *     output?:     any                    // final answer frame payload
 *   }
 * ──────────────────────────────────────────────────────────────────────────── */

const cloneCells = (arr) => arr.map((v) => ({ value: v, state: 'default' }))

/* ── Searching ──────────────────────────────────────────────────────────── */

function linearSearchFrames(values, target) {
  const frames = []
  const cells = cloneCells(values)
  frames.push({ description: `Linear Search — scan each element until ${target} is found.`, array: cells.map((c) => ({ ...c })) })
  for (let i = 0; i < values.length; i++) {
    const step = cloneCells(values)
    step[i].state = 'comparing'
    frames.push({
      description: `Compare index ${i} (value ${values[i]}) with target ${target}.`,
      array: step,
      pointers: { i },
    })
    if (values[i] === target) {
      const done = cloneCells(values)
      done[i].state = 'found'
      frames.push({
        description: `Found ${target} at index ${i} after ${i + 1} comparisons.`,
        array: done,
        output: i,
      })
      return frames
    }
  }
  frames.push({ description: `${target} is not present in the array (returned -1).`, array: cloneCells(values), output: -1 })
  return frames
}

function binarySearchFrames(values, target) {
  const frames = []
  const sorted = [...values].sort((a, b) => a - b)
  const cells = cloneCells(sorted)
  frames.push({ description: `Binary Search requires a sorted array — using ${JSON.stringify(sorted)}.`, array: cells })
  let lo = 0
  let hi = sorted.length - 1
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    const step = cloneCells(sorted)
    for (let i = lo; i <= hi; i++) step[i].state = 'window'
    step[mid].state = 'comparing'
    frames.push({
      description: `Search space [${lo}..${hi}] — mid index ${mid} holds ${sorted[mid]}.`,
      array: step,
      pointers: { lo, hi, mid },
    })
    if (sorted[mid] === target) {
      const done = cloneCells(sorted)
      done[mid].state = 'found'
      frames.push({ description: `Target ${target} found at index ${mid}.`, array: done, output: mid })
      return frames
    }
    if (sorted[mid] < target) {
      frames.push({ description: `${sorted[mid]} < ${target} — discard left half, search [${mid + 1}..${hi}].`, array: cloneCells(sorted) })
      lo = mid + 1
    } else {
      frames.push({ description: `${sorted[mid]} > ${target} — discard right half, search [${lo}..${mid - 1}].`, array: cloneCells(sorted) })
      hi = mid - 1
    }
  }
  frames.push({ description: `${target} is not present (returned -1).`, array: cloneCells(sorted), output: -1 })
  return frames
}

/* ── Sorting ─────────────────────────────────────────────────────────────── */

function bubbleSortFrames(values) {
  const frames = []
  const arr = [...values]
  const n = arr.length
  frames.push({ description: 'Bubble Sort — repeatedly swap adjacent out-of-order pairs.', array: cloneCells(arr) })
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      const step = cloneCells(arr)
      step[j].state = 'comparing'
      step[j + 1].state = 'comparing'
      frames.push({
        description: `Compare ${arr[j]} and ${arr[j + 1]}.`,
        array: step,
        pointers: { j },
      })
      if (arr[j] > arr[j + 1]) {
        ;[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]
        const swapped = cloneCells(arr)
        swapped[j].state = 'swapped'
        swapped[j + 1].state = 'swapped'
        frames.push({ description: `Out of order — swap to get [${arr.join(', ')}].`, array: swapped })
      }
    }
    const locked = cloneCells(arr)
    for (let k = n - 1; k >= n - 1 - i; k--) locked[k].state = 'sorted'
    frames.push({ description: `Pass ${i + 1} complete — largest remaining value bubbled to position ${n - 1 - i}.`, array: locked })
  }
  frames.push({ description: `Sorted: [${arr.join(', ')}] in O(n²) time.`, array: cloneCells(arr).map((c) => ({ ...c, state: 'sorted' })), output: arr })
  return frames
}

function selectionSortFrames(values) {
  const frames = []
  const arr = [...values]
  frames.push({ description: 'Selection Sort — select the minimum of the unsorted prefix each pass.', array: cloneCells(arr) })
  for (let i = 0; i < arr.length - 1; i++) {
    let min = i
    const mark = cloneCells(arr)
    mark[i].state = 'pivot'
    frames.push({ description: `Pass ${i + 1} — assume index ${i} (${arr[i]}) is the minimum.`, array: mark, pointers: { i } })
    for (let j = i + 1; j < arr.length; j++) {
      const step = cloneCells(arr)
      step[min].state = 'min'
      step[j].state = 'comparing'
      frames.push({
        description: `Compare ${arr[j]} with current minimum ${arr[min]}.`,
        array: step,
        pointers: { min, j },
      })
      if (arr[j] < arr[min]) {
        min = j
        const newMin = cloneCells(arr)
        newMin[min].state = 'min'
        frames.push({ description: `New minimum found: ${arr[min]} at index ${min}.`, array: newMin, pointers: { min } })
      }
    }
    if (min !== i) {
      ;[arr[i], arr[min]] = [arr[min], arr[i]]
      const swapped = cloneCells(arr)
      swapped[i].state = 'swapped'
      frames.push({ description: `Swap minimum ${arr[i]} into position ${i}.`, array: swapped })
    }
    const locked = cloneCells(arr)
    for (let k = 0; k <= i; k++) locked[k].state = 'sorted'
    frames.push({ description: `Positions 0..${i} are now finalized.`, array: locked })
  }
  frames.push({ description: `Sorted: [${arr.join(', ')}] in O(n²) time, O(1) extra space.`, array: cloneCells(arr).map((c) => ({ ...c, state: 'sorted' })), output: arr })
  return frames
}

function mergeSortFrames(values) {
  const frames = []
  const arr = [...values]
  frames.push({ description: 'Merge Sort — divide the array, then merge sorted halves.', array: cloneCells(arr) })

  const working = [...values]

  function record(desc, lo, hi, focusIdx = [], mergedVals = null) {
    const step = cloneCells(working)
    for (let i = lo; i <= hi; i++) step[i].state = 'window'
    focusIdx.forEach((i) => { if (step[i]) step[i].state = 'comparing' })
    if (mergedVals) mergedVals.forEach((i) => { if (step[i]) step[i].state = 'swapped' })
    frames.push({ description: desc, array: step, range: { from: lo, to: hi } })
  }

  function mergeSort(lo, hi) {
    if (lo >= hi) return
    const mid = Math.floor((lo + hi) / 2)
    record(`Divide [${lo}..${hi}] into [${lo}..${mid}] and [${mid + 1}..${hi}].`, lo, hi)
    mergeSort(lo, mid)
    mergeSort(mid + 1, hi)
    // merge
    const left = working.slice(lo, mid + 1)
    const right = working.slice(mid + 1, hi + 1)
    let i = 0, j = 0, k = lo
    const mergedAt = []
    while (i < left.length && j < right.length) {
      if (left[i] <= right[j]) {
        working[k] = left[i++]
      } else {
        working[k] = right[j++]
      }
      mergedAt.push(k)
      record(`Merge step — place ${working[k]} at index ${k}.`, lo, hi, [k], [k])
      k++
    }
    while (i < left.length) {
      working[k] = left[i++]
      mergedAt.push(k)
      record(`Drain remaining left element ${working[k]} into index ${k}.`, lo, hi, [k], [k])
      k++
    }
    while (j < right.length) {
      working[k] = right[j++]
      mergedAt.push(k)
      record(`Drain remaining right element ${working[k]} into index ${k}.`, lo, hi, [k], [k])
      k++
    }
    record(`Range [${lo}..${hi}] is now sorted: [${working.slice(lo, hi + 1).join(', ')}].`, lo, hi)
  }

  mergeSort(0, working.length - 1)
  frames.push({ description: `Sorted: [${working.join(', ')}] in O(n log n) time.`, array: cloneCells(working).map((c) => ({ ...c, state: 'sorted' })), output: working })
  return frames
}

function quickSortFrames(values) {
  const frames = []
  const arr = [...values]
  frames.push({ description: 'Quick Sort — partition around a pivot, then recurse.', array: cloneCells(arr) })

  function quickSort(lo, hi) {
    if (lo >= hi) return
    const pivot = arr[hi]
    const mark = cloneCells(arr)
    mark[hi].state = 'pivot'
    frames.push({ description: `Partition [${lo}..${hi}] with pivot ${pivot} (last element).`, array: mark, range: { from: lo, to: hi } })

    let i = lo
    for (let j = lo; j < hi; j++) {
      const step = cloneCells(arr)
      step[hi].state = 'pivot'
      step[j].state = 'comparing'
      frames.push({
        description: `Compare ${arr[j]} with pivot ${pivot}.`,
        array: step,
        pointers: { i, j },
        range: { from: lo, to: hi },
      })
      if (arr[j] < pivot) {
        if (i !== j) {
          ;[arr[i], arr[j]] = [arr[j], arr[i]]
          const swapped = cloneCells(arr)
          swapped[hi].state = 'pivot'
          swapped[i].state = 'swapped'
          swapped[j].state = 'swapped'
          frames.push({ description: `${arr[j]} < pivot — move it left: swap indices ${i} and ${j}.`, array: swapped, range: { from: lo, to: hi } })
        }
        i++
      }
    }
    ;[arr[i], arr[hi]] = [arr[hi], arr[i]]
    const placed = cloneCells(arr)
    placed[i].state = 'sorted'
    frames.push({ description: `Place pivot ${arr[i]} at its final index ${i}.`, array: placed, range: { from: lo, to: hi } })

    quickSort(lo, i - 1)
    quickSort(i + 1, hi)
  }

  quickSort(0, arr.length - 1)
  frames.push({ description: `Sorted: [${arr.join(', ')}] — average O(n log n).`, array: cloneCells(arr).map((c) => ({ ...c, state: 'sorted' })), output: arr })
  return frames
}

/* ── Pointer patterns ───────────────────────────────────────────────────── */

function twoPointersFrames(values, target) {
  const frames = []
  const arr = [...values].sort((a, b) => a - b)
  frames.push({ description: `Two Pointers (Pair Sum) on sorted array ${JSON.stringify(arr)} — target ${target}.`, array: cloneCells(arr) })
  let l = 0
  let r = arr.length - 1
  while (l < r) {
    const step = cloneCells(arr)
    step[l].state = 'comparing'
    step[r].state = 'comparing'
    const sum = arr[l] + arr[r]
    frames.push({
      description: `Sum arr[${l}] + arr[${r}] = ${arr[l]} + ${arr[r]} = ${sum} vs target ${target}.`,
      array: step,
      pointers: { l, r },
    })
    if (sum === target) {
      const done = cloneCells(arr)
      done[l].state = 'found'
      done[r].state = 'found'
      frames.push({ description: `Pair found: (${arr[l]}, ${arr[r]}) at indices ${l} and ${r}.`, array: done, output: [l, r] })
      return frames
    }
    if (sum < target) {
      frames.push({ description: `Sum too small — move left pointer right to increase the sum.`, array: cloneCells(arr) })
      l++
    } else {
      frames.push({ description: `Sum too large — move right pointer left to decrease the sum.`, array: cloneCells(arr) })
      r--
    }
  }
  frames.push({ description: `No pair sums to ${target}.`, array: cloneCells(arr), output: null })
  return frames
}

function slidingWindowFrames(values, k) {
  const frames = []
  const arr = [...values]
  const size = Math.max(1, Math.min(k, arr.length))
  frames.push({ description: `Sliding Window — find the maximum sum of any ${size}-element window.`, array: cloneCells(arr) })

  let sum = 0
  for (let i = 0; i < size; i++) sum += arr[i]
  let best = sum
  let bestStart = 0

  const windowFrame = (start, desc) => {
    const step = cloneCells(arr)
    for (let i = start; i < start + size; i++) step[i].state = 'window'
    step[start].state = 'comparing'
    step[start + size - 1].state = 'comparing'
    frames.push({ description: desc, array: step, pointers: { start: start, end: start + size - 1 } })
  }
  windowFrame(0, `Initial window [0..${size - 1}] has sum ${sum}.`)

  for (let start = 1; start + size - 1 < arr.length; start++) {
    sum = sum - arr[start - 1] + arr[start + size - 1]
    windowFrame(start, `Slide right: drop ${arr[start - 1]}, add ${arr[start + size - 1]} — window sum ${sum}.`)
    if (sum > best) {
      best = sum
      bestStart = start
      const better = cloneCells(arr)
      for (let i = start; i < start + size; i++) better[i].state = 'sorted'
      frames.push({ description: `New best window sum ${best} at [${start}..${start + size - 1}].`, array: better })
    }
  }
  const done = cloneCells(arr)
  for (let i = bestStart; i < bestStart + size; i++) done[i].state = 'found'
  frames.push({ description: `Maximum window sum is ${best} (window [${bestStart}..${bestStart + size - 1}]) in O(n) time.`, array: done, output: best })
  return frames
}

/* ── Graph traversal ────────────────────────────────────────────────────── */

const DEFAULT_GRAPH = {
  nodes: [0, 1, 2, 3, 4, 5],
  edges: [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]],
}

function bfsFrames(graph = DEFAULT_GRAPH, start = 0) {
  const frames = []
  const { nodes, edges } = graph
  const adj = new Map(nodes.map((n) => [n, []]))
  edges.forEach(([a, b]) => { adj.get(a).push(b); adj.get(b).push(a) })

  const mkFrame = (visited, current, frontier, desc) => ({
    description: desc,
    graph: {
      nodes: nodes.map((n) => ({
        id: n,
        state: current === n ? 'comparing' : visited.has(n) ? 'sorted' : 'default',
      })),
      edges: edges.map(([a, b]) => ({ from: a, to: b, state: 'default' })),
    },
    output: null,
    meta: { frontier },
  })

  const visited = new Set()
  const queue = [start]
  frames.push(mkFrame(visited, null, [...queue], `BFS from node ${start} — uses a queue (level order).`))
  while (queue.length) {
    const node = queue.shift()
    if (visited.has(node)) continue
    visited.add(node)
    frames.push(mkFrame(visited, node, [...queue], `Dequeue node ${node} and mark it visited (order so far: [${[...visited].join(', ')}]).`))
    for (const nb of adj.get(node)) {
      if (!visited.has(nb) && !queue.includes(nb)) {
        queue.push(nb)
        frames.push(mkFrame(visited, node, [...queue], `Discover neighbour ${nb} from ${node} — enqueue it.`))
      }
    }
  }
  frames.push(mkFrame(visited, null, [], `BFS visit order: [${[...visited].join(', ')}]. Time complexity O(V + E).`))
  return frames
}

function dfsFrames(graph = DEFAULT_GRAPH, start = 0) {
  const frames = []
  const { nodes, edges } = graph
  const adj = new Map(nodes.map((n) => [n, []]))
  edges.forEach(([a, b]) => { adj.get(a).push(b); adj.get(b).push(a) })

  const mkFrame = (visited, current, stack, desc) => ({
    description: desc,
    graph: {
      nodes: nodes.map((n) => ({
        id: n,
        state: current === n ? 'comparing' : visited.has(n) ? 'sorted' : 'default',
      })),
      edges: edges.map(([a, b]) => ({ from: a, to: b, state: 'default' })),
    },
    meta: { stack },
  })

  const visited = new Set()
  const stack = [start]
  frames.push(mkFrame(visited, null, [...stack], `DFS from node ${start} — uses a stack (depth first).`))
  while (stack.length) {
    const node = stack.pop()
    if (visited.has(node)) continue
    visited.add(node)
    frames.push(mkFrame(visited, node, [...stack], `Pop node ${node} and mark it visited (order so far: [${[...visited].join(', ')}]).`))
    const neighbours = adj.get(node).filter((n) => !visited.has(n))
    for (let i = neighbours.length - 1; i >= 0; i--) {
      if (!stack.includes(neighbours[i])) stack.push(neighbours[i])
    }
    frames.push(mkFrame(visited, node, [...stack], `Push unvisited neighbours of ${node} onto the stack.`))
  }
  frames.push(mkFrame(visited, null, [], `DFS visit order: [${[...visited].join(', ')}]. Time complexity O(V + E).`))
  return frames
}

/* ── Registry ────────────────────────────────────────────────────────────── */

export const ALGORITHM_CATALOG = [
  {
    id: 'linearSearch', label: 'Linear Search', category: 'Searching',
    complexity: 'O(n)', inputKind: 'array+target',
    defaults: { array: [4, 2, 7, 1, 9, 3], target: 9 },
    generate: (input) => linearSearchFrames(input.array, input.target),
  },
  {
    id: 'binarySearch', label: 'Binary Search', category: 'Searching',
    complexity: 'O(log n)', inputKind: 'array+target',
    defaults: { array: [1, 3, 5, 7, 9, 11, 13], target: 7 },
    generate: (input) => binarySearchFrames(input.array, input.target),
  },
  {
    id: 'bubbleSort', label: 'Bubble Sort', category: 'Sorting',
    complexity: 'O(n²)', inputKind: 'array',
    defaults: { array: [5, 2, 8, 1, 9] },
    generate: (input) => bubbleSortFrames(input.array),
  },
  {
    id: 'selectionSort', label: 'Selection Sort', category: 'Sorting',
    complexity: 'O(n²)', inputKind: 'array',
    defaults: { array: [5, 2, 8, 1, 9] },
    generate: (input) => selectionSortFrames(input.array),
  },
  {
    id: 'mergeSort', label: 'Merge Sort', category: 'Sorting',
    complexity: 'O(n log n)', inputKind: 'array',
    defaults: { array: [5, 2, 8, 1, 9] },
    generate: (input) => mergeSortFrames(input.array),
  },
  {
    id: 'quickSort', label: 'Quick Sort', category: 'Sorting',
    complexity: 'O(n log n) avg', inputKind: 'array',
    defaults: { array: [5, 2, 8, 1, 9] },
    generate: (input) => quickSortFrames(input.array),
  },
  {
    id: 'twoPointers', label: 'Two Pointers (Pair Sum)', category: 'Patterns',
    complexity: 'O(n)', inputKind: 'array+target',
    defaults: { array: [2, 7, 11, 15, 3], target: 9 },
    generate: (input) => twoPointersFrames(input.array, input.target),
  },
  {
    id: 'slidingWindow', label: 'Sliding Window (Max Sum)', category: 'Patterns',
    complexity: 'O(n)', inputKind: 'array+window',
    defaults: { array: [2, 1, 5, 1, 3, 2], window: 3 },
    generate: (input) => slidingWindowFrames(input.array, input.window),
  },
  {
    id: 'bfs', label: 'BFS Traversal', category: 'Graphs',
    complexity: 'O(V + E)', inputKind: 'graph',
    defaults: {},
    generate: () => bfsFrames(DEFAULT_GRAPH, 0),
  },
  {
    id: 'dfs', label: 'DFS Traversal', category: 'Graphs',
    complexity: 'O(V + E)', inputKind: 'graph',
    defaults: {},
    generate: () => dfsFrames(DEFAULT_GRAPH, 0),
  },
]

export const VISUALIZER_CATEGORIES = ['Searching', 'Sorting', 'Patterns', 'Graphs']

/* ── Playback hook ──────────────────────────────────────────────────────── */

export function useVisualizer(algorithm, input) {
  const frames = useMemo(() => {
    try {
      if (!algorithm) return []
      return algorithm.generate(input || algorithm.defaults || {})
    } catch {
      return []
    }
  }, [algorithm, input])

  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const timerRef = useRef(null)

  // Clamp index when a new frame set arrives
  useEffect(() => {
    setIndex(0)
    setPlaying(false)
  }, [frames])

  useEffect(() => {
    clearInterval(timerRef.current)
    if (!playing) return
    timerRef.current = setInterval(() => {
      setIndex((prev) => {
        if (prev >= frames.length - 1) {
          clearInterval(timerRef.current)
          setPlaying(false)
          return prev
        }
        return prev + 1
      })
    }, 900 / speed)
    return () => clearInterval(timerRef.current)
  }, [playing, speed, frames.length])

  const current = frames[index] || null

  const controls = {
    play:  useCallback(() => { if (frames.length > 1) setPlaying(true) }, [frames.length]),
    pause: useCallback(() => setPlaying(false), []),
    next:  useCallback(() => setIndex((p) => Math.min(frames.length - 1, p + 1)), [frames.length]),
    prev:  useCallback(() => setIndex((p) => Math.max(0, p - 1)), []),
    reset: useCallback(() => { setIndex(0); setPlaying(false) }, []),
    setSpeed: useCallback((s) => setSpeed(s), []),
  }

  return { frames, index, current, playing, speed, controls }
}
