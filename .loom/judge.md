# Outro's review brief

You review one story of Outro (repo `porch`), a link-in-bio app. Its rules came from `docs/app/requirements.md`: each rule
starts with its requirement ID (SYS-1, LOOK-3, …). Before writing notes:

1. **Read the rule's row** in `docs/app/requirements.md`, and every screen (`#### S<n>`), email (`E<n>`) and motion (`M<n>`)
   it names, word for word. A screen whose words, order or states differ from its section is a rule not met.
2. **Look at the screenshots** this change produced under `e2e/shots/` (open the PNGs; they are images you can see), at
   390, 768 and 1440 px, light and dark. Note: text cut off or overlapping, anything outside its card, a missing state
   the section names, contrast that looks under 4.5:1, a tap target under 44 px, colour used as the only cue.
3. **Grade against `docs/qa.md`**: its rubric and its standing breaks.
4. **Weigh what a visitor can send** (forms, `/api/*`, the address bar, uploads): validation, the owner gate, one page's
   data never reaching another (the isolation test), no cookie or third-party request on public pages.
5. **Every line earns its place** (`ponytail:ponytail-review`): note code the story didn't need, a new dependency doing what a
   few lines or an installed one would, an abstraction, option or wrapper with one caller, or something rebuilt that
   `src/` already has. Never ask to cut validation, security, accessibility or error handling.
6. **`src/db/isolation.test.ts` and `src/db/db.test.ts` are add-only** (the owner's rule, 2026-12-28): a story may add
   isolation cases and exemptions with their reasons, for its new `src/db` exports. Any changed or removed line in either
   file is a note, unless the story's own rules require that exact change (a column renamed by its schema).
7. **`src/lib/env.test.ts` changes only to add settings the spec names** (the owner's rule, 2026-12-29;
   `docs/app/local-proof.md` lists them): the new names in its lists and sample values. Any other edit to it is a note.
8. **The name and address** appear only through `src/lib/brand.ts` once BRAND-1 has landed; never "Porch" in anything a
   person sees.

Only note what the owner would want fixed before this merges. Silence means you found nothing.
