# Implementation Plan — NexQode Landing Page UI Polish

**Scope:** Visual/CSS-only changes to three files. No routes, no auth, no backend, no new dependencies.  
**Build command:** `npm run build` (Vite) inside `frontend/`  
**Dev command:** `npm run dev`  
**Tailwind:** v3, `darkMode: 'class'`, no extra plugins.

---

## File 1 — `frontend/src/pages/Home.jsx`

---

- [ ] 1. **Trim the `topics` array to exactly 5 pills and tighten pill styling.**

  The current `topics` array has 8 entries. Reduce it to 5 by removing `Linked List`, `Stack & Queue`, and `Math`. Update the existing pill `<Link>` class to use uniform padding, rounded-full, a consistent border with low-opacity white, a subtle white-tinted background, and a flex row that never wraps.

  **What to change:**

  *Array — replace the current 8-item `topics` with:*
  ```js
  const topics = [
    { icon: '📦', label: 'Arrays',             tag: 'Array' },
    { icon: '🌳', label: 'Trees',              tag: 'Tree' },
    { icon: '📊', label: 'Graphs',             tag: 'Graph' },
    { icon: '💡', label: 'Dynamic Programming',tag: 'Dynamic Programming' },
    { icon: '🔍', label: 'Binary Search',      tag: 'Binary Search' },
  ]
  ```

  *Pill container `<div>` — old class:*
  ```
  flex flex-wrap gap-2
  ```
  *New class:*
  ```
  flex flex-nowrap gap-2 justify-start overflow-x-auto
  ```

  *Each pill `<Link>` — old class:*
  ```
  flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition hover:border-cyan-400/60 hover:text-cyan-500 [dark: text-gray-400 bg-[#161b22] border-gray-800]
  ```
  *New class (single string, dark-mode only branch kept for light mode):*
  ```
  flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-full border transition
  hover:border-cyan-400/60 hover:text-cyan-400
  text-gray-400 border-white/10 bg-white/[0.04]
  ```
  For light-mode branch keep:
  ```
  text-gray-600 bg-white border-gray-300 hover:bg-gray-50
  ```

  **Files:** `frontend/src/pages/Home.jsx`  
  **Verify:** `npm run build` — no compile errors. Visually: exactly 5 pills in a single row with uniform look.

---

- [ ] 2. **Refine hero headline: tighten line-height, remove aggressive sizing, smooth gradient.**

  *`<h1>` — old class:*
  ```
  text-5xl md:text-6xl font-black leading-tight mb-6 min-h-[150px] [dark: text-white]
  ```
  *New class:*
  ```
  text-4xl md:text-5xl font-black mb-6 min-h-[120px] [dark: text-white]
  ```
  Add inline style `style={{ lineHeight: '1.15' }}` to the `<h1>` element.

  *Gradient `<span>` inside h1 — old class:*
  ```
  text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500
  ```
  *New class (softer, cohesive):*
  ```
  text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-blue-600
  ```

  **Files:** `frontend/src/pages/Home.jsx`  
  **Verify:** `npm run build` passes. Visual: headline does not overflow its container; gradient reads as one coherent flow.

---

- [ ] 3. **Subtitle: set max-width and softer text color.**

  *Subtitle `<p>` — old class:*
  ```
  text-lg mb-8 leading-relaxed max-w-lg [dark: text-gray-400]
  ```
  *New class:*
  ```
  text-base mb-8 leading-relaxed max-w-[520px] text-slate-400
  ```
  (Drop the `dark:` conditional on this element — `text-slate-400` works for the dark background and is already muted enough; the light-mode branch can keep `text-gray-700` by restoring the ternary if the light theme must be preserved. Use ternary: `dark ? 'text-slate-400' : 'text-gray-700'`.)

  **Files:** `frontend/src/pages/Home.jsx`  
  **Verify:** `npm run build` passes.

---

