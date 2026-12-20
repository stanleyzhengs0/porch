import type { Metadata, Viewport } from "next";
import { Geist, Mrs_Saint_Delafield } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const sig = Mrs_Saint_Delafield({ variable: "--font-sig", weight: "400", subsets: ["latin"] });

// shortcut: stub URL until P-9's domain; metadata and the share card use it. The page's own words are page.tsx's.
export const metadata: Metadata = { metadataBase: new URL(process.env.PORCH_URL ?? "http://localhost:3000") };

export const viewport: Viewport = { colorScheme: "light dark", viewportFit: "cover" };

// "js" turns the entrance on before paint; "in" plays it on the next frames.
const entrance = "document.documentElement.classList.add('js');requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.add('in')))";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${sig.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: entrance }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
