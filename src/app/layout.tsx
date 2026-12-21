import type { Metadata, Viewport } from "next";
import { Caveat_Brush, Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
// "About me" on the page only, so no preload: a page without it never fetches it, and it doesn't compete with the portrait. Invisible until it arrives.
const hand = Caveat_Brush({ variable: "--font-hand", weight: "400", subsets: ["latin"], preload: false, display: "block" });

// shortcut: stub URL until P-9's domain; metadata and the share card use it. The page's own words are page.tsx's.
export const metadata: Metadata = { metadataBase: new URL(process.env.PORCH_URL ?? "http://localhost:3000") };

export const viewport: Viewport = { colorScheme: "light dark", viewportFit: "cover" };

// "js" turns the entrance on before paint; "in" plays it on the next frames.
const entrance = "document.documentElement.classList.add('js');requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.add('in')))";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${hand.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: entrance }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
