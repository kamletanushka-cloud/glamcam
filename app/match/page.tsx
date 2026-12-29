"use client";
import { useState } from "react";
import Link from "next/link";
import { recommend, undertoneHint, type Category, type Depth, type Undertone } from "@/lib/makeup";
import { loadSelection, saveSelection } from "@/lib/store";

const QUESTIONS = [
  {
    id: "jewellery", q: "Which jewellery flatters you more?",
    options: [
      { label: "Gold — always", undertone: "warm" as Undertone },
      { label: "Silver — always", undertone: "cool" as Undertone },
      { label: "Both look good", undertone: "neutral" as Undertone },
    ],
  },
  {
    id: "veins", q: "Look at your wrist veins in daylight. They look…",
    options: [
      { label: "Green / olive", undertone: "warm" as Undertone },
      { label: "Blue / purple", undertone: "cool" as Undertone },
      { label: "Hard to tell", undertone: "neutral" as Undertone },
    ],
  },
  {
    id: "sun", q: "In the sun, your skin usually…",
    options: [
      { label: "Tans golden", undertone: "warm" as Undertone },
      { label: "Burns pink first", undertone: "cool" as Undertone },
      { label: "A bit of both", undertone: "neutral" as Undertone },
    ],
  },
];

export default function MatchPage() {
  const [answers, setAnswers] = useState<Record<string, Undertone>>({});
  const [depth, setDepth] = useState<Depth | null>(null);
  const [applied, setApplied] = useState("");

  const votes = Object.values(answers);
  const undertone: Undertone | null = votes.length === QUESTIONS.length
    ? (["warm", "cool", "neutral"] as Undertone[]).sort((a, b) => votes.filter((v) => v === b).length - votes.filter((v) => v === a).length)[0]
    : null;
  const done = undertone && depth;

  function applyLook() {
    if (!undertone || !depth) return;
    const pick = (c: Category) => recommend(undertone, depth, c)[0]?.id;
    const sel = loadSelection();
    saveSelection({
      ...sel,
      lipstick: pick("lipstick") ?? sel.lipstick,
      blush: pick("blush") ?? sel.blush,
      eyeshadow: pick("eyeshadow") ?? sel.eyeshadow,
    });
    setApplied("Your matched look is on — open the studio to see it.");
  }

  return (
    <div className="mx-auto max-w-3xl pt-10">
      <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-[#e91e63]">Shade matchmaker</p>
      <h1 className="mt-2 font-serif text-5xl leading-tight text-neutral-950">
        Find shades that <span className="italic text-[#e91e63]">love you back.</span>
      </h1>
      <p className="mt-3 text-neutral-600">Four quick questions. Honest rules, no black box — every shade is tagged with the undertones and depths it flatters.</p>

      {QUESTIONS.map((q, i) => (
        <fieldset key={q.id} className="mt-8 rounded-[24px] bg-white p-6 ring-1 ring-neutral-200/80">
          <legend className="sr-only">{q.q}</legend>
          <p className="font-serif text-2xl text-neutral-950"><span className="italic text-[#e91e63]">0{i + 1}</span> · {q.q}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {q.options.map((o) => (
              <button key={o.label} onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.undertone }))}
                aria-pressed={answers[q.id] === o.undertone}
                className={"rounded-full px-5 py-2.5 font-semibold transition " +
                  (answers[q.id] === o.undertone ? "bg-black text-white" : "bg-neutral-100 text-neutral-600 hover:bg-pink-50")}>
                {o.label}
              </button>
            ))}
          </div>
        </fieldset>
      ))}

      <fieldset className="mt-6 rounded-[24px] bg-white p-6 ring-1 ring-neutral-200/80">
        <legend className="sr-only">Skin depth</legend>
        <p className="font-serif text-2xl text-neutral-950"><span className="italic text-[#e91e63]">04</span> · Your skin depth is closest to…</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {([["fair", "#f6d7bd"], ["medium", "#d99e73"], ["deep", "#8a5638"]] as [Depth, string][]).map(([d, hex]) => (
            <button key={d} onClick={() => setDepth(d)} aria-pressed={depth === d}
              className={"flex items-center gap-2 rounded-full py-2 pl-2 pr-5 font-semibold capitalize transition " +
                (depth === d ? "bg-black text-white" : "bg-neutral-100 text-neutral-600 hover:bg-pink-50")}>
              <span className="h-8 w-8 rounded-full ring-1 ring-black/15" style={{ background: hex }} />
              {d}
            </button>
          ))}
        </div>
      </fieldset>

      {done && (
        <section className="mt-8 rounded-[28px] bg-neutral-950 p-6 text-white sm:p-8" aria-live="polite">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-pink-300">Your match</p>
          <h2 className="mt-1 font-serif text-4xl capitalize">{undertone} undertone · {depth} skin</h2>
          <p className="mt-2 text-neutral-300">{undertoneHint(undertone)}</p>
          {(["lipstick", "blush", "eyeshadow"] as Category[]).map((c) => (
            <div key={c} className="mt-5">
              <h3 className="text-xs font-bold uppercase tracking-[0.22em] text-neutral-400">{c}</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {recommend(undertone, depth, c).slice(0, 4).map((s) => (
                  <span key={s.id} className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 text-sm font-medium">
                    <span className="h-7 w-7 rounded-full ring-1 ring-white/30" style={{ background: s.hex }} />
                    {s.name} <span className="text-xs uppercase text-neutral-400">{s.finish}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div className="mt-7 flex flex-wrap gap-3">
            <button onClick={applyLook} className="btn-glam bg-[#e91e63] px-6 py-3 text-white">Wear my matched look</button>
            <Link href="/try-on" className="btn-glam bg-white px-6 py-3 text-neutral-950">Open the studio →</Link>
          </div>
          {applied && <p className="mt-3 font-semibold text-pink-300">{applied}</p>}
        </section>
      )}
    </div>
  );
}
