# `yorusig.github.io` — Personal Portfolio (GitHub Pages)

> **Design System:** *Washi by Day, Yoru by Night* — a cohesive Japanese-inspired developer portfolio blending Zen/washi whitespace and vermilion *hanko* seals in Light Mode with *Yoru* midnight indigo, crescent moon, drifting sakura petals, ukiyo-e linework, and restrained Tokyo neon accents in Dark Mode.

This repository holds the source for **`https://yorusig.github.io`**, built to pair seamlessly with the **`YoruSig/YoruSig`** GitHub Profile README (`../YoruSig/README.md`).

> **Status:** Live at **https://yorusig.github.io** for **Yoru (`YoruSig`) — Quant ML Researcher**. All personal content in `index.html` is filled in. Contact is GitHub-only by design.

---

## Contents

- `.nojekyll` — Tells GitHub Pages to serve static files directly without Jekyll processing.
- `index.html` — Semantic HTML5 portfolio (`Hero`, `序` Overview, `創` Projects, `技` Stack, `歴` Journey, `縁` Connect) with a tiny synchronous `<head>` theme-init script to prevent flash of un-themed content (FOUC).
- `styles.css` — 100% self-contained CSS: 9 `[data-palette]` colour themes built on shared design tokens, self-hosted Shippori Mincho headings, washi grain / seigaiha / ink-brush textures, scroll-driven reveals and parallax (`@supports` progressive enhancement), responsive layout, `@media (prefers-reduced-motion: reduce)`, and Forced Colors Mode support. Zero external font or CDN requests.
- `script.js` — Progressive, dependency-free JavaScript: the theme picker (Popover API with fallback, saved in `localStorage` inside `try/catch`, synced across tabs), headline typing effect, IntersectionObserver reveal fallback, ambient motion Pause/Play control, mobile menu navigation, and scrollspy.
- `assets/` — Local SVGs (`favicon.svg`, `hanko-seal.svg`, `seigaiha-wave.svg`, `seigaiha-tile.svg`, `brush-stroke.svg`, `yoru-moon.svg`) and `assets/fonts/` (Shippori Mincho 400/700 subset WOFF2 files plus `OFL.txt`).

---

## Colour Themes

Open the hanko-seal button in the header to pick a theme. The choice is saved on the device and applied before first paint, so there is no flash. Every theme passes WCAG AA text contrast, checked by `tests/test_theme_palettes.py`.

| Theme | Mode | Feel |
|---|---|---|
| 夜 Yoru (default) | dark | Midnight indigo, sakura pink, moonlight cyan |
| 和 Washi | light | Paper, vermilion hanko, ai indigo |
| 桜 Sakura | light | Blossom cream, deep sakura, plum |
| 茶 Matcha | light | Green tea, hojicha, warm paper |
| 藍 Ai-zome | dark | Indigo dye with white shibori |
| 紅 Kurenai | dark | Torii vermilion, black lacquer, gold |
| 藤 Fuji | dark | Wisteria purple, dusk orange |
| 墨 Sumi-e | light | Pure ink, single red seal |
| 電 Neon Tokyo | dark | Magenta and cyan on near-black, strong glitch |

Preview any theme with a link like `https://yorusig.github.io/?theme=neon`.

**Adding a theme:**
1. Add a `:root[data-palette="name"] { … }` block in `styles.css` that overrides the colour tokens.
2. Add a `[data-swatch="name"]` swatch rule next to the others.
3. Add a radio `<label class="swatch" data-swatch="name">` to the picker in `index.html`.
4. Add the name and mode to the `modes` map in the `<head>` script and to `PALETTES` in `script.js`.
5. Run the tests: they fail if any of these pieces are missing or the contrast is too low.

**Motion:** typing headline, glitch on "YoruSig" (subtle in dark themes, strong in Neon, off in light themes), scroll reveals, brush-stroke draw-in, and moon/petal parallax. All of it stops for `prefers-reduced-motion: reduce` and with the **Pause motion** button.

