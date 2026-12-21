# QA rubric

The QA agent gets `SPEC.md`, `mocks/a/index.html` and the screenshots in `e2e/shots/` (six: phone, tablet, desktop × light, dark),
and nothing from the builder. It answers each line PASS or FAIL with what it saw; one FAIL fails the item.

1. **Spec**: every acceptance line of the item is visible or provable in the shots or the tests. List each one.
2. **Mock parity**: same type, colours, spacing, corner shapes and order as the mock; nothing new that the mock or spec lacks.
3. **Phone first**: at 390 the links are above the fold, every target looks at least thumb-sized, nothing is cut or overflows.
4. **Dark**: nothing unreadable, no light flash, the marks still read.
5. **Words**: no placeholder text, no typos, sentence case, no stock filler.
6. **Linktree check**: would a Linktree user find this feature where they expect it and use it without help?

## Standing breaks

Found by rounds 1–3 of #18 and #19. Every QA run starts from these, breaking the code on purpose for each one the story
touches and checking that a test goes red. It compiles each break, restores it (`git status` clean), and then adds its own.

- A read that takes one column from another profile.
- A filter dropped in only one mode or window (`hidden`, `since > 0`).
- A join filtered on one side.
- A read or update keyed by a shared value (platform, handle, referrer) instead of the profile.
- An update keyed by id only.
- A stray write (`addHit` storing a click on a link that isn't the profile's).
- A new `src/db/` file imported by app code.
- A new table with a `profile_id`.
- A non-function export.
- `summarize` keeping state between calls, or counting strays.
- A test that compares against data identical to the config.
- A check against the server response when the screen renders on the client.
- A hard-coded value where the database should be read.
