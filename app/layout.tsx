import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "AttentionForge — Transformer Self-Attention Visualizer",
  description: "Type any sentence and watch transformer self-attention light up: 4 attention heads, layer and temperature controls, live softmax heatmap. Free, in your browser, no sign-up.",
  keywords: ["transformer", "self-attention", "attention visualizer", "LLM explained", "multi-head attention"],
  openGraph: { title: "AttentionForge — See what a transformer pays attention to", description: "Four attention heads, a live heatmap, and the pronoun trick — self-attention you can poke.", type: "website" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="bg-[#0a0714] text-slate-100 antialiased">{children}</body></html>);
}
