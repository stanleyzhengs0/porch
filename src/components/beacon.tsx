"use client";
import { useEffect } from "react";

const send = (body: object) => navigator.sendBeacon("/api/hit", new Blob([JSON.stringify(body)], { type: "application/json" }));

// Counts this view once, and each click on a link (sendBeacon survives the page being left).
export function Beacon() {
  useEffect(() => {
    send({ kind: "view", ref: document.referrer });
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLElement>("a[data-link]");
      if (a) send({ kind: "click", link: a.dataset.link, ref: document.referrer });
    };
    document.addEventListener("click", click);
    document.addEventListener("auxclick", click); // a middle-click opens a new tab
    return () => { document.removeEventListener("click", click); document.removeEventListener("auxclick", click); };
  }, []);
  return null;
}
