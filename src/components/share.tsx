"use client";
import { useRef, useState } from "react";

// The system share sheet where there is one, else copy the link and say so; a browser that refuses the clipboard, or has
// none (#41), gets the address in a field, focused and selected, to copy by hand.
export function Share({ title }: { title: string }) {
  const [said, setSaid] = useState<"" | "copied" | "refused">("");
  const button = useRef<HTMLButtonElement>(null);
  function copied() {
    setSaid("copied");
    setTimeout(() => setSaid((s) => (s === "copied" ? "" : s)), 1600);
  }
  async function share() {
    const url = location.href;
    if (navigator.share) {
      try { await navigator.share({ title, url }); } catch {} // dismissing the sheet throws; nothing to do
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      copied();
    } catch {
      setSaid("refused");
    }
  }
  return (
    <>
      <button ref={button} className="share" type="button" aria-label="Share this page" onClick={share}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
      </button>
      <p className={`said${said ? " on" : ""}`} role="status" aria-live="polite">{said === "copied" ? "Link copied" : said ? "Copy this link" : ""}</p>
      {said === "refused" && (
        <input
          className="address" readOnly value={location.href} aria-label="This page's address" autoFocus
          onFocus={(e) => e.target.setSelectionRange(0, e.target.value.length)} // iOS ignores select()
          onBlur={() => setSaid((s) => (s === "refused" ? "" : s))}
          onKeyDown={(e) => { if (e.key === "Escape") button.current?.focus(); }}
          onCopy={() => setTimeout(() => { button.current?.focus(); copied(); })} // after the copy has read the selection
        />
      )}
    </>
  );
}
