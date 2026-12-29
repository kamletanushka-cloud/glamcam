"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { shadesIn, type Category } from "@/lib/makeup";
import { loadSelection, saveSelection } from "@/lib/store";

export default function ShadesPage() {
  const [applied, setApplied] = useState("");
  const [current, setCurrent] = useState<Record<string, string>>({});

  useEffect(() => {
    // localStorage is client-only; load after mount to avoid hydration mismatch
    const s = loadSelection();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only localStorage, post-hydration
    setCurrent({ lipstick: s.lipstick, blush: s.blush, eyeshadow: s.eyeshadow });
  }, []);

  function apply(category: Category, id: string, name: string) {
    const s = loadSelection();
    saveSelection({ ...s, [category]: id });
    setCurrent((c) => ({ ...c, [category]: id }));
    setApplied(name + " applied — head to the Try-On studio to see it on 💄");
  }

  return (
    <div className="pt-8">
      <h1 className="font-serif text-5xl text-[#171217]">The shade <span className="italic text-[#e91e63]">library</span></h1>
      <p className="mt-2 max-w-2xl text-[#52525b]">
        Twenty-four shades across lipstick, blush and eyeshadow, each with a finish —
        matte is opaque, satin glows, gloss shines sheer. Tap any shade to apply it in the Try-On studio.
      </p>
      {applied && (
        <p className="mt-4 inline-block rounded-full bg-[#171217] px-4 py-2 text-sm font-medium text-[#ffffff]">
          {applied} <Link href="/try-on" className="ml-2 underline">Open Try-On →</Link>
        </p>
      )}
      {(["lipstick", "blush", "eyeshadow"] as Category[]).map((cat) => (
        <section key={cat} className="mt-10">
          <h2 className="font-serif text-3xl capitalize text-[#171217]">{cat}</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {shadesIn(cat).map((s) => (
              <button
                key={s.id}
                onClick={() => apply(cat, s.id, s.name)}
                className={"bg-white ring-1 ring-neutral-200/80 shadow-[0_14px_36px_rgba(120,40,70,0.10)] rounded-[24px] p-4 text-left transition active:scale-[0.98] " +
                  (current[cat] === s.id ? "ring-[3px] ring-[#e91e63]" : "")}
              >
                <span className="swatch block h-24 w-full" style={{ background: s.hex }} />
                <span className="mt-3 block font-serif text-xl text-[#171217]">{s.name}</span>
                <span className="block text-sm text-[#52525b]">{s.vibe}</span>
                <span className="mt-2 flex flex-wrap gap-1">
                  <span className="rounded-full bg-[#fdf2f8] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#c2185b]">{s.finish}</span>
                  <span className="rounded-full bg-[#fff7ed] px-2 py-0.5 text-[11px] text-[#8a5a68]">{s.undertones.join(" · ")}</span>
                  <span className="rounded-full bg-[#fff7ed] px-2 py-0.5 text-[11px] text-[#8a5a68]">{s.depths.join(" · ")}</span>
                </span>
                {current[cat] === s.id && <span className="mt-2 block text-xs font-bold text-[#e91e63]">✓ Currently wearing</span>}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
