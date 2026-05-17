# Reader Coach · 跟读侠

A lightweight English-reading-aloud trainer. Paste any English article and
the page will:

1. **Segment** the text into "one-breath" chunks (8–22 words each).
2. **Color-code** every word above CET-4 across five difficulty tiers
   (CET-4 / CET-6 / 考研 / 雅思托福 / GRE) and show 中文释义 on hover.
3. **Read it aloud** segment by segment, with [重读本段] / [继续整篇]
   buttons surfacing at each segment tail. Highlight any sentence to
   re-speak just that selection.

No registration, no login, no backend — the prototype runs entirely in the
browser using the built-in Web Speech API.

## What's in this repo

| File | What it is |
|---|---|
| `Landing.html` | Marketing landing page — hero, how it works, difficulty tiers, features, roadmap |
| `App.html` | The actual web app — paste, parse, color, read aloud |
| `Reader Coach.html` | Design exploration — four visual directions side-by-side on a canvas |
| `landing.css` / `app.css` | Page-specific styles |
| `dictionary.js` | Embedded 150-word, five-tier difficulty dictionary + suffix lemmatizer |
| `reader.js` | Segmenter, tokenizer, leveler, renderer, TTS-backed player |
| `design-canvas.jsx` | Pan/zoom canvas component used by `Reader Coach.html` |
| `versions/` | The four design-direction prototypes (V1–V4) |
| `shared/` | Sample article + shared React hooks used by the design canvas |

## Running it

Open any of the three HTML files directly in a recent Chrome / Edge /
Safari. No build step, no dependencies, no server required.

```sh
# macOS
open App.html
# Or just drag the file onto your browser.
```

For the actual reading experience use **`App.html`**. The other two are
auxiliary:

- **`Landing.html`** introduces the product to a first-time visitor.
- **`Reader Coach.html`** is the original design exploration deck with four
  visual directions on one canvas (drag to reorder, ⛶ to focus any one).

## Roadmap

This is **Phase 0** of the design doc — single-file prototype.
Subsequent phases (per `Reader Coach.html`'s roadmap section):

- **Phase 1 · MVP** — React rewrite, Node backend proxy for ElevenLabs TTS,
  remote dictionary with IndexedDB caching, keyboard shortcuts, mobile
  responsive.
- **Phase 2 · V1** — Accounts, vocabulary book + Anki export, dictation
  mode, word-by-word highlighting.
- **Phase 3** — LLM personalization, pronunciation scoring, community.

## License

Prototype code; license TBD.
