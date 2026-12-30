// The letter an empty Polaroid shows: a name's first as a reader sees it, so a flag or a joined emoji stays whole, and an accent with its letter.
const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" });
export function firstLetter(name: string) {
  const [first] = letters.segment(name.normalize("NFC").trim());
  if (!first) return "";
  const capital = first.segment.toUpperCase();
  return capital.length > first.segment.length ? first.segment : capital; // ß stays ß, not SS
}