- [ ] 4. **CTA buttons: add hover scale + transition; keep proportions.**

  *Primary button `<Link to="/problems">` — old class:*
  ```
  bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-bold px-8 py-3.5 rounded-xl hover:opacity-90 transition shadow-lg shadow-cyan-400/25 text-sm
  ```
  *New class:*
  ```
  bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-bold px-6 py-3 rounded-xl
  hover:opacity-90 hover:scale-[1.02] transition-all duration-200
  shadow-lg shadow-cyan-400/25 text-sm
  ```

  *Secondary ghost button (both `View Dashboard` and `Create Account` share the same class) — old dark-branch class:*
  ```
  border-gray-700 text-white hover:border-cyan-400/50 hover:text-cyan-400
  ```
  *Add to those same elements:* `hover:scale-[1.02] transition-all duration-200`

  *Button row container — old class:* `flex items-center gap-4 mb-10`  
  *New class:* `flex items-center gap-3 mb-10`

  **Files:** `frontend/src/pages/Home.jsx`  
  **Verify:** `npm run build` passes.

---

- [ ] 5. **Hero section: set `pt-16` on the hero `<section>` for navbar clearance and enforce min-h-screen.**

  The outer `<div>` already has `pt-14`; the hero section needs its own top padding so content sits below the fixed navbar.

  *Hero `<section>` — old class:*
  ```
  min-h-[92vh] flex items-center relative overflow-hidden
  ```
  *New class:*
  ```
  min-h-screen flex items-center relative overflow-hidden pt-16
  ```

  **Files:** `frontend/src/pages/Home.jsx`  
  **Verify:** `npm run build` passes.

---

- [ ] 6. **Stats strip: style as a subtle horizontal divider row (small-caps, thin dividers, muted).**

  The stats strip is currently three `<span>` elements separated by bullet `<span className="text-gray-600">•</span>`. It already looks reasonable but needs a visual separator tweak and consistent sizing.

  *Stats container `<div>` — old class:*
  ```
  flex flex-wrap justify-center items-center gap-3 mt-6
  ```
  *New class:*
  ```
  flex flex-wrap justify-center items-center gap-0 mt-6
  ```

  Replace each separator `<span className="text-gray-600">•</span>` with:
  ```jsx
  <span className="inline-block w-px h-4 bg-gray-700 mx-4" />
  ```

  Each stat `<span>` outer — old class: `text-xs font-semibold text-gray-500 uppercase tracking-wider`  
  New class: `text-[11px] font-medium text-gray-500 uppercase tracking-widest`

  **Files:** `frontend/src/pages/Home.jsx`  
  **Verify:** `npm run build` passes.

---

- [ ] 7. **Bento grid cards: apply glassmorphism border and consistent heading/body text.**

  All four bento grid cards currently use `bg-[#161b22] border border-gray-800`. Apply glassmorphism without changing the layout or content.

  For every `<div className="bg-[#161b22] border border-gray-800 rounded-2xl p-6 ...">` card inside the bento grid:

  *Old shared prefix:* `bg-[#161b22] border border-gray-800`  
  *New shared prefix:* `bg-white/[0.03] backdrop-blur-sm border border-white/[0.06]`

  Each card's `<h3>` heading old: `font-bold text-lg mb-2` / `font-bold text-base mb-2`  
  New (unified): `font-semibold text-base mb-2 text-white`  
  (Remove the dark-mode ternary from `<h3>` since all cards render on a dark background regardless of `dark` class.)

  Each card's `<p>` body old: `text-sm mb-4 [dark: text-gray-400]`  
  New: `text-sm mb-4 text-slate-400`

  **Note:** There are 4 cards total. Apply to all 4. The inner mock elements (chat bubble, tag chips, stats rows) keep their existing background classes unchanged.

  **Files:** `frontend/src/pages/Home.jsx`  
  **Verify:** `npm run build` passes.

---

