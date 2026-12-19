import type { Metadata, Viewport } from "next";
import { Geist, Mrs_Saint_Delafield } from "next/font/google";
import { porch } from "@/config/porch";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const sig = Mrs_Saint_Delafield({ variable: "--font-sig", weight: "400", subsets: ["latin"] });

const description = `${porch.name} on ${porch.links.map((l) => l.label).join(", ").replace(/, ([^,]*)$/, " and $1")}.`;

export const metadata: Metadata = {
  metadataBase: new URL(porch.url),
  title: porch.name,
  description,
  openGraph: { title: porch.name, description, url: "/", type: "profile" },
  twitter: { card: "summary_large_image", title: porch.name, description },
};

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
