# Treble Clef Trainer — Claude Code rebuild

## What this is
A rebuild of an app I first made in Lovable (source: github.com/jballard9909/treble-clef-trainer).
Purpose: learn Claude Code and compare outcome + process against Lovable. Do NOT read or copy
the Lovable repo — build from this spec so the comparison is honest.

## The app
- 60-second round: a treble-clef note is shown on a staff; player names it. Score = correct/total.
- Notes: natural notes only, range A3 to C6 (two ledger lines below to two above the staff).
  Answer buttons: C C# D D# E F F# G G# A A# B (12 buttons; sharps are always wrong).
- Wrong answer: keep the same note, show a brief "Wrong, try again" flash (~1s), count it in total.
- Correct answer: new random note, never the same as the previous one.
- Personal best: stored in Supabase when signed in, localStorage when not.
- Result modal at time-up: your score, all-time best, "New high score!" if beaten, Play again.
- Global leaderboard page: best score per user, ranked by correct desc, then accuracy desc.
- Auth: Google sign-in via Supabase. Profiles table auto-filled from Google name/avatar.
- Later phase: Google Classroom sync (teacher sees classes + rosters). Not in phase 1 or 2.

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