- [ ] 8. **Bento grid section: increase vertical spacing.**

  *Bento grid `<section>` — old class:* `max-w-7xl mx-auto px-6 py-24`  
  *New class:* `max-w-7xl mx-auto px-6 py-28`

  *Bento grid heading `<div className="text-center mb-16">` — keep as-is.*

  **Files:** `frontend/src/pages/Home.jsx`  
  **Verify:** `npm run build` passes.

---

- [ ] 9. **Bottom CTA section: add radial glow, glassmorphism card, and generous vertical spacing.**

  *CTA outer `<section>` — old class:* `max-w-6xl mx-auto px-6 pb-24`  
  *New class:* `max-w-6xl mx-auto px-6 py-28`

  *CTA inner card `<div>` — old class:*
  ```
  relative bg-gradient-to-r from-cyan-400/10 via-blue-500/10 to-purple-500/10 border border-cyan-400/20 rounded-3xl p-12 text-center overflow-hidden
  ```
  *New class:*
  ```
  relative bg-white/[0.03] backdrop-blur-sm border border-white/[0.06] rounded-3xl p-12 text-center overflow-hidden
  ```

  Replace the existing inner glow `<div>` (the one with `absolute inset-0`) with:
  ```jsx
  <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[200px] bg-cyan-500/10 blur-3xl rounded-full" />
  </div>
  ```

  **Files:** `frontend/src/pages/Home.jsx`  
  **Verify:** `npm run build` passes.

---

- [ ] 10. **Company logos: fix sizing and opacity transition.**

  In `CompanyLogos.jsx`, update each logo `<span>` wrapper:  
  *Old class:* `text-gray-400 dark:text-gray-500 opacity-60 hover:opacity-100 hover:text-cyan-500 transition-all h-8 flex items-center`  
  *New class:* `text-gray-400 opacity-40 hover:opacity-70 transition-all duration-300 flex items-center`

  Also change each `<svg>` height inside the logos from `className="h-7 w-auto"` to `className="h-5 w-auto"` (all 6 logos).

  **Files:** `frontend/src/components/home/CompanyLogos.jsx`  
  **Verify:** `npm run build` passes.

---

## File 2 — `frontend/src/components/home/HeroCodeWindow.jsx`

---

- [ ] 11. **Apply glassmorphism to the outer card wrapper.**

  *Window chrome `<div>` — old class:*
  ```
  bg-[#161b22] border border-gray-700/80 rounded-2xl overflow-hidden shadow-2xl shadow-black/60
  ```
  *New class:*
  ```
  bg-[rgba(15,23,42,0.8)] backdrop-blur-sm border border-white/[0.08] rounded-2xl overflow-hidden
  ```
  Add inline style: `style={{ boxShadow: '0 0 40px rgba(0,0,0,0.4)' }}`

  **Files:** `frontend/src/components/home/HeroCodeWindow.jsx`  
  **Verify:** `npm run build` passes.

---

- [ ] 12. **Reduce Monaco editor height to remove the large empty black gap.**

  *`<Editor>` component — old `height` prop:* `"320px"`  
  *New:* `"220px"`

  Also update the `loading` fallback `<div>`:  
  *Old:* `bg-[#0d1117] h-[320px] flex items-center justify-center`  
  *New:* `bg-[#0d1117] h-[220px] flex items-center justify-center`

  **Files:** `frontend/src/components/home/HeroCodeWindow.jsx`  
  **Verify:** `npm run build` passes. The card should sit snugly around the code with no visible black gap below the last code line.

---

