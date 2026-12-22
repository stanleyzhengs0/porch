// src/ into two files that open anywhere, nothing fetched: node mocks/home/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
const at = (f) => new URL(f, import.meta.url);
const read = (f, as = "utf8") => readFileSync(at(f), as);
const b64 = (f, type) => `data:${type};base64,${read(f, "base64")}`;
const svg = (f) => `data:image/svg+xml;base64,${Buffer.from(read(f).replace(/\n\s*/g, "")).toString("base64")}`;
const face = (name, f, weight) => `@font-face { font-family: "${name}"; src: url(${b64(f, "font/woff2")}) format("woff2"); font-weight: ${weight}; font-display: block; }\n`;
const fonts = face("Geist", "../app/src/assets/geist.woff2", "400 600") + face("Caveat Brush", "../app/src/assets/hand.woff2", "400");
const art = { "%NOOR%": svg("../app/src/assets/noor.svg"), "%SAM%": svg("src/assets/sam.svg"), "%NORTH%": svg("src/assets/northpier.svg") };
for (const page of ["a", "b"]) {
  const js = read("src/shared.js").replace(/%NOOR%|%SAM%|%NORTH%/g, (k) => art[k]);
  if (/<\/script/i.test(js)) throw new Error("a </script in the sources would end the page's script");
  const out = read(`src/${page}.html`).replace("/*css*/", () => fonts + read("src/shared.css")).replace("/*js*/", () => js);
  writeFileSync(at(`${page}.html`), out);
  console.log(`${page}.html ${Math.round(out.length / 1024)} KB`);
}
