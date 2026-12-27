import type { Metadata, Viewport } from "next";
import { Playfair_Display, Jost } from "next/font/google";
import Nav from "@/components/Nav";
import "./globals.css";

const serif = Playfair_Display({ subsets: ["latin"], variable: "--font-serif" });
const sans = Jost({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "GlamCam — AR makeup studio",
  description: "Try lipstick, blush and eyeshadow live on camera with MediaPipe face tracking. On-device, private, no uploads.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={serif.variable + " " + sans.variable} style={{ colorScheme: "light" }}>
      <body className="min-h-screen bg-[#fff8f4] font-sans text-[#4a2430] antialiased">
        <Nav />
        <main className="mx-auto max-w-6xl px-4 pb-16">{children}</main>
        <footer className="border-t border-[#e8cdd2] bg-[#fff3ec]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-sm text-[#8a5a68]">
            <span className="font-serif text-base text-[#5b2432]">Glam<span className="italic text-[#c4567a]">Cam</span></span>
            <span>Face tracking runs entirely on your device. Your camera feed never leaves your phone.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
