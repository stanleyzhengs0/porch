// The letter an empty Polaroid shows: a name's first as a reader sees it, so a flag or a joined emoji stays whole, and an accent with its letter; never a space or an invisible character.
const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" });
export function firstLetter(name: string) {
  const [first] = letters.segment(name.normalize("NFC").replace(/^[\p{C}\p{Z}]+/u, ""));
  if (!first) return "";
  const capital = first.segment.toUpperCase();
  return capital.length > first.segment.length ? first.segment : capital; // ß stays ß, not SS
}

// A page's name as it is kept, typed on S7 or given by GitHub: no control character, 60 at most, never half an emoji.
export const cleanName = (name: string) => name.replace(/\p{Cc}/gu, " ").trim().slice(0, 60).replace(/[\ud800-\udbff]$/, "");
