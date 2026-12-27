"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Studio" },
  { href: "/shades", label: "Shades" },
  { href: "/looks", label: "My Looks" },
  { href: "/how-it-works", label: "How it works" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-[#e8cdd2] bg-[#fff8f4]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="font-serif text-2xl font-semibold tracking-tight text-[#5b2432]">
          Glam<span className="italic text-[#c4567a]">Cam</span>
          <span className="ml-2 hidden align-middle font-sans text-[10px] font-bold uppercase tracking-[0.22em] text-[#b98a5e] sm:inline">
            AR makeup studio
          </span>
        </Link>
        <nav className="flex gap-1 overflow-x-auto">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={
                "whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition " +
                (path === l.href
                  ? "bg-[#5b2432] text-[#fff3ec]"
                  : "text-[#7a4353] hover:bg-[#f7e3e0]")
              }
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
