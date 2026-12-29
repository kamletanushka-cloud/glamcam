import type { Metadata, Viewport } from "next";
import { Playfair_Display, Jost } from "next/font/google";
import Nav from "@/components/Nav";
import "./globals.css";

const serif = Playfair_Display({ subsets: ["latin"], variable: "--font-serif" });
const sans = Jost({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "GlamCam — Virtual Makeup Try-On",
  description: "Try lipstick, blush, eyeshadow and liner live on camera — feathered, blended, skin-aware. On-device, private, no uploads.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={serif.variable + " " + sans.variable} style={{ colorScheme: "light" }}>
      <body className="min-h-screen bg-[#fffaf7] font-sans text-neutral-900 antialiased">
        <Nav />
        <main className="mx-auto max-w-6xl px-4 pb-16">{children}</main>
        <footer className="border-t border-neutral-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-sm text-neutral-500">
            <span className="font-serif text-base text-neutral-950">Glam<span className="italic text-[#e91e63]">Cam</span></span>
            <span>Face tracking runs entirely on your device. Your camera feed never leaves your phone.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
