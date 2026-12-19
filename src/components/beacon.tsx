"use client";
import { useEffect } from "react";

// touch: iPadOS Safari says "Macintosh"; a Mac with touch is an iPad.
const send = (body: object) =>
  navigator.sendBeacon("/api/hit", new Blob([JSON.stringify({ ...body, touch: navigator.maxTouchPoints > 1 })], { type: "application/json" }));

// Counts this view once, and each click on a link (sendBeacon survives the page being left).
export function Beacon() {
  useEffect(() => {
    send({ kind: "view", ref: document.referrer });
    const click = (e: MouseEvent) => {
      if (e.type === "auxclick" && e.button !== 1) return; // a right-click is "copy link", not a visit
      const a = (e.target as Element).closest<HTMLElement>("a[data-link]");
      if (a) send({ kind: "click", link: a.dataset.link, ref: document.referrer });
    };
    document.addEventListener("click", click);
    document.addEventListener("auxclick", click); // a middle-click opens a new tab
    return () => { document.removeEventListener("click", click); document.removeEventListener("auxclick", click); };
  }, []);
  return null;
}
