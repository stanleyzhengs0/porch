# QA rubric

The QA agent gets `SPEC.md`, `mocks/a/index.html` and the screenshots in `e2e/shots/` (six: phone, tablet, desktop × light, dark),
and nothing from the builder. It answers each line PASS or FAIL with what it saw; one FAIL fails the item.

1. **Spec**: every acceptance line of the item is visible or provable in the shots or the tests. List each one.
2. **Mock parity**: same type, colours, spacing, corner shapes and order as the mock; nothing new that the mock or spec lacks.
3. **Phone first**: at 390 the links are above the fold, every target looks at least thumb-sized, nothing is cut or overflows.
4. **Dark**: nothing unreadable, no light flash, the marks still read.
5. **Words**: no placeholder text, no typos, sentence case, no stock filler.
6. **Linktree check**: would a Linktree user find this feature where they expect it and use it without help?
