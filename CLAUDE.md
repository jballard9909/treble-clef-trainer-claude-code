# Treble Clef Trainer — Claude Code rebuild

## What this is
A rebuild of an app I first made in Lovable (source: github.com/jballard9909/treble-clef-trainer).
Purpose: learn Claude Code and compare outcome + process against Lovable. Do NOT read or copy
the Lovable repo — build from this spec so the comparison is honest.

## The app
- 60-second round: a treble-clef note is shown on a staff; player names it. Score = correct/total.
- Notes: natural notes only, range A3 to C6 (two ledger lines below to two above the staff).
  Answer buttons: C C# D D# E F F# G G# A A# B (12 buttons; sharps are always wrong).
  The A-G keys on a keyboard also answer; sharps are button-only.
- Wrong answer: keep the same note, show a brief "Wrong, try again" flash (~1s), count it in total.
- Correct answer: new random note, never the same as the previous one.
- Personal best: stored in Supabase when signed in, localStorage when not.
- Result modal at time-up: your score, all-time best, "New high score!" if beaten, Play again.
- Teachers sign in with Google (any personal account) via Supabase and create classes. Profiles
  are auto-filled from Google and readable only by their owner.
- Students need no account: class code + nickname, backed by a Supabase anonymous session.
  Remembered in the same browser only. `class_members.pin` is reserved for a future rejoin feature.
- Leaderboards: one per class, plus a global one showing nickname + class name. Best class score per
  player, ranked by correct desc, then accuracy desc. Only people in (or owning) at least one class
  can read them, enforced in RLS.
- Teachers can rename/hide nicknames, remove students and delete scores, in their own classes only.
- Scores are capped at 150 correct per round by a database check constraint.
- No Google Classroom integration (dropped: no access to the school's Google setup).

## App Design
- Visual design: this is for elementary and middle school music students. It should feel like a game, not a form: warm, high-contrast, large touch targets, a bit of playfulness in the feedback. Avoid generic Tailwind grey.

## Stack (decided — don't relitigate)
- Vite + React 19 + TypeScript. Tailwind v4. shadcn/ui only if it saves real time.
- React Router (or TanStack Router if you prefer — your call, say which and why).
- Supabase via @supabase/supabase-js. Env vars VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY in .env.
- Staff rendering: SVG drawn by hand (no music-notation libraries).

## Phases — one session each, commit at the end of each
1. Game only, no backend. Playable in the browser, localStorage high score.
2. Supabase: auth (Google), profiles, game_scores, leaderboard page. Write SQL as files in
   supabase/migrations/ so the schema is version-controlled.
3. Teacher-created classes with join codes for students.

## Rules
- .gitignore must include .env from the first commit. Never commit keys.
- Keep a file PROCESS_LOG.md: after each session append date, what was asked, what went well,
  what needed fixing, rough time. This is the comparison write-up's raw material.
- Start each phase in plan mode. Wait for my approval before building.