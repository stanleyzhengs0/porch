# Motion

Small, short and only where it explains something. Everything uses what `src/app/globals.css` already has: `--ease`
(`cubic-bezier(.2, .7, .2, 1)`) and the times in use there: **.15s** for a press, **.2s** for a small change, **.6s** for an entrance,
**1s** for the arrow. No library, no new curve, no spring. Move with `translate`, `scale` and `opacity` only, never height or top.

**Interrupting.** Every row is a CSS transition, so a second trigger starts from where the thing is now. Nothing waits for a motion
to finish: a tap, a key or a save works at any moment.

**Reduce Motion.** One block, as today: under `prefers-reduced-motion: reduce` nothing travels, scales or draws. Things appear in their final place. The last column says what remains.

| ID | Screens | Trigger | What moves | Distance | Time and easing | If interrupted | Reduce Motion |
|---|---|---|---|---|---|---|---|
| M1 | S2 | First load | Polaroid, then name and bio, then the video card, links and email form, one after another | 18px up, fading in | .6s `--ease`; starts at 0, .12s, then .2s for the first row and .08s more for each, all from the sixth on together at .6s | A link works at once, even while fading in; leaving stops it | Everything is there |
| M2 | S2 | After M1 | "About me" fades, then its arrow draws itself (`stroke-dashoffset` 1 to 0) | none | Fade .6s after .5s; draw 1s after .7s, `--ease` (#38's values) | Leaving stops it; it never replays on the same visit | The arrow is simply there |
| M3 | All | Press on a button, link row or switch | The thing pressed | `scale` .98 for rows, .92 for round buttons | .15s `--ease`, back the same way on release | Releasing early returns from where it is | The background changes, no scale |
| M4 | All, with a mouse | Hover on a link row | Its background, and the ↗ | 2px right and up | .2s, `--ease` for the arrow | Follows the pointer | Background only |
| M5 | S8 | Picking up a link by its handle | The row lifts to `--raised` on `--press`; the others make room | Others move one row height | Row follows the finger with no easing; others .2s `--ease` | Reversing direction sends the others back from where they are | The row follows the finger; the others jump |
| M6 | S8 | Dropping a link, "Move up" or "Move down", Undo | The row settles into its place | From the drop point to its place | .2s `--ease` | Picking it up again takes it from where it is | It is in place |
| M7 | S8, S29, S32 | A link is added | The new row fades in at its place | 18px up | .6s `--ease`; imported rows together, not one by one | A second add doesn't restart the first | It is there |
| M8 | S8, S29, S34 | A row is deleted | It fades out, then the rows below close up | Up one row height | Fade .15s, close .2s `--ease` | Undo brings it back from where it is | It is gone |
| M9 | S9, S10, S33 (phone) | Opening or closing a sheet | The sheet, and the page behind it dims | The sheet's height | .2s `--ease` in and out | Dragging it down follows the finger; letting go under a third returns it | It appears; the dim fades .2s |
| M10 | S8, S9, S10 | A switch | Its dot | 20px | .2s `--ease` | Turns back from where it is | The dot jumps; the colour fades .2s |
| M11 | All | "Copied", "Saved", Undo toast | The pill | 4px down, fading in | .2s `--ease`, as `.said` today; stays 2 s (6 s with Undo) | A new message replaces the words in place; the time restarts | Fades only |
| M12 | S31 | Picking a look | The preview's colours and shapes | none | .2s on colours | The next pick takes over | Colours change at once |
| M13 | S2 | Tap on the video | The card fades to YouTube's player in the same box | none | .2s | — | The player is there |

**No motion at all:** numbers and bars on S13 (they are read, not performed); saving words beside a title; every error and banner; anything about
money, holds, warnings, pausing or deleting (S17, S18, S26 to S28); sign-in and email screens (S3 to S7), except M3; S12, since someone is pointing a camera at it;
moving between admin screens; the desk (S20, S21); emails. Nothing loops, bounces, counts up or celebrates.

**Checked by.** One Playwright test per row in its story: the end state is right with motion on and with `reducedMotion: "reduce"`; under Reduce Motion no element in the
row has a running animation or transition on `translate`, `scale` or `stroke-dashoffset`. M5 and M6 are also filmed on the phone project and looked at by QA.
