// AttentionForge core: deterministic token embeddings + real scaled dot-product
// attention (softmax(QK^T / sqrt(d) / temperature)). Educational simulation —
// embeddings are seeded from the word itself, not trained weights.

export type HeadKind = "positional" | "syntactic" | "semantic" | "longrange";
export const HEADS: { id: HeadKind; name: string; blurb: string }[] = [
  { id: "positional", name: "Head 1 · Positional", blurb: "Looks at neighbours. Local word order matters most here." },
  { id: "syntactic", name: "Head 2 · Syntactic", blurb: "Links grammar: subjects to verbs, pronouns to nouns." },
  { id: "semantic", name: "Head 3 · Semantic", blurb: "Links words with similar meaning, wherever they sit." },
  { id: "longrange", name: "Head 4 · Long-range", blurb: "Reaches across the sentence for distant context." },
];

const STOP = new Set("the a an and or but of to in on at for with is are was were be been it its this that these those i you he she we they my your his her our their as by from".split(" "));
const PRONOUN = new Set("it its he she they him her them his hers their this that".split(" "));
const VERB_HINT = /(ed|ing|es|s)$/;

export function tokenize(text: string): string[] {
  return (text.match(/[A-Za-z0-9']+|[^\sA-Za-z0-9']/g) || []).slice(0, 24);
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed: number) {
  let a = seed || 1;
  return () => { a ^= a << 13; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967295; };
}

/** Deterministic pseudo-embedding: similar words (shared prefix / length) land closer. */
export function embed(word: string, dim = 16): number[] {
  const w = word.toLowerCase();
  const r = rng(hash(w));
  const v: number[] = [];
  for (let i = 0; i < dim; i++) {
    let x = r() * 2 - 1;
    if (i < 4 && w.length > i) x += (w.charCodeAt(i) % 13) / 13 - 0.5; // shared-prefix signal
    if (i === 4) x += STOP.has(w) ? 0.9 : -0.4;
    if (i === 5) x += PRONOUN.has(w) ? 0.9 : -0.2;
    if (i === 6) x += VERB_HINT.test(w) && !STOP.has(w) ? 0.6 : -0.2;
    v.push(x);
  }
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / n);
}

export function softmax(xs: number[]): number[] {
  const m = Math.max(...xs);
  const ex = xs.map((x) => Math.exp(x - m));
  const s = ex.reduce((a, b) => a + b, 0) || 1;
  return ex.map((x) => x / s);
}

export interface AttnResult { tokens: string[]; matrix: number[][]; entropy: number[]; }

export function attention(text: string, head: HeadKind, layer: number, temperature: number): AttnResult {
  const tokens = tokenize(text);
  const n = tokens.length;
  if (!n) return { tokens, matrix: [], entropy: [] };
  const emb = tokens.map((t) => embed(t));
  const dim = emb[0].length;
  // Layer deepens context: mix each embedding with the sentence mean.
  const mean = Array.from({ length: dim }, (_, d) => emb.reduce((s, e) => s + e[d], 0) / n);
  const mix = (layer - 1) * 0.12;
  const ctx = emb.map((e) => e.map((x, d) => x * (1 - mix) + mean[d] * mix));
  const matrix: number[][] = [];
  for (let i = 0; i < n; i++) {
    const scores: number[] = [];
    for (let j = 0; j < n; j++) {
      let dot = 0;
      for (let d = 0; d < dim; d++) dot += ctx[i][d] * ctx[j][d];
      let s = dot / Math.sqrt(dim) * 14;
      const dist = Math.abs(i - j);
      const wi = tokens[i].toLowerCase(), wj = tokens[j].toLowerCase();
      if (head === "positional") s += 2.6 * Math.exp(-dist / 1.4);
      if (head === "longrange") s += dist > 3 ? 0.9 : -0.5 * Math.exp(-dist);
      if (head === "syntactic") {
        if (PRONOUN.has(wi) && !STOP.has(wj)) s += 2.2;
        if (VERB_HINT.test(wi) && !STOP.has(wj) && j < i) s += 0.8;
        if (STOP.has(wj)) s -= 0.7;
      }
      if (head === "semantic") { s += dot * 4.5; if (STOP.has(wj)) s -= 0.9; }
      if (i === j) s += 0.35;
      scores.push(s / Math.max(0.2, temperature));
    }
    matrix.push(softmax(scores));
  }
  const entropy = matrix.map((row) => -row.reduce((s, p) => s + (p > 0 ? p * Math.log2(p) : 0), 0));
  return { tokens, matrix, entropy };
}

export function strongestLinks(r: AttnResult, top = 5): { from: string; to: string; weight: number }[] {
  const out: { from: string; to: string; weight: number }[] = [];
  r.matrix.forEach((row, i) => row.forEach((w, j) => { if (i !== j) out.push({ from: r.tokens[i], to: r.tokens[j], weight: w }); }));
  return out.sort((a, b) => b.weight - a.weight).slice(0, top);
}

export const PRESETS = [
  "The animal did not cross the street because it was too tired",
  "The trophy does not fit in the suitcase because it is too big",
  "She gave the book to Mary because she had already read it",
  "Attention is all you need to understand language deeply",
  "The developer fixed the bug that the tests had missed yesterday",
];
