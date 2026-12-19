"use client";
import { useEffect, useState } from "react";
import { porchLight } from "@/lib/porch-light";

// Read in the browser, so each visit gets the time now, not the build's.
export function PorchLight({ timeZone }: { timeZone: string }) {
  const [light, setLight] = useState<ReturnType<typeof porchLight> | null>(null);
  useEffect(() => setLight(porchLight(new Date(), timeZone)), [timeZone]);
  return (
    <p className={`lightline${light && !light.on ? " off" : ""}`} data-testid="porch-light">
      <i aria-hidden="true" />
      <span>{light?.words ?? "Porch light"}</span>
    </p>
  );
}
