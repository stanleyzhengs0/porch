import { isHeld } from "./held.ts";
import { isReserved } from "./reserved.ts";

// The owner's handle (#52): his page is /<ownerHandle>, where his bios and the QR code point, so it outlives R2 making / the
// product's home. Lowercase. The seed writes it (through the owner config); the page refuses any other handle before reading the database.
export const ownerHandle = "stanleyzheng";

// S7's words (docs/app/requirements.md).
export const takenWords = (handle: string) => `${handle} is taken. Try ${handle}-1 or add a word.`;

// HAN-1 to HAN-3: S7's words for a name nobody can claim, or undefined. It asks no database: whether someone has it is claimHandle's (src/db).
export function handleProblem(typed: string) {
  if (typed.length < 3 || typed.length > 30) return "Use 3 to 30 characters.";
  // before lowercasing, which turns the Kelvin sign into a plain k
  if (!/^[a-z0-9]+([._-][a-z0-9]+)*$/i.test(typed)) return "Use letters, numbers, dots, dashes and underscores, starting and ending with a letter or number.";
  const handle = typed.toLowerCase();
  if (isReserved(handle)) return takenWords(handle);
  if (isHeld(handle)) return `${handle} is held for its owner. If that's you, write to ${process.env.SUPPORT_EMAIL || "support@localhost"}.`; // set in production (env.ts)
}
