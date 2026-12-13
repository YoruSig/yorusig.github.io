# `yorusig.github.io` — YoruSig Japanese Cinema Portfolio

![YoruSig Neo-Tokyo Cinema Portfolio](assets/og-card.png)

> **Live:** **https://yorusig.github.io** · **Profile:** **https://github.com/YoruSig**
> **Design System:** *Washi by Day, Yoru by Night* — Japanese cinema framing, vermilion *hanko* seals, self-hosted Shippori Mincho typography, 9 selectable WCAG-AA themes, and zero external CDN dependencies.

Built in `YoruSig/yorusig.github.io` as the interactive twin to the **`YoruSig/YoruSig`** GitHub Profile README.

---

## Highlights

- **Japanese Cinema Engine:** Letterbox edges, native scroll-driven anamorphic progress bar, radial 35mm vignette, theme-reactive HTML5 atmosphere canvas (bokeh, petals, soft midnight rain), Shinkai Mount Fuji & Torii hero poster, and ±3° perspective spotlight cards — all respecting `prefers-reduced-motion: reduce` and the header **Pause motion** toggle.
- **Interactive Live Lab (`#lab`):**
  - **01 · Yoru Terminal:** Playable AI-native shell preview with `↑`/`↓` command history, `Tab` autocomplete, inline conceptual regime plots (`yoru plot --regime`), `yoru explain`, `shikigami recall`, `haiku`, `brief`, and live `theme <name>` switching.
  - **02 · GAN Regime Sim:** Interactive `<canvas>` generating 24 conceptual synthetic market trajectories with a 10–90% quantile envelope across *Calm Drift*, *Volatility Cluster*, *Tail Shock*, and *Mean Reversion*.
  - **03 · Shikigami Loop & Memory Graph:** Clickable 4-stage local cognitive loop (`知` → `考` → `記` → `行`) paired with an interactive episodic/semantic/MCP node-link canvas and keyboard-accessible node pills.
- **Daily Kaizen Haiku (`#kaizen-haiku`):** 20 original 5-7-5 Japanese self-improvement haiku (`— Yoru · 改善`) synchronized by UTC day ordinal with `YoruSig/data/haiku.json`, with vertical `writing-mode: vertical-rl` Mincho calligraphy and interactive verse cycling.
- **Opportunities, Edge & Native Modals (`#opportunities`):**
  - 4 audience tracks (**Quant ML**, **PhD Collaborations**, **Yoru & Shikigami Early Access**, **Local-AI Advisory**) opening a GitHub-only **Start a Conversation** composer (`<dialog closedby="any">`) with pre-filled issue links and one-click copy.
  - **`⌘K` Command Palette** for instant navigation, live theme switching, and copy actions.
  - **Recruiter & Research Quick-Brief** modal (3 copyable formats) plus a clean **`@media print`** black-on-white academic/quant dossier.
- **Synced `今 · What I'm Doing Now` Board (`#now-board`):** Mirrors `YoruSig/data/now.json` across both surfaces.

---

## 9 Selectable Colour Themes

Preview any theme directly via `?theme=<name>` (e.g., `https://yorusig.github.io/?theme=sakura`) or switch live via the header hanko picker, `⌘K`, or `theme <name>` in the Live Lab terminal.

| Theme | Mode | Feel |
|---|---|---|
| 夜 **Yoru** *(default)* | dark | Midnight indigo, sakura pink, moonlight cyan |
| 和 **Washi** | light | Warm paper, vermilion hanko, ai indigo |
| 桜 **Sakura** | light | Blossom cream, deep sakura, plum |
| 茶 **Matcha** | light | Green tea, hojicha, warm paper |
| 藍 **Ai-zome** | dark | Indigo dye with white shibori |
| 紅 **Kurenai** | dark | Torii vermilion, black lacquer, gold |
| 藤 **Fuji** | dark | Wisteria purple, dusk orange |
| 墨 **Sumi-e** | light | Pure ink, single vermilion seal |
| 電 **Neon Tokyo** | dark | Magenta and cyan on near-black, kinetic glitch |

---

## Repository Contents

- `.nojekyll` — Serves static HTML/CSS/JS directly on GitHub Pages without Jekyll processing.
- `index.html` — Semantic HTML5 portfolio (`ACT I`–`ACT VII`), Open Graph & Twitter Card metadata, native `<dialog>` modals, and a tiny `<head>` palette-init script to prevent theme flash.
- `styles.css` — Self-contained CSS tokens for all 9 themes, self-hosted Shippori Mincho `@font-face` rules, cinema motion & scroll timelines, responsive mobile layout, `@media print` dossier, `prefers-reduced-motion`, and `forced-colors` support.
- `script.js` — Dependency-free progressive JavaScript powering the theme picker, atmosphere canvas, Live Lab 2.0 (terminal, GAN canvas, cognitive memory graph), UTC-synced Kaizen haiku, `⌘K` palette, Inquiry Composer, and Quick-Brief modal.
- `assets/` — Local SVGs (`favicon.svg`, `hanko-seal.svg`, `motif-terminal.svg`, `motif-charm.svg`, `seigaiha-wave.svg`, `seigaiha-tile.svg`, `brush-stroke.svg`), `og-card.png` (`1200×630` social share card), and `assets/fonts/` (subset Shippori Mincho 400/700 WOFF2 + SIL `OFL.txt`).

---

## Local Preview

Serve the repository locally with Python's built-in HTTP server:

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Then open **`http://localhost:8080`** to preview all 9 themes, Live Lab interactions, `⌘K` palette, and print layout (`⌘P` / `Ctrl+P`).

---

## Dual-Repo Architecture (`YoruSig` ↔ `yorusig.github.io`)

| Surface | Profile README (`YoruSig/YoruSig`) | Portfolio Site (`YoruSig/yorusig.github.io`) |
|---|---|---|
| **Rendering** | GitHub-safe Markdown + 60 paired light/dark cinema SVGs (`Sakura` / `Yoru`) + daily living Kaizen Haiku & Sakura Snake | Full semantic HTML5, CSS custom properties, 9 themes, HTML5 `<canvas>`, native `<dialog>` & progressive JS |
| **Shared Identity** | Synchronized copy, Act structure, `今` Now board, and UTC-day-matched 20-verse Kaizen haiku | Interactive Live Lab 2.0, Inquiry Composer, Quick-Brief & printable dossier |
