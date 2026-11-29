# Implementation Plan — CodeHub Landing Page, Hero & Navigation Revamp

Repo root: `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub`
Frontend: `frontend/` (React 19 + Vite 8 + Tailwind 3, react-router-dom v7). No test framework is configured (no vitest/jest deps, no `test` script) — verification is `npm run build` (vite build) plus manual dev-server checks. Backend runs on `http://localhost:5000`; frontend dev server on port 3000.

Files to modify: `frontend/src/pages/Home.jsx`, `frontend/src/components/Navbar.jsx`, `frontend/src/pages/Problems.jsx`. New files under `frontend/src/components/home/`.

## Key design decisions (grounded in code read)

1. **Monaco delivery — lazy wrapper + CDN loader.** `@monaco-editor/react` v4.7.0 is installed and by default loads the actual Monaco assets from the jsdelivr CDN via `@monaco-editor/loader`, so Monaco itself never enters the Vite bundle. To also keep the wrapper module out of the critical path, wrap it in a `React.lazy(() => import(...))` component with a skeleton fallback (dark rounded box with pulsing lines). Editor is `readOnly`, `minimap: {enabled: false}`, `fontSize: 13`, `height: 320`, `theme: "vs-dark"`, `scrollBeyondLastLine: false`, line numbers on. The window chrome (mac dots, tabs, footer) stays plain JSX so it renders instantly while Monaco streams in.

2. **Language switcher.** Tabs at top-right of the window header: `C++`, `Python`, `Java`, `JavaScript` (monaco `language` values: `cpp`, `python`, `java`, `javascript`). Each language has a pre-written correct Two Sum solution (~10-14 lines) and a fake runtime/memory stat. Switching tab swaps code + language prop + stat. The existing `codeLines` line-by-line typing animation is removed (Monaco replaces it); the typing animation on the headline stays.

3. **Run Code simulation.** Pure client-side: clicking Run sets `running=true`, then a `setTimeout` chain reveals 3 test cases one by one (each 600ms), each flipping from spinner to "✅ Passed" with the expected output shown; after all three, footer shows "Accepted — Runtime {X}ms". No backend, no auth. (This mirrors the backend `/api/execute` flow visually but is fully static.)

4. **Bento grid merge.** Remove the "illustration row + 3 cards" block AND the "3 feature cards" block; replace with ONE CSS grid, `lg:grid-cols-4` with named spans:
   - Cell 1 (col-span-2, row-span-2): Real Interview Problems — big card with the 6 company SVG logos inside + "500+ curated problems" copy.
   - Cell 2 (col-span-2): AI Assistant — includes a mini chat-bubble mock hint (reusing the hint tooltip content).
   - Cell 3: Topics — "75+ DSA Topics Covered" with a few inline tag chips (Link to /problems?tag=...).
   - Cell 4: Track Progress — small stat mock (solved/streak counters).
   - Cell 5 (col-span-2): Stats strip "500+ Curated Problems • 15+ Company Tags • AI Hint Engine" as a wide cell OR kept as a separate thin strip above the bento (chosen: separate thin strip directly under the company-logo section so it doubles as social proof; bento stays 4 cells).
   The broken external CDN images (iconscout illustration, flaticon icons) are all dropped; use emoji in tinted squares like the existing left-column cards already do.

5. **Company SVG logos.** New `frontend/src/components/home/CompanyLogos.jsx` exporting one component that renders 6 simplified, monochrome, path-based inline SVGs (no `<text>` elements, no external images, `fill="currentColor"` + `text-gray-400 opacity-60 hover:opacity-100`): Google (the 4-color G redrawn as a single-color "G" glyph), Amazon (smile arrow + a-box), Microsoft (2×2 squares), Meta (infinity loop), Apple (apple silhouette), Netflix (ribbon N). ~1 path each, viewBox 24 or 32. These are simplified stylized glyphs, not trademark-accurate reproductions.

6. **Topic pills → /problems?tag=...** Each pill gets a `tag` value matching the backend seed tags (verified in `backend/seed.js`: tags are singular — "Array", "Tree", "Graph", "Linked List", "Dynamic Programming", "Binary Search", "Stack", "Math"). Mapping: Arrays→`Array`, Linked List→`Linked List`, Trees→`Tree`, Graphs→`Graph`, Dynamic Programming→`Dynamic Programming`, Binary Search→`Binary Search`, Stack & Queue→`Stack`, Math→`Math`. Render as `<Link to={`/problems?tag=${t.tag}`}>` keeping pill styling.

