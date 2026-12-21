import type { Metadata } from "next";

// Every page under /admin is the owner's: never indexed.
export const metadata: Metadata = { robots: { index: false } };

export default function Admin({ children }: { children: React.ReactNode }) {
  return children;
}