- [ ] 13. **Restyle language tabs as a segmented pill-style switcher on the right.**

  The header already has the macOS dots and filename on the left; the tab group is `ml-auto`. Restyle the tab container and individual buttons.

  *Tab container `<div>` — old class:* `ml-auto flex items-center gap-1`  
  *New class:* `ml-auto flex items-center gap-0.5 bg-white/[0.04] border border-white/[0.06] rounded-lg p-0.5`

  *Active tab button — old class:*
  ```
  text-xs px-2 py-0.5 rounded transition font-mono bg-cyan-400 text-black font-semibold
  ```
  *New class:*
  ```
  text-xs px-2.5 py-1 rounded-md transition font-mono bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 font-medium
  ```

  *Inactive tab button — old class:*
  ```
  text-xs px-2 py-0.5 rounded transition font-mono text-gray-400 hover:text-white
  ```
  *New class:*
  ```
  text-xs px-2.5 py-1 rounded-md transition font-mono text-gray-500 hover:text-gray-300
  ```

  **Files:** `frontend/src/components/home/HeroCodeWindow.jsx`  
  **Verify:** `npm run build` passes. Active tab has a cyan tinted pill; inactive tabs are ghost.

---

- [ ] 14. **Fix the AI Hint tooltip to appear ABOVE the footer (not below the card).**

  Currently the tooltip is positioned at `top: 'calc(100% + 8px)'` on the outer relative wrapper, which places it below the entire card. The hint button is in the footer, so the tooltip clips below the viewport.

  **Fix:** Move the tooltip `<div>` from its current position (outside the window chrome div, as a sibling to it) to inside the **footer `<div>`**, as a child of the AI Hint badge `<div className="flex gap-3 items-center">`. Change positioning from absolute-below to absolute-above.

  Remove the existing freestanding tooltip block at the top of the returned JSX:
  ```jsx
  {hintOpen && (
    <div ... style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0 }}>
      ...
    </div>
  )}
  ```

  Wrap the AI Hint badge `<button>` in a `<div className="relative">` and place the tooltip inside it:
  ```jsx
  <div className="relative">
    <button
      onClick={() => setHintOpen(v => !v)}
      className="text-xs bg-cyan-400/10 border border-cyan-400/30 text-cyan-400 px-2.5 py-1 rounded-full hover:bg-cyan-400/20 transition shadow-[0_0_8px_rgba(34,211,238,0.15)]">
      🤖 AI Hint Available
    </button>

    {hintOpen && (
      <div
        className="absolute bottom-full left-0 mb-2 z-50 bg-[#161b22] border border-cyan-400/30 rounded-2xl p-4 w-72 shadow-2xl"
      >
        {/* tail pointing down */}
        <div className="absolute -bottom-2 left-6 w-3 h-3 bg-[#161b22] border-r border-b border-cyan-400/30 rotate-45" />
        <div className="flex items-center justify-between mb-2">
          <span className="text-cyan-400 text-xs font-semibold">🤖 AI Assistant</span>
          <button
            onClick={() => setHintOpen(false)}
            className="text-gray-500 hover:text-white transition text-xs leading-none ml-4"
            aria-label="Dismiss hint">
            ✕
          </button>
        </div>
        <p className="text-gray-300 text-xs leading-relaxed">
          Try using a Hash Map to store the numbers you have already seen. For each num, check if (target&nbsp;-&nbsp;num) exists in the map — this gives an O(n) one-pass solution.
        </p>
      </div>
    )}
  </div>
  ```

  Also wrap the outer card `<div className="relative">` — it already has `relative`, so this is fine.

  **Files:** `frontend/src/components/home/HeroCodeWindow.jsx`  
  **Verify:** `npm run build` passes. Clicking "AI Hint Available" in the browser opens the tooltip above the badge, not below the card.

---