**Fonts:** headings use [Shippori Mincho](https://github.com/google/fonts/tree/main/ofl/shipporimincho) (SIL Open Font License 1.1, see `assets/fonts/OFL.txt`), subset to the characters used on the page. If you add new Japanese characters to the headings, re-subset with `pyftsubset` (from fonttools).

---

## 1. Local Preview

Serve the directory over HTTP using Python 3's built-in web server (from inside your local `yorusig.github.io` folder):

```bash
cd "$HOME/<your-workspace>/yorusig.github.io"
python3 -m http.server 8080
```

Then open **`http://localhost:8080`** in your browser and verify:

1. Light mode (*Zen / Washi*) and Dark mode (*Yoru Night + Sakura*) via both your OS appearance setting and the header theme toggle button.
2. Mobile and desktop layouts (e.g., `375px` and `1280px` viewports) with zero horizontal overflow.
3. Keyboard navigation (`Tab`, `Shift+Tab`, `Enter`, `Escape`) and reduced-motion behavior.

---

## 2. Customizing Identity & Placeholders

### A. Case-Sensitive Username Swap (`YoruSig` & `yorusig.github.io`)

GitHub usernames are mixed-case in profile links while GitHub Pages user-site repositories and domains are lowercase. Replace **both** forms case-sensitively if your handle differs:

1. **Mixed-case handle (`YoruSig` → `<YourHandle>`)** across:
   - `index.html` (headings, meta description, `<title>`, `https://github.com/YoruSig` links, `YoruSig` brand label)
   - `README.md`
2. **Lowercase Pages domain (`yorusig.github.io` → `<yourhandle>.github.io`)** across:
   - `index.html` (`https://yorusig.github.io` links, project demo URLs, and disclosure note)
   - `README.md`
   - Also rename this folder locally to `<yourhandle>.github.io` and create the matching GitHub repository `<YourHandle>/<yourhandle>.github.io`.

> Keep your paired Profile README repository (`../YoruSig/README.md` and `../YoruSig/assets/*.svg`) in sync with the same handle swap.

### B. Personal Content (filled in)

The original template used `[YOUR_...]` / `YOUR_...` tokens (e.g. `[YOUR_ROLE_OR_HEADLINE]`, `YOUR_PROJECT_1_REPO`). They have all been replaced in `index.html`. To update content later, edit these sections directly:

- **Hero:** headline (`Quant ML Researcher`), pitch, availability pill, Identity / Focus.
- **`#projects` (In the Workshop):** four "In progress / Coming soon" research cards. When a project goes public, add a `<div class="project-links">` with its repo link.
- **`#stack`:** Languages / ML &amp; Quant / AI Agents tag lists.
- **`#journey` (Focus Areas):** Signals / Models / Agents cards.
- **`#connect`:** GitHub-only links.

---

## 3. Design Parity with `YoruSig/README.md`

Both deliverables share the same **Washi by Day, Yoru by Night** palette and section structure (`序`, `創`, `技`, `歴`, `縁`):

| Surface | Profile README (`YoruSig/YoruSig`) | GitHub Pages (`yorusig.github.io`) |
|---|---|---|
| **Styling Engine** | GitHub SanitizationFilter (strips `<style>`, `<link>`, `<script>`, inline `style=`); relies on GFM, permitted HTML attributes, and paired `assets/*-light.svg` / `*-dark.svg` via `<picture>` | Full CSS custom properties, `@media`, `@keyframes`, `writing-mode: vertical-rl`, and interactive JavaScript |
| **Theme Switching** | Automatic via `<picture>` + `<source media="(prefers-color-scheme: dark)">`: **Sakura** in light mode, **Yoru** in dark mode | **9-theme picker** in the header (Yoru default), saved in `localStorage`; `?theme=<name>` previews a theme without saving |
| **Funnel Role** | Concise GitHub landing card linking visitors to `https://yorusig.github.io` | Full interactive portfolio linking back to `https://github.com/YoruSig` and `https://github.com/YoruSig/YoruSig` |

---

## 4. Deploying to GitHub Pages (`YoruSig/yorusig.github.io`)

Nothing is pushed automatically. When your customization is complete:

1. **Create the public repository** on GitHub named **`yorusig.github.io`** under the **`YoruSig`** account (matching `<yourhandle>.github.io`).
2. **Initialize and push from your local directory:**

   ```bash
   cd "$HOME/<your-workspace>/yorusig.github.io"
   git init -b main
   git add .nojekyll index.html styles.css script.js assets README.md
   git commit -m "feat: add Japanese-style portfolio site for YoruSig"
   git remote add origin https://github.com/YoruSig/yorusig.github.io.git
   git push -u origin main
   ```

3. **Enable GitHub Pages** in the repository's **Settings → Pages**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` / `/ (root)`
4. After GitHub finishes publishing (typically 1–2 minutes), visit **`https://yorusig.github.io`** and verify both Light and Dark themes.
