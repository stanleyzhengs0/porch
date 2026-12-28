"use client";
import { useEffect, useRef, useState } from "react";

// The system share sheet where there is one, else copy the link and say so; a browser that refuses the clipboard, or has
// none, or never answers, or refuses the share sheet (#41), gets the address in a field, focused and selected, to copy by hand.
// `path` is the owner's page (#52), so a share from / gives /<handle>; the query and hash are kept.
export function Share({ title, path }: { title: string; path: string }) {
  const [said, setSaid] = useState<"" | "copied" | "refused">("");
  const button = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const refused = () => setSaid("refused");
  const close = () => setSaid((s) => (s === "refused" ? "" : s));
  // iOS may not focus the field after the failure (it's outside the tap), so blur alone might never close it
  useEffect(() => {
    if (said !== "refused") return;
    const outside = (e: PointerEvent) => { if (e.target !== field.current) close(); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [said]);
  function copied() {
    setSaid("copied");
    setTimeout(() => setSaid((s) => (s === "copied" ? "" : s)), 1600);
  }
  async function share() {
    if (pending.current) return; // a sheet or a copy is still open
    pending.current = true;
    const url = here(path);
    try {
      if (navigator.share) {
        try { await navigator.share({ title, url }); } catch (e) { if ((e as DOMException).name !== "AbortError") refused(); } // AbortError: dismissed
        return;
      }
      try {
        // a writeText that never settles counts as refused; its late answer is ignored
        await Promise.race([navigator.clipboard.writeText(url), new Promise((_, no) => setTimeout(no, 1500))]);
        copied();
      } catch {
        refused();
      }
    } finally {
      pending.current = false;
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
          ref={field} className="address" readOnly value={here(path)} size={here(path).length} aria-label="This page's address" autoFocus
          onFocus={(e) => { e.target.setSelectionRange(0, e.target.value.length); e.target.scrollLeft = 0; }} // iOS ignores select(); a long address shows its start
          onBlur={close}
          onKeyDown={(e) => { if (e.key === "Escape") button.current?.focus(); }}
          onCopy={() => setTimeout(() => { button.current?.focus(); copied(); })} // after the copy has read the selection
        />
      )}
    </>
  );
}

const here = (path: string) => Object.assign(new URL(location.href), { pathname: path }).href;
