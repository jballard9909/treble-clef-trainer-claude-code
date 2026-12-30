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

## 2026-08-31 — Phase 2: Supabase auth, scores, leaderboard

**Asked:** Plan and build Phase 2 — Google sign-in via Supabase, `profiles` +
`game_scores` tables with RLS, personal best routed to Supabase when signed in and
localStorage when not, a global leaderboard page, and the schema as
version-controlled migration files. Started in plan mode per project rules. Mid-build
Jacob changed the leaderboard from public to logged-in-students-only.

**Planning:** An Explore subagent mapped every Phase 1 seam (the `useGameRound`
timer effect, `lib/highScore.ts`, `ResultModal` props, the single-screen `App.tsx`,
tsconfig/oxlint quirks). A Plan subagent then designed the auth context, the async
score-store abstraction, the router split, and the SQL. Four real decisions were put
to Jacob rather than guessed: router (React Router — two static routes, no data/loader
needs); how migrations get applied (Supabase CLI as a devDependency, `db push` to a
hosted project); leaderboard visibility; and whether `game_scores` stores every
round or just a personal best (every round; the leaderboard view derives the best).
One clarification loop: Jacob asked what "router" / "React" / "TanStack" even meant,
so those were explained before re-asking. He first chose a public leaderboard, then
during the build switched it to logged-in-students-only — RLS reads and the view
grant were tightened from `anon` to `authenticated` and the page got a sign-in gate.

**Built:**
- Packages: `@supabase/supabase-js`, `react-router` (v8 — the `react-router` package
  name is correct for v7+), `supabase` CLI as a devDependency. `npx supabase init`.
- `supabase/migrations/20260831120000_init_profiles_scores_leaderboard.sql`:
  `profiles` (trigger-filled from Google metadata via a `security definer`
  `handle_new_user()` with `search_path = ''`), `game_scores` (checks:
  `correct >= 0`, `total >= correct`; RLS: insert-own, read for `authenticated`),
  and a `leaderboard` view (`distinct on (user_id)` best row,
  `security_invoker = true`, granted to `authenticated` only) with no outer ORDER BY
  — the client does the final correct-desc / accuracy-desc sort.
- `src/lib/supabase.ts` — client with a module-scope guard that throws a named,
  actionable error if either `VITE_SUPABASE_*` var is missing.
- `src/auth/AuthContext.ts` + `src/auth/AuthProvider.tsx` — split so oxlint's
  `react/only-export-components` stays quiet. Single `onAuthStateChange`
  subscription; profile fetch with one delayed retry for the sign-up trigger race.
- `src/lib/scoreStore.ts` — `submitRoundScore` / `fetchBestScore`, Supabase when
  signed in (always insert a row, compare to previous best) and delegating to
  `lib/highScore.ts` when not. Phase 1's "strictly more correct" high-score metric
  kept.
- `src/game/useGameRound.ts` — the time-up path moved out of the interval callback
  into a `phase === 'roundOver'`-keyed effect with a `submittedRef` guard and a
  `cancelled` flag; `userRef` mirrors auth like the existing `scoreRef`.
  `RoundResult` type changed to `{ isNewHighScore, bestCorrect, bestTotal,
  saveFailed? }`.
- `src/components/ResultModal.tsx` — `pending` ("All-time best: …" while the async
  save is in flight) and `saveFailed` ("Couldn't save to your account") props.
- Router: `App.tsx` is now the route table (`/` game, `/leaderboard`, `*` →
  redirect) under a shared `AppLayout` (header with nav + the Sign in with Google /
  avatar + Sign out control). Phase 1's screen moved verbatim into
  `src/pages/GamePage.tsx`; new `src/pages/LeaderboardPage.tsx` (shows a
  "Sign in to see the leaderboard" gate when signed out; only queries once a
  session exists).
- `.env.example` committed; `!.env.example` negation added to `.gitignore` (the
  existing `.env.*` line would otherwise ignore it); `.env` stays untracked.
- `src/lib/database.types.ts` hand-written to match the migration (no linked project
  yet to run `supabase gen types`), with a header comment on how to regenerate.

**Needed fixing:**
- `tsc` resolved every `game_scores` query to `never` (insert payload typed
  `never[]`, `.select()` rows typed `never`). Cause: the hand-written `leaderboard`
  view type was missing `Relationships: []`, which `@supabase/postgrest-js`'s
  `GenericView` requires — one malformed view made the whole schema fail the
  `GenericSchema` constraint. Added `Relationships: []` to the view; build green.
- oxlint flagged `set-state-in-effect` on the profile effect's synchronous
  `setProfile(null)` for the signed-out case. Moved that branch inside the async
  `load()` function so it no longer runs synchronously during the effect.

