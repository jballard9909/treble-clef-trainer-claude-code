# Process Log

Raw material for comparing the Claude Code build against the original Lovable build.
One entry per session: what was asked, what went well, what needed fixing, rough time.

## 2026-08-23 — Phase 1: scaffold + playable game

**Asked:** Plan and build Phase 1 — a playable 60s treble-clef note-naming game with
no backend, localStorage high score only. Started in plan mode per project rules.

**Planning:** Used a Plan subagent to work out the note data model, the SVG
staff/ledger-line geometry math, and the game state machine before writing any code.
Four real ambiguities surfaced and were resolved by asking directly rather than
guessing: round-start behavior (explicit Start button, not auto-start), the
never-repeat-note rule (exact note, not just letter), the high-score metric (raw
correct count), and keyboard input (deferred, but `handleAnswer` kept as a single
entry point so it's a clean addition later).

**Review caught before building:**
- The draft plan contradicted itself — the decisions section said the staff/buttons
  stay visible-but-inert while idle, but the component table still had a separate
  `StartScreen` swapping the staff out entirely. Fixed to an overlay approach.
- The wrong-answer flash's `setTimeout` had no stored handle, so two wrong answers
  in quick succession would let the first timer's cleanup cut the second flash short.
  Fixed with a `useRef`-tracked timeout that's cleared before a new one starts.
- The plan's setup steps ended at `PROCESS_LOG.md` with no commit step, despite the
  project rule to commit at the end of each phase. Added an explicit
  offer-to-commit step (not auto-commit).

**Environment:** Node.js wasn't installed on this machine at all. Installed nvm,
then Node LTS (v24.19.0) through it, per the user's choice.

**Build:** Scaffolded via `npm create vite@latest` (into a temp dir, then merged in,
since the project dir already had `CLAUDE.md`/`.git`), added Tailwind v4, then wrote
the note model, SVG staff geometry, game state hook, and components in the order the
plan laid out.

**Bug caught by the build step, not by `tsc --noEmit`:** the root `tsconfig.json` in
this Vite scaffold has no `include`, only project references — so a bare
`tsc --noEmit` at the root silently checks nothing and reports success even with real
type errors. `npm run build` (which runs `tsc -b`, respecting the references) caught
a genuine bug: `useGameRound`'s `roundResult` state expected `{ bestScore,
isNewHighScore }` but `saveHighScoreIfBetter` returns `{ highScore, isNewHighScore }`.
Fixed by mapping the field on assignment. Lesson: always verify with `npm run build`
in this kind of project-references setup, not `tsc --noEmit` alone.

**Verified in-browser:** No headless browser tooling was preinstalled either — installed
Playwright's Chromium binary (skipped `--with-deps`, since the system-library install
needs interactive `sudo` this environment doesn't have; the binary ran fine headless
without them). Scripted a Playwright walkthrough of idle → start → wrong-answer flash →
correct-answer advance → round-over modal → localStorage persistence across reload →
Play again returning to idle, plus a direct inspection of the raw SVG line/ellipse
coordinates at the A3/C6 range extremes to confirm the ledger-line math renders
correctly. Everything passed; the only bugs were in the first draft of the *test
script itself* (checking for any score-text change instead of specifically `correct`
incrementing), not the app.

**Rough time:** ~1 session (single sitting), most of it in planning/review and
environment setup (nvm, Playwright) rather than the application code itself.

**Post-review fix #1, same session:** Jacob ran the game himself and caught that the
treble clef was positioned wrong. I diagnosed this from a headless-Chromium screenshot
in my own sandbox, which showed the clef's eye loop rendering way up near the top of
the staff — and concluded the whole Unicode-text-glyph approach (U+1D11E via `<text>`)
was unreliable, so I replaced it with a hand-drawn SVG path with the eye computed from
real circle geometry centered on `noteToY({letter:'G', octave:4})`.

**Post-review fix #2, same session:** Jacob said the hand-drawn version looked
*significantly worse* — the original glyph shape was correct, it just needed to move
up by exactly one staff line. My sandbox's headless Chromium clearly substitutes a
different font for that glyph than his real browser does, so the specific
misplacement I diagnosed from wasn't representative of what he actually saw — I
shouldn't have trusted my own screenshot as ground truth for a font-dependent glyph
without checking. Reverted to the original `<text>` glyph, shifted up by one
`LINE_SPACING` (20px) from its original position. Lesson for next time: ask what
specifically looks wrong (or ask for their screenshot) before diagnosing a rendering
bug from environment-dependent output, especially before a rewrite.

**Post-review fix #3, same session:** Jacob nitpicked further (his words — he's a
music teacher, so this is exactly the kind of correctness he'd catch): the clef was
now a little too high, with the bottom of the main curve sitting just below G4
instead of right on top of E4. Since G4 and E4 are exactly one `LINE_SPACING` (20px)
apart in the staff geometry, shifted the glyph back down by that same 20px —
which, arithmetically, lands the `<text>` y-coordinate exactly back at its original
pre-session value. Flagged that coincidence to Jacob rather than silently applying
it, since fix #2's "shift up one line" was a rough verbal estimate while this one is
a precise landmark-based measurement from his own screen, so trusting the more
precise instruction over the earlier approximate one is the right call — but it's
still worth him confirming it looks right now.
