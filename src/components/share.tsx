"use client";
import { useState } from "react";

// The system share sheet where there is one, else copy the link and say so.
export function Share({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = location.href;
    if (navigator.share) {
      try { await navigator.share({ title, url }); } catch {} // dismissing the sheet throws; nothing to do
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }
  return (
    <>
      <button className="share" type="button" aria-label="Share this page" onClick={share}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
      </button>
      <p className={`said${copied ? " on" : ""}`} role="status" aria-live="polite">{copied ? "Link copied" : ""}</p>
    </>
  );
}
