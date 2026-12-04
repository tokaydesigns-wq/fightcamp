# Ringcraft to-do list

Add ideas anywhere in **Inbox**: a sentence is enough. The nightly agent picks the top unchecked
item from **Up next** (or a bug it found), does it on a branch, opens a pull request and moves the
item to **In review**. Merge the pull request to put it live.

Tags: `[bug]` something broken · `[feature]` new section or ability · `[polish]` looks or wording ·
`[animation]` a new or changed technique animation (the owner should watch it on a phone before merging) ·
`[needs-owner]` needs an account, a decision or something only the owner can do (the agent skips these).

## Inbox

- (add new ideas here)

## Up next

Picked by the owner on Dec 4, 2026. Do them in this order, one per night, each as its own pull request
with its own version bump. Each new saved field needs a default in `loadState()`, has to survive backup
and restore, and must work at 375px in light and dark mode. All of it stays on the phone, so
`privacy.html` doesn't change.

- [ ] `[feature]` **One-tap usual sessions.** On Train, let the owner save a session as a "usual" one
  (type, minutes, rounds, effort, and a short name like "Tuesday Muay Thai"). Show the usuals as buttons
  above the log form; one tap logs it for today with a toast and an Undo. Manage them (rename, delete) in a
  small list. Up to about 8.
- [ ] `[feature]` **Water tracker.** On the Food screen, a "Water today" card: tap +1 glass (250 ml), with a
  minus to fix mistakes, and a daily target (default 8 glasses, editable with the other food targets).
  Shown with the existing `meter`. Saved per day. Keep the advice plain: no water-cutting advice (see
  the conservative weight-cut rule in CLAUDE.md).
- [ ] `[feature]` **Favourite meals.** On the Food screen, a star on each recent meal and in the meal list;
  starred meals always show first for one-tap logging (above the recent ones), with the same calories and
  protein. Unstar to remove.
- [ ] `[feature]` **Light/dark switch.** A choice of Auto (follow the phone), Light or Dark, on the About
  screen. Today dark mode comes only from `@media (prefers-color-scheme: dark)` in styles.css, so add a
  `data-theme` on `<html>` that forces one or the other. Also check the `theme-color` meta tag, the 3D
  glove colour (moves3d.js reads `prefers-color-scheme`), banners, charts and the Video check screen.
  Saved, and applied before the first screen draws so there's no flash.

## In review

- (nothing waiting)

## Needs the owner

- [ ] `[needs-owner]` Try the round timer's bell, 10-second warning and vibration on a real phone. They can't be checked by the agent.
- [ ] `[needs-owner]` Grappling animations (BJJ and wrestling): 3D doesn't suit two tangled bodies. Decide whether step-by-step pictures are wanted.
- [ ] `[needs-owner]` AI-written programs for any technique need a paid AI account and a small server to hold the key. Set aside for now; programs come from the built-in drill library.
- [ ] `[needs-owner]` AI coach for video check (paid, needs a server): send a few frames of a clip to a vision AI for a coach-style critique of timing, setups and tactics, which body tracking can't judge. Needs a paid AI account and a small server to hold the key.
- [ ] `[needs-owner]` Accounts and syncing between devices need an online database. Not wanted so far; data stays on the phone.

## Known limits (not bugs)

- All data lives on the phone. Backup and restore (bottom of Home) saves it to a file you can keep or move to a new phone.
- The animations are a posed mannequin, not motion capture, and don't replace a coach.
- iPhones don't let websites vibrate, so the round timer is sound only there.
- Video check measures positions from one camera. It counts punches best filmed from the side or at an angle; punches thrown straight at the camera, hooks and timing are hard for it to judge.
- GitHub's publishing step sometimes fails or stalls with "try again later". Re-running it fixes it; it isn't a problem with the app.

## Done

- [x] Weekly goal, sparring notes, fight record, conditioning timers, personal bests and milestone badges (PR #45, v42)
- [x] Tester page and feedback form (PR #44), iPhone install tip (PR #43, v41), Video check arm-swing notes on kicks and knees (PR #42, v40), renamed to Ringcraft (PR #41, v39)
- [x] Clinch knee and a new Elbows technique, both in 3D (PR #26)
- [x] Bug fixes from an overnight test of the whole app (PR #27)
- [x] Right vs wrong: a common mistake for every 3D move (PR #28)
- [x] Combinations: six combos with a picker (PR #29)
- [x] Kick check animation in 3D, with the counter and the common mistake (PR #30)
- [x] Backup and restore of all your data (PR #10)
- [x] Training log with weekly totals, streak and 8-week chart
- [x] Food and weight tracking with targets and a weight chart
- [x] Fight camp countdown with tips for each stage and a safe-pace weight check
- [x] Learn from a fighter: Wikipedia profile and 4-week drill programs (24 techniques)
- [x] 2D animations: jab, cross, hook, roundhouse, teep, footwork angles, in-and-out distance
- [x] 3D mannequin with strike-path trails: jab, cross, hook, teep, roundhouse
- [x] More 3D moves: uppercut, body shot, slip and roll, low kick, switch kick (PR #25)
- [x] 3D is the only view for moves that have it (2D kept as a silent backup)
- [x] Smooth animation motion between poses
- [x] Round timer with drill shortcuts
- [x] Fight-night look: illustrated banners, stat icons, empty-state pictures