**Verified:**
- `npm run lint` clean, `npm run build` (`tsc -b && vite build`) clean.
- Playwright (installed with `--no-save`, removed after) against the dev server with
  dummy `.env`: home renders the game + header sign-in button with no page errors;
  `/leaderboard` while signed out shows the heading + the sign-in gate with no fatal
  JS; header nav moves between `/` and `/leaderboard`; an unknown route redirects to
  `/`.
- With `.env` removed, the app throws the expected named
  "Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY" error (positive test of the
  loud-fail guard).
- Not verifiable here (needs Jacob's real Supabase project + Google OAuth): the
  sign-in round trip, `profiles` trigger population, a signed-in round inserting a
  `game_scores` row, best-score persistence across reload from Supabase, and the
  leaderboard ordering with 2+ users. Left for the manual walkthrough.

**Rough time:** ~1 session. Most of it in planning/review and one clarification
detour explaining what a router is; the build itself was quick, with the two fixes
above found by lint/build rather than in the browser.

## 2026-12-28 — Phase 3 (steps 1-5 of 6): classes with join codes

**Asked:** Replace the Google Classroom idea with teacher-created classes that students join
by code, Blooket-style, with no student accounts. Mid-session addition: answer with the A-G keys.

**Planning:** Teachers keep Google sign-in; students get Supabase anonymous sessions. Jacob
chose nicknames, same-browser memory (with an unused `pin` column for later), and class +
global boards with RLS guardrails. Planning also turned up two risks: Phase 2's policies
would have let anonymous students read every profile and score, and Supabase's default limit
of 30 anonymous sign-ins per hour per IP could lock out a school.

**Built:** classes migration + 35 database tests; join page and class-tagged scores; keyboard
answers; teacher pages (create, code, rename/hide/remove, delete scores); class and global
leaderboard tabs. `npm run dev:local` runs the app against local Supabase with a test teacher.

**Needed fixing:**
- The plan capped scores at 90 correct. Jacob has scored 120+, so it became 150.
- Docker wasn't connected to WSL; Jacob turned on the integration in Docker Desktop.
- Claude first said teacher sign-in couldn't be tried locally, then added the test teacher.
- "You!" and "Hidden from players" labels ran into the name with no space for screen readers.
- Long nicknames were cramped on phone-width leaderboards.

**Verified (local Supabase only):** lint, build, 35 database tests, and Playwright runs of the
student, keyboard, teacher and leaderboard flows.

**Not done yet (step 6), in this order:**
1. `npx supabase login`, then `npx supabase link` from the project folder.
2. Check which migrations the hosted database already has, review, then `npx supabase db push`.
3. Only after the push: enable anonymous sign-ins in the dashboard and raise their limit to
   about 300 per hour per IP.
4. Walk through it with real Google sign-in. Check that the leaderboard medals display.

Until step 6 is done, use `npm run dev:local`; plain `npm run dev` doesn't match the hosted database.

**Rough time:** 1 session so far.

## 2026-12-30: Phase 3 (step 6 of 6): hosted Supabase setup

**Asked:** Continue from last session. Update the Supabase CLI, fix the npm audit findings, then
get the app working against the hosted Supabase project.

**Done:**
- Supabase CLI 2.116.0 to 2.122.1. `npm audit fix` (no `--force`) cleared 3 findings by updating
  Vite, React Router and source-map-js.
- Linked the hosted project and pushed both migrations. Phase 2's had never been applied there.
- Jacob set up Google sign-in, turned email sign-in off, and turned anonymous sign-ins on with a
  higher rate limit, in that order after the push.
- Joining a class now retries when Supabase rejects a brand-new login token, and only blames the
  internet connection when the connection actually failed.

**Needed fixing:**
- `.env` held a secret key where the public one belongs, so it was also in the local `dist` build.
  It never reached git. Jacob replaced it with the publishable key and deleted the old one.
- The URL in `.env` had `/rest/v1/` on the end, which would have broken sign-in.
- The first real student join failed with a 401 (`PGRST303`). The likely cause is a known bug in
  older PostgREST versions (hosted was 14.5). Local tests missed it because local runs 16.5.
  Upgrading the hosted project moved it to Postgres 17.12 and PostgREST 17.2.
- The Phase 3 browser test scripts hadn't been kept, so Claude rewrote them, again outside the repo.

**Verified:**
- Local: lint, build, 35 database tests, 20 browser checks, and 6 checks of the join retry and
  error messages using faked failures. The database tests ran before the join change, which
  didn't touch the database.
- Hosted: Jacob tested Google sign-in, creating a class, joining, playing and the leaderboards.
  After the upgrade, a new student joined on the first try and the data and security rules were
  intact.

**Still open:**
- Not deployed. The real web address will need adding in Google Cloud and Supabase.
- `phase-3-classes` isn't merged into `main`, which is still at Phase 1.
- Browser tests aren't saved in the repo.
- The start screen, answer buttons, result pop-up and header still use the plain grey style that
  the App Design section says to avoid.

`npm run dev` now works against the hosted database. Use `npm run dev:local` for local testing.

**Rough time:** 1 session.
