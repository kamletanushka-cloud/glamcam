"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/try-on", label: "Try-On" },
  { href: "/shades", label: "Shades" },
  { href: "/match", label: "Match Me" },
  { href: "/looks", label: "My Looks" },
  { href: "/how-it-works", label: "How it works" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-[#fffaf7]/92 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="shrink-0 font-serif text-2xl font-semibold tracking-tight text-neutral-950">
          Glam<span className="italic text-[#e91e63]">Cam</span>
          <span className="ml-2 hidden align-middle font-sans text-[10px] font-bold uppercase tracking-[0.24em] text-neutral-400 md:inline">
            virtual try-on
          </span>
        </Link>
        <nav className="flex gap-1 overflow-x-auto" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}
              className={"whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold transition " +
                (path === l.href ? "bg-black text-white" : "text-neutral-600 hover:bg-pink-50 hover:text-neutral-950")}>
              {l.label}
            </Link>
          ))}
        </nav>
        <Link href="/try-on" className="hidden shrink-0 rounded-full bg-[#e91e63] px-4 py-2 text-sm font-bold text-white sm:block">
          Try it on
        </Link>
      </div>
    </header>
  );
}
