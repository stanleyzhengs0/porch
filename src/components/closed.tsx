import { brand } from "@/lib/brand";

// S3's closed state (PORCH_OPEN off), S7's too: nobody makes a page.
export const Closed = () => (
  <main className="door">
    <h1>{brand.name} isn’t open yet</h1>
    <p>Only its owner can sign in for now.</p>
  </main>
);