7. **URL tag filtering in Problems.jsx.** Use `useSearchParams()` from react-router-dom: `const [searchParams, setSearchParams] = useSearchParams()`, `const tag = searchParams.get('tag')`. Extend the filter chain: `p.tags?.some(t => t.toLowerCase().includes(tag.toLowerCase()))` (substring, case-insensitive — resilient to plural/singular). When a tag is active, render a visible chip "Filter: {tag} ✕" that calls `setSearchParams({}, { replace: true })` to clear. Difficulty filter and search remain as-is, composed with the tag filter.

8. **AI Hint tooltip.** The "🤖 AI Hint Available" badge becomes a `<button>`; on click it toggles a positioned chat-bubble (absolute, below-left of the code window) containing: header "AI Assistant", the sample hint "Try using a Hash Map to store visited numbers you've seen — then look up target − num for an O(n) one-pass solution.", and a ✕ dismiss button. `useState` in the code-window component; clicking outside is not required (dismiss button suffices, per spec "dismissible").

9. **Component structure.** Extract from Home.jsx: `components/home/HeroCodeWindow.jsx` (lazy-loaded; owns Monaco, tabs, Run simulation, AI-hint badge/tooltip), `components/home/CompanyLogos.jsx`. Keep the bento grid and stats strip in Home.jsx as data + JSX (they're static layout, no state). Rationale: the code window is the only stateful/complex piece; one lazy boundary around it keeps the landing page light.

10. **Navbar.** `const { user } = useAuth()` is already destructured in Navbar.jsx. Gate the links array: when `!user`, render only Problems and Interview in the center nav (hide Home, Dashboard, Analytics, Bookmarks, Badges). Login/Signup buttons already exist on the right and stay. Logged-in users see all 7 links unchanged. (The task's English spec controls: hide rather than nest under Dashboard.) Note the navbar already hides itself on /login and /signup.

## Ordered plan items

- [ ] 1. **FEAT-001 — Interactive hero code window + social proof** (see `task-landing-page-revamp/features/FEAT-001.json`).
      Create `frontend/src/components/home/HeroCodeWindow.jsx` (lazy Monaco wrapper, 4 language tabs, Run simulation, AI hint tooltip) and `frontend/src/components/home/CompanyLogos.jsx` (6 inline SVG logos). Rewire Home.jsx hero right column to use `React.lazy(HeroCodeWindow)` and replace the italic company names with `<CompanyLogos />`; add the stats strip "500+ Curated Problems • 15+ Company Tags • AI Hint Engine" under the company section. Delete the old `codeLines` array.
      Files: `frontend/src/pages/Home.jsx`, `frontend/src/components/home/HeroCodeWindow.jsx`, `frontend/src/components/home/CompanyLogos.jsx`.
      Verify: `cd frontend && npm run build` succeeds; `npm run dev` → landing page shows tabs, Run works, tooltip dismisses, logos render.

- [ ] 2. **FEAT-002 — Bento grid merge + clickable topic pills + URL tag filter** (see FEAT-002.json).
      Depends on FEAT-001 (same Home.jsx). Replace the duplicated "illustration+3 cards" and "3 feature cards" sections in Home.jsx with the single bento grid; convert topic pills to Links with tag params; add `useSearchParams`-based tag filtering + active-filter chip in Problems.jsx.
      Files: `frontend/src/pages/Home.jsx`, `frontend/src/pages/Problems.jsx`.
      Verify: `npm run build` passes; with backend running, `/problems?tag=Array` shows only Array-tagged problems and the clear chip works; clicking "Trees" pill on Home navigates to Tree-tagged problems.

- [ ] 3. **FEAT-003 — Navbar cleanup for logged-out users** (see FEAT-003.json).
      Conditionally render center nav links in Navbar.jsx based on `useAuth().user`.
      Files: `frontend/src/components/Navbar.jsx`.
      Verify: `npm run build` passes; logged-out navbar shows only Problems + Interview + Login/Signup; logged-in shows all 7 links.

All three features are being executed as separate workflow coder steps, sequentially (they share Home.jsx and the one git index).
