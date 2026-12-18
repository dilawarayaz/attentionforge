# AttentionForge — Transformer Self-Attention Visualizer

Type any sentence and watch transformer-style self-attention light up: who is looking at whom, head by head, layer by layer.

**▶ Live demo:** https://attentionforge-dilawars-projects-825d5766.vercel.app/

## Features
- **4 attention heads** — Positional (neighbours), Syntactic (grammar links, pronouns → nouns), Semantic (similar meaning), Long-range (distant context)
- **Live heatmap** — row = word asking, column = word it looks at; click any row for ranked attention bars
- **Layer control (1–12)** — deeper layers mix in whole-sentence context
- **Temperature control** — sharpen focus or spread attention wide
- **Real math** — scaled dot-product attention, `softmax(QKᵀ/√d ÷ temperature)`; every row sums to 100%
- **Insights** — strongest links, average attention entropy (bits), copyable summary + full matrix JSON export
- **Classic presets** — "the animal … because it was tired", trophy vs suitcase, and more
- 100% client-side, no API keys, nothing uploaded

> Honest note: embeddings are deterministic seeds derived from each word, not trained model weights. AttentionForge teaches the mechanism behind LLMs, not any specific model.

## Tech stack
Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS

## Run locally
```bash
npm install
npm run dev
```
Then open http://localhost:3000

Built in public by [Dilawar Ayaz](https://github.com/dilawarayaz) — Tool #52 of a daily portfolio-tools series.
