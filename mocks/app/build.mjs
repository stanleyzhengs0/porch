// src/ into one file that opens anywhere: node mocks/app/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
const read = (f, as) => readFileSync(new URL(`src/${f}`, import.meta.url), as);
const uri = (f, type) => `data:${type};base64,${read(`assets/${f}`, "base64")}`;
const face = (name, f, weight) => `@font-face { font-family: "${name}"; src: url(${uri(f, "font/woff2")}) format("woff2"); font-weight: ${weight}; font-display: block; }\n`;
export const build = () => {
  const css = face("Geist", "geist.woff2", "400 600") + face("Caveat Brush", "hand.woff2", "400") + read("style.css", "utf8");
  const js = ["lib", "data", "public", "admin", "emails", "main", "states", "review"].map((f) => read(`${f}.js`, "utf8")).join("\n")
    .replace("%ME%", uri("me.jpg", "image/jpeg")).replace("%NOOR%", `data:image/svg+xml;base64,${Buffer.from(read("assets/noor.svg", "utf8").replace(/\n\s*/g, "")).toString("base64")}`);
  if (js.includes("</script")) throw new Error("a </script in the sources would end the page's script");
  const put = { css, review: read("review.css", "utf8"), js };
  return read("page.html", "utf8").replace(/\/\*(css|review|js)\*\//g, (_, k) => put[k]);
};
if (process.argv[1] === new URL(import.meta.url).pathname) { const out = build(); writeFileSync(new URL("index.html", import.meta.url), out); console.log(`${Math.round(out.length / 1024)} KB`); }
