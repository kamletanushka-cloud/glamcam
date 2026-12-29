"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { shadeById, removeLook, type Look } from "@/lib/makeup";
import { loadLooks, saveLooks, loadSelection, saveSelection } from "@/lib/store";

export default function LooksPage() {
  const [looks, setLooks] = useState<Look[]>([]);
  const [msg, setMsg] = useState("");

    // localStorage is client-only; load after mount to avoid hydration mismatch
    // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setLooks(loadLooks()); }, []);

  function wear(look: Look) {
    saveSelection({
      ...loadSelection(),
      lipstick: look.lipstick,
      blush: look.blush,
      eyeshadow: look.eyeshadow,
      intensity: look.intensity,
    });
    setMsg("“" + look.name + "” is on — open the Studio to see it.");
  }

  function remove(id: string) {
    const next = removeLook(looks, id);
    setLooks(next);
    saveLooks(next);
  }

  function clearAll() {
    setLooks([]);
    saveLooks([]);
  }

  return (
    <div className="pt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-5xl text-[#171217]">My <span className="italic text-[#e91e63]">looks</span></h1>
          <p className="mt-2 text-[#52525b]">{looks.length} saved look{looks.length === 1 ? "" : "s"} — stored on this device only.</p>
        </div>
        {looks.length > 0 && (
          <button onClick={clearAll} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#c2185b] ring-1 ring-[#e7e5e4]">
            Clear all
          </button>
        )}
      </div>
      {msg && (
        <p className="mt-4 inline-block rounded-full bg-[#171217] px-4 py-2 text-sm font-medium text-[#ffffff]">
          {msg} <Link href="/try-on" className="ml-2 underline">Open Try-On →</Link>
        </p>
      )}
      {looks.length === 0 ? (
        <div className="bg-white ring-1 ring-neutral-200/80 shadow-[0_14px_36px_rgba(120,40,70,0.10)] arch mx-auto mt-10 max-w-md p-10 text-center">
          <p className="font-serif text-3xl text-[#171217]">No looks yet</p>
          <p className="mt-2 text-[#52525b]">Create a combination in the Try-On studio and tap “Save look” — it will live here.</p>
          <Link href="/try-on" className="btn-glam mt-5 bg-[#e91e63] text-white">Open the Try-On studio</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {looks.map((look) => (
            <article key={look.id} className="bg-white ring-1 ring-neutral-200/80 shadow-[0_14px_36px_rgba(120,40,70,0.10)] rounded-[24px] p-5">
              <h2 className="font-serif text-2xl text-[#171217]">{look.name}</h2>
              <p className="text-xs uppercase tracking-widest text-[#a1a1aa]">
                {new Date(look.createdAt).toLocaleDateString()} · intensity {Math.round(look.intensity * 100)}%
              </p>
              <ul className="mt-3 space-y-2">
                {(["lipstick", "blush", "eyeshadow"] as const).map((cat) => {
                  const s = shadeById(look[cat]);
                  return (
                    <li key={cat} className="flex items-center gap-2 text-sm text-[#52525b]">
                      <span className="h-6 w-6 rounded-full ring-1 ring-black/10" style={{ background: s?.hex ?? "#ccc" }} />
                      <span className="capitalize">{cat}:</span>
                      <strong className="text-[#171217]">{s?.name ?? look[cat]}</strong>
                      <span className="text-xs uppercase text-[#a1a1aa]">{s?.finish}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 flex gap-2">
                <button onClick={() => wear(look)} className="btn-glam flex-1 bg-[#e91e63] text-white">Wear it</button>
                <button onClick={() => remove(look.id)} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#c2185b] ring-1 ring-[#e7e5e4]">
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
