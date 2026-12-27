"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { shadesIn, type Category } from "@/lib/makeup";
import { loadSelection, saveSelection } from "@/lib/store";

export default function ShadesPage() {
  const [applied, setApplied] = useState("");
  const [current, setCurrent] = useState<Record<string, string>>({});

  useEffect(() => {
    const s = loadSelection();
    setCurrent({ lipstick: s.lipstick, blush: s.blush, eyeshadow: s.eyeshadow });
  }, []);

  function apply(category: Category, id: string, name: string) {
    const s = loadSelection();
    saveSelection({ ...s, [category]: id });
    setCurrent((c) => ({ ...c, [category]: id }));
    setApplied(name + " applied — head to the Studio to see it on 💄");
  }

  return (
    <div className="pt-8">
      <h1 className="font-serif text-5xl text-[#5b2432]">The shade <span className="italic text-[#c4567a]">library</span></h1>
      <p className="mt-2 max-w-2xl text-[#7a4353]">
        Twenty-four shades across lipstick, blush and eyeshadow, each with a finish —
        matte is opaque, satin glows, gloss shines sheer. Tap any shade to apply it in the Studio.
      </p>
      {applied && (
        <p className="mt-4 inline-block rounded-full bg-[#5b2432] px-4 py-2 text-sm font-medium text-[#fff3ec]">
          {applied} <Link href="/" className="ml-2 underline">Open Studio →</Link>
        </p>
      )}
      {(["lipstick", "blush", "eyeshadow"] as Category[]).map((cat) => (
        <section key={cat} className="mt-10">
          <h2 className="font-serif text-3xl capitalize text-[#5b2432]">{cat}</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {shadesIn(cat).map((s) => (
              <button
                key={s.id}
                onClick={() => apply(cat, s.id, s.name)}
                className={"gloss-card rounded-[24px] p-4 text-left transition active:scale-[0.98] " +
                  (current[cat] === s.id ? "ring-[3px] ring-[#c4567a]" : "")}
              >
                <span className="swatch block h-24 w-full" style={{ background: s.hex }} />
                <span className="mt-3 block font-serif text-xl text-[#5b2432]">{s.name}</span>
                <span className="block text-sm text-[#7a4353]">{s.vibe}</span>
                <span className="mt-2 flex flex-wrap gap-1">
                  <span className="rounded-full bg-[#f7e3e0] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#a04a63]">{s.finish}</span>
                  <span className="rounded-full bg-[#fdf0ea] px-2 py-0.5 text-[11px] text-[#8a5a68]">{s.undertones.join(" · ")}</span>
                  <span className="rounded-full bg-[#fdf0ea] px-2 py-0.5 text-[11px] text-[#8a5a68]">{s.depths.join(" · ")}</span>
                </span>
                {current[cat] === s.id && <span className="mt-2 block text-xs font-bold text-[#c4567a]">✓ Currently wearing</span>}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
