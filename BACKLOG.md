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

- (nothing queued)

## In review

- [x] `[feature]` Weekly goal, sparring notes, fight record, conditioning timers (Tabata, skipping, bag sprints), personal bests and milestone badges, all picked by the owner on Dec 1, 2026 (v42, one pull request)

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
