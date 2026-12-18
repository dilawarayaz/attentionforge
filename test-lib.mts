import { attention, tokenize, softmax, strongestLinks, PRESETS } from "./lib/attention.ts";
let pass = 0, fail = 0;
const ok = (c: boolean, m: string) => { if (c) pass++; else { fail++; console.log("FAIL", m); } };
ok(tokenize("Hello, world!").join("|") === "Hello|,|world|!", "tokenize");
ok(Math.abs(softmax([1,2,3]).reduce((a,b)=>a+b,0)-1) < 1e-9, "softmax sums 1");
for (const head of ["positional","syntactic","semantic","longrange"] as const) {
  const r = attention(PRESETS[0], head, 3, 1);
  ok(r.tokens.length === 12, head+" tokens "+r.tokens.length);
  ok(r.matrix.every(row => Math.abs(row.reduce((a,b)=>a+b,0)-1) < 1e-9), head+" rows sum 1");
  ok(r.matrix.every(row => row.every(w => w >= 0 && w <= 1)), head+" weights in range");
  ok(r.entropy.every(e => e >= 0), head+" entropy >=0");
}
// pronoun "it" (index 8? tokens: The animal did not cross the street because it was too tired = it at 8) syntactic top non-self should be a content word
const r = attention(PRESETS[0], "syntactic", 3, 1);
const itIdx = r.tokens.indexOf("it");
const top = r.matrix[itIdx].map((w,j)=>({w,j})).filter(x=>x.j!==itIdx).sort((a,b)=>b.w-a.w)[0];
console.log("it ->", r.tokens[top.j], Math.round(top.w*100)+"%", "| strongest:", strongestLinks(r,3).map(l=>`${l.from}->${l.to} ${Math.round(l.weight*100)}%`).join(", "));
// temperature: low temp => lower entropy than high temp
const lo = attention(PRESETS[0],"semantic",3,0.3), hi = attention(PRESETS[0],"semantic",3,2.5);
ok(lo.entropy[0] < hi.entropy[0], "temperature sharpens");
ok(attention("", "semantic", 1, 1).tokens.length === 0, "empty safe");
ok(tokenize(Array(40).fill("word").join(" ")).length === 24, "cap 24");
console.log(`${pass}/${pass+fail} pass`);
if (fail) process.exit(1);