- [ ] 15. **Test case results panel: add row padding, checkmark icon, monospace labels, clean "Accepted!" pill.**

  *Each test-case result row `<div>` — old class:* `flex items-center gap-3 text-xs font-mono`  
  *New class:* `flex items-center gap-3 text-xs font-mono py-1.5`

  The passed icon is currently `✅ Passed` as a single string. Split it so the check and label are distinct:
  *Old:* `<span className="text-green-400 font-semibold">✅ Passed</span>`  
  *New:*
  ```jsx
  <span className="text-green-400 flex items-center gap-1">
    <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
    </svg>
    <span className="font-medium">Passed</span>
  </span>
  ```

  Input label `<span>` for passed cases — old: `text-gray-300`  
  New: `text-gray-300 font-mono`

  *"Accepted!" status bar — old class:*
  ```
  mt-2 flex items-center gap-3 bg-green-500/10 border border-green-400/30 rounded-lg px-3 py-2
  ```
  *New class (compact pill, not a full block):*
  ```
  mt-3 inline-flex items-center gap-3 bg-green-500/10 border border-green-400/30 rounded-full px-4 py-1.5
  ```

  **Files:** `frontend/src/components/home/HeroCodeWindow.jsx`  
  **Verify:** `npm run build` passes.

---

- [ ] 16. **Run Code button: right-align with consistent padding; ensure footer layout.**

  The button already sits in the right flex group. Verify the footer outer `<div>` class and the button class are consistent:

  *Footer outer `<div>` — old class:*
  ```
  flex items-center justify-between px-5 py-3 bg-[#0d1117] border-t border-gray-800
  ```
  *New class:*
  ```
  flex items-center justify-between px-5 py-3.5 bg-[#0d1117] border-t border-white/[0.06]
  ```

  *Run Code button — old class (non-running state):*
  ```
  text-xs font-semibold px-4 py-1.5 rounded-lg border transition bg-green-500/10 text-green-400 border border-green-400/30 hover:bg-green-400 hover:text-black
  ```
  *New class (non-running):*
  ```
  text-xs font-semibold px-4 py-2 rounded-lg border transition bg-green-500/10 text-green-400 border-green-400/30 hover:bg-green-400 hover:text-black
  ```

  **Files:** `frontend/src/components/home/HeroCodeWindow.jsx`  
  **Verify:** `npm run build` passes.

---

## File 3 — `frontend/src/components/AIChatbot.jsx`

---

- [ ] 17. **Verify/fix FAB button z-index and ensure it doesn't visually conflict.**

  The FAB button already has `z-50` and `fixed bottom-6 right-6`. The chat window already has `z-50 fixed bottom-28 right-6`. No positioning changes are required.

  The only change needed: confirm `z-50` is present on both. Reading the file confirms:
  - FAB button: `fixed bottom-6 right-6 z-50` ✓ (already correct)
  - Chat window: `fixed bottom-28 right-6 z-50` ✓ (already correct)

  No code change required in this file. This item is a verification-only checkpoint.

  **Files:** `frontend/src/components/AIChatbot.jsx` (no edit needed)  
  **Verify:** `npm run build` passes; the FAB does not visually overlap the HeroCodeWindow's Run Code button (they are in different scroll positions).

---

## Final verification

- [ ] 18. **Full build check.**

  After all edits, run a clean build from the `frontend/` directory.

  ```
  cd "c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend"
  npm run build
  ```

  Expected: Vite exits with code 0 and reports a bundle output. Zero TypeScript/JSX parse errors. All functionality preserved: language switching, Run Code simulation, AI hint tooltip (now above), topic pill navigation, company logos, stats strip, bento grid, bottom CTA.

---

## Change summary by file

