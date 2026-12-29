import Link from "next/link";
import { SHADES, shadesIn } from "@/lib/makeup";

export default function Home() {
  const featured = ["scarlet", "rosewood", "cherry-cola", "terracotta", "berry-stain", "chai-nude"]
    .map((id) => SHADES.find((s) => s.id === id)!)
    .filter(Boolean);
  return (
    <div className="pt-10">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-[#e91e63]">Virtual makeup try-on</p>
          <h1 className="mt-3 font-serif text-6xl leading-[0.98] text-neutral-950 sm:text-7xl">
            Try it on<br />
            <span className="italic text-[#e91e63]">before</span> you<br />
            buy it.
          </h1>
          <p className="mt-5 max-w-md text-lg text-neutral-600">
            Lipstick, blush, eyeshadow, liner and a foundation glow — feathered, blended and
            skin-aware, tracked live to your face. Private by design: nothing leaves your phone.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/try-on" className="btn-glam bg-black px-7 py-3.5 text-white">📷 Open the studio</Link>
            <Link href="/match" className="btn-glam bg-white px-7 py-3.5 text-neutral-900 ring-1 ring-neutral-300">Find my shade →</Link>
          </div>
          <dl className="mt-10 flex gap-8">
            {[["24+", "shades"], ["478", "face landmarks"], ["0", "uploads, ever"]].map(([n, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd className="font-serif text-4xl text-neutral-950">{n}</dd>
                <dd className="text-xs font-bold uppercase tracking-[0.18em] text-neutral-400">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <div className="arch overflow-hidden bg-gradient-to-b from-[#f7e8e2] via-[#f3d9d7] to-[#e9c8cf] shadow-[0_30px_70px_rgba(120,40,70,0.28)] ring-1 ring-black/10">
            <div className="flex aspect-[4/5] flex-col items-center justify-end p-6">
              <div className="mb-auto mt-10 text-center">
                <p className="font-serif text-3xl italic text-neutral-900">the new</p>
                <p className="font-serif text-5xl text-neutral-950">GlamCam</p>
                <p className="mt-2 text-xs font-bold uppercase tracking-[0.3em] text-[#c2185b]">feathered · blended · flattering</p>
              </div>
              <div className="flex items-end gap-2">
                {featured.map((s, i) => (
                  <span key={s.id} title={s.name}
                    className="swatch block w-11 ring-1 ring-black/15"
                    style={{ height: 92 + (i % 3) * 22, background: "linear-gradient(160deg," + s.hex + "," + s.hex + " 60%,rgba(0,0,0,0.35))" }} />
                ))}
              </div>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">Scarlet · Rosewood · Cherry Cola · Terracotta…</p>
            </div>
          </div>
          <span className="absolute -right-2 top-8 rotate-6 rounded-full bg-[#e91e63] px-4 py-1.5 text-sm font-bold text-white shadow-lg">live AR</span>
        </div>
      </section>

      <section className="mt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-serif text-4xl text-neutral-950">Shop the <span className="italic text-[#e91e63]">shade wall</span></h2>
          <Link href="/shades" className="font-semibold text-[#c2185b] underline">All {SHADES.length} shades →</Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {shadesIn("lipstick").slice(0, 6).map((s) => (
            <Link key={s.id} href="/try-on" className="group rounded-[24px] bg-white p-4 ring-1 ring-neutral-200/80 transition hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(120,40,70,0.16)]">
              <span className="swatch block h-24 w-full ring-1 ring-black/10" style={{ background: s.hex }} />
              <span className="mt-3 block font-serif text-lg text-neutral-950">{s.name}</span>
              <span className="block text-sm text-neutral-500">{s.vibe}</span>
              <span className="mt-2 inline-block rounded-full bg-pink-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#c2185b]">{s.finish}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-20 grid gap-4 sm:grid-cols-3">
        {[
          ["Feathered, not painted", "Every product is blurred at the edges and composited in soft-light + multiply, so your skin texture shows through like real makeup."],
          ["Skin-aware colour", "Opacity adapts to your skin tone and each shade's depth — pale pinks still show, deep wines never look like stickers."],
          ["Steady as you move", "Landmarks are temporally smoothed and mapped through exact cover-fit maths. No jitter, no offset, no floating lipstick."],
        ].map(([t, b]) => (
          <article key={t} className="rounded-[24px] bg-neutral-950 p-6 text-white">
            <h3 className="font-serif text-2xl">{t}</h3>
            <p className="mt-2 leading-relaxed text-neutral-300">{b}</p>
          </article>
        ))}
      </section>

      <section className="mt-20 rounded-[32px] bg-gradient-to-r from-[#e91e63] to-[#9c27b0] p-8 text-center text-white sm:p-12">
        <h2 className="font-serif text-4xl sm:text-5xl">Your next signature shade is <span className="italic">one tap away.</span></h2>
        <Link href="/try-on" className="btn-glam mt-6 bg-white px-8 py-3.5 text-neutral-950">Try it on now</Link>
      </section>
    </div>
  );
}
