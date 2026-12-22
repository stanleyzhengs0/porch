import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { porchUrl } from "@/lib/env";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

// shortcut: stub URL until P-9's domain; metadata and the share card use it. The page's own words are page.tsx's.
export const metadata: Metadata = { metadataBase: new URL(porchUrl()) };

export const viewport: Viewport = { colorScheme: "light dark", viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geist.variable}>
      <body>{children}</body>
    </html>
  );
}