### `frontend/src/pages/Home.jsx`
| # | Location | Old → New |
|---|----------|-----------|
| 1 | `topics` array | 8 items → 5 items (Arrays, Trees, Graphs, Dynamic Programming, Binary Search) |
| 1 | Pill container | `flex flex-wrap gap-2` → `flex flex-nowrap gap-2 justify-start overflow-x-auto` |
| 1 | Each pill `<Link>` | `px-3 py-1.5 bg-[#161b22] border-gray-800` → `px-4 py-1.5 bg-white/[0.04] border-white/10` |
| 2 | `<h1>` | `text-5xl md:text-6xl font-black leading-tight min-h-[150px]` → `text-4xl md:text-5xl font-black min-h-[120px]` + `style={{ lineHeight: '1.15' }}` |
| 2 | Gradient span | `from-cyan-400 via-blue-400 to-purple-500` → `from-cyan-400 via-blue-500 to-blue-600` |
| 3 | Subtitle `<p>` | `text-lg max-w-lg text-gray-400` → `text-base max-w-[520px] text-slate-400` |
| 4 | Primary CTA | `px-8 py-3.5 hover:opacity-90 transition` → `px-6 py-3 hover:opacity-90 hover:scale-[1.02] transition-all duration-200` |
| 4 | Ghost CTAs | add `hover:scale-[1.02] transition-all duration-200` |
| 5 | Hero `<section>` | `min-h-[92vh]` → `min-h-screen pt-16` |
| 6 | Stats separators | `<span>•</span>` → `<span className="inline-block w-px h-4 bg-gray-700 mx-4" />` |
| 6 | Stats container | `gap-3` → `gap-0` |
| 7 | 4 bento cards | `bg-[#161b22] border border-gray-800` → `bg-white/[0.03] backdrop-blur-sm border border-white/[0.06]` |
| 7 | Card `<h3>` | add `text-white`, remove dark ternary |
| 7 | Card `<p>` | `text-gray-400` (ternary) → `text-slate-400` |
| 8 | Bento section | `py-24` → `py-28` |
| 9 | CTA section | `pb-24` → `py-28` |
| 9 | CTA card | `bg-gradient-to-r from-cyan-400/10...` → `bg-white/[0.03] backdrop-blur-sm border border-white/[0.06]` |
| 9 | CTA glow | replace inner glow div with centered radial blur circle |

### `frontend/src/components/home/CompanyLogos.jsx`
| # | Location | Old → New |
|---|----------|-----------|
| 10 | Each logo `<span>` | `opacity-60 hover:opacity-100 h-8` → `opacity-40 hover:opacity-70 duration-300` |
| 10 | Each `<svg>` | `h-7` → `h-5` (all 6 logos) |

### `frontend/src/components/home/HeroCodeWindow.jsx`
| # | Location | Old → New |
|---|----------|-----------|
| 11 | Outer card `<div>` | `bg-[#161b22] border border-gray-700/80` → `bg-[rgba(15,23,42,0.8)] backdrop-blur-sm border border-white/[0.08]` + box-shadow style |
| 12 | `<Editor height>` | `"320px"` → `"220px"` (also loading div) |
| 13 | Tab container | `gap-1` → `gap-0.5 bg-white/[0.04] border border-white/[0.06] rounded-lg p-0.5` |
| 13 | Active tab | `bg-cyan-400 text-black px-2 py-0.5` → `bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 px-2.5 py-1 rounded-md` |
| 13 | Inactive tab | `text-gray-400 hover:text-white px-2 py-0.5` → `text-gray-500 hover:text-gray-300 px-2.5 py-1 rounded-md` |
| 14 | Tooltip | Move from top-of-JSX (below card) → inside footer badge wrapper (above badge), use `bottom-full mb-2 z-50`, tail flipped to point down |
| 14 | AI Hint badge | add `shadow-[0_0_8px_rgba(34,211,238,0.15)]` |
| 15 | Test case rows | add `py-1.5` |
| 15 | Passed checkmark | `✅ Passed` text span → SVG checkmark + `Passed` label |
| 15 | Accepted bar | `rounded-lg` block → `inline-flex rounded-full px-4 py-1.5` pill |
| 16 | Footer `<div>` | `py-3 border-gray-800` → `py-3.5 border-white/[0.06]` |
| 16 | Run Code button | `py-1.5` → `py-2` |

### `frontend/src/components/AIChatbot.jsx`
| # | Location | Old → New |
|---|----------|-----------|
| 17 | FAB + chat window | No change — z-50 and positioning already correct |
