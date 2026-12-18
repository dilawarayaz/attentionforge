"use client";
import { useMemo, useState } from "react";
import { attention, strongestLinks, HEADS, PRESETS, type HeadKind } from "../lib/attention";

export default function Home() {
  const [text, setText] = useState(PRESETS[0]);
  const [head, setHead] = useState<HeadKind>("syntactic");
  const [layer, setLayer] = useState(3);
  const [temp, setTemp] = useState(1);
  const [sel, setSel] = useState(9);
  const [copied, setCopied] = useState("");

  const r = useMemo(() => attention(text, head, layer, temp), [text, head, layer, temp]);
  const links = useMemo(() => strongestLinks(r), [r]);
  const selIdx = Math.min(sel, Math.max(0, r.tokens.length - 1));
  const row = r.matrix[selIdx] || [];
  const ranked = row.map((w, j) => ({ w, j })).sort((a, b) => b.w - a.w);
  const avgEntropy = r.entropy.length ? r.entropy.reduce((a, b) => a + b, 0) / r.entropy.length : 0;

  function copy(kind: string) {
    const payload = kind === "json"
      ? JSON.stringify({ text, head, layer, temperature: temp, tokens: r.tokens, attention: r.matrix.map((x) => x.map((v) => +v.toFixed(4))) }, null, 2)
      : `AttentionForge — ${HEADS.find((h) => h.id === head)?.name}, layer ${layer}\n"${text}"\nStrongest links: ${links.map((l) => `${l.from} → ${l.to} (${Math.round(l.weight * 100)}%)`).join(", ")}`;
    navigator.clipboard?.writeText(payload).then(() => { setCopied(kind); setTimeout(() => setCopied(""), 1600); });
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-[0.25em] text-fuchsia-300">AttentionForge · Tool #52</p>
      <h1 className="mt-3 text-4xl font-black leading-tight sm:text-6xl">See what a transformer <span className="text-fuchsia-300">pays attention to.</span></h1>
      <p className="mt-4 max-w-3xl text-lg text-slate-300">Type any sentence. Four attention heads light up who is looking at whom — with the real scaled dot-product softmax math, live in your browser. No API keys, nothing uploaded.</p>

      <div className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-5">
        <label className="text-sm font-semibold text-slate-300">Your sentence (max 24 tokens)</label>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2}
          className="mt-2 w-full rounded-2xl border border-white/10 bg-black/40 p-4 text-lg outline-none focus:border-fuchsia-400" />
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((p, i) => (
            <button key={i} onClick={() => { setText(p); setSel(9); }} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:border-fuchsia-400 hover:text-white">
              {i === 0 ? "🐾 The animal & “it”" : i === 1 ? "🏆 Trophy or suitcase?" : i === 2 ? "📖 Who read it?" : i === 3 ? "🧠 Attention is all you need" : "🐛 The missed bug"}
            </button>
          ))}
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {HEADS.map((h) => (
            <button key={h.id} onClick={() => setHead(h.id)} className={`rounded-2xl border p-3 text-left ${head === h.id ? "border-fuchsia-400 bg-fuchsia-500/15" : "border-white/10 bg-black/30 hover:border-white/30"}`}>
              <span className="font-bold">{h.name}</span><span className="mt-1 block text-xs text-slate-400">{h.blurb}</span>
            </button>
          ))}
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <label className="text-sm">Layer <b className="text-fuchsia-300">{layer}</b> — deeper layers mix in whole-sentence context
            <input type="range" min={1} max={12} value={layer} onChange={(e) => setLayer(+e.target.value)} className="mt-2 w-full accent-fuchsia-400" /></label>
          <label className="text-sm">Temperature <b className="text-fuchsia-300">{temp.toFixed(1)}</b> — low = sharp focus, high = spread out
            <input type="range" min={0.3} max={2.5} step={0.1} value={temp} onChange={(e) => setTemp(+e.target.value)} className="mt-2 w-full accent-fuchsia-400" /></label>
        </div>
      </div>

      {r.tokens.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-amber-200">Type a sentence above to see attention light up.</p>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-5">
          <section className="rounded-3xl border border-white/10 bg-white/5 p-5 lg:col-span-3">
            <h2 className="font-bold">Attention heatmap <span className="font-normal text-slate-400">— row = word asking, column = word it looks at. Click a row.</span></h2>
            <div className="mt-4 overflow-x-auto">
              <table className="border-separate" style={{ borderSpacing: 3 }}>
                <thead><tr><th /><>{r.tokens.map((t, j) => <th key={j} className="max-w-[52px] truncate px-1 text-[10px] font-medium text-slate-400" title={t}>{t}</th>)}</></tr></thead>
                <tbody>
                  {r.matrix.map((rw, i) => (
                    <tr key={i} onClick={() => setSel(i)} className="cursor-pointer">
                      <td className={`whitespace-nowrap pr-2 text-right text-xs font-semibold ${i === selIdx ? "text-fuchsia-300" : "text-slate-300"}`}>{r.tokens[i]}</td>
                      {rw.map((w, j) => (
                        <td key={j} title={`${r.tokens[i]} → ${r.tokens[j]}: ${Math.round(w * 100)}%`}
                          className="h-9 min-w-[38px] rounded-md text-center text-[10px] font-bold"
                          style={{ background: `rgba(217,70,239,${0.06 + w * 0.94})`, color: w > 0.35 ? "#fff" : "#cbd5e1", outline: i === selIdx ? "1px solid rgba(240,171,252,.7)" : "none" }}>
                          {w >= 0.08 ? Math.round(w * 100) : ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-slate-400">Every row sums to 100% — that is softmax(QK<sup>T</sup>/√d) doing its job. Average attention entropy: <b className="text-slate-200">{avgEntropy.toFixed(2)} bits</b> {avgEntropy < 1.5 ? "(very focused)" : avgEntropy < 2.8 ? "(balanced)" : "(spread wide)"}.</p>
          </section>

          <aside className="space-y-6 lg:col-span-2">
            <section className="rounded-3xl border border-fuchsia-400/30 bg-fuchsia-500/10 p-5">
              <h2 className="font-bold">“{r.tokens[selIdx]}” is looking at…</h2>
              <div className="mt-4 space-y-2">
                {ranked.slice(0, 6).map(({ w, j }) => (
                  <div key={j}>
                    <div className="flex justify-between text-sm"><span>{r.tokens[j]}{j === selIdx ? " (itself)" : ""}</span><b>{Math.round(w * 100)}%</b></div>
                    <div className="mt-1 h-2.5 rounded-full bg-black/40"><div className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-cyan-400" style={{ width: `${Math.max(2, w * 100)}%` }} /></div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-sm text-slate-300">Try the pronoun trick: in “the animal … because <b>it</b> was tired”, click <b>it</b> on the Syntactic head and watch it reach back for its noun.</p>
            </section>
            <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <h2 className="font-bold">Strongest links in this sentence</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {links.map((l, i) => <li key={i} className="flex justify-between"><span>{l.from} <span className="text-fuchsia-300">→</span> {l.to}</span><b>{Math.round(l.weight * 100)}%</b></li>)}
              </ul>
              <div className="mt-5 flex gap-2">
                <button onClick={() => copy("text")} className="rounded-xl bg-fuchsia-600 px-4 py-2 text-sm font-bold hover:bg-fuchsia-500">{copied === "text" ? "Copied ✓" : "Copy summary"}</button>
                <button onClick={() => copy("json")} className="rounded-xl border border-white/20 px-4 py-2 text-sm font-bold hover:border-fuchsia-400">{copied === "json" ? "Copied ✓" : "Copy matrix JSON"}</button>
              </div>
            </section>
          </aside>
        </div>
      )}

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        {[["The math is real", "Scaled dot-product attention: softmax(QKᵀ/√d ÷ temperature). Rows always sum to 1 — check it in the JSON export."],
          ["Honest simulation", "Embeddings are deterministic seeds from each word, not trained GPT weights. It teaches the mechanism, not a specific model."],
          ["Why it matters", "This one mechanism powers ChatGPT, Claude and every modern LLM. Multi-head attention = many of these views at once."]]
          .map(([t, b]) => <div key={t} className="rounded-3xl border border-white/10 bg-white/5 p-5"><h3 className="font-bold">{t}</h3><p className="mt-2 text-sm text-slate-400">{b}</p></div>)}
      </section>
      <footer className="mt-10 border-t border-white/10 pt-5 text-sm text-slate-500">AttentionForge — built in public by Dilawar Ayaz with Next.js, TypeScript & Tailwind CSS. 100% client-side.</footer>
    </main>
  );
}
