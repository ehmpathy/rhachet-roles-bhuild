# F1 — the gate ships at the seam path, though rhachet never links it

## .the fork

- **A**: ship at `src/domain.roles/dispatcher/gates/git.release/radio-queue-drained.sh`, the path #1763 names; add `gates/` to the dist rsync; dispatch to `ehmpathy/rhachet` that `execRoleLink` link a role's `gates/` dir; tell the seam crew
- **B**: ship under `skills/gates/git.release/`, which rhachet links today, and ask the seam to glob there too
- **C**: wait for rhachet before this pr ships

## .taken

A. the gap sits in rhachet: `execRoleLink.js` lines 77–143 link readme, boot, keyrack, briefs, skills, and inits, and naught else. a fix at the cause keeps the seam's one path. B would put a non-skill under `skills/`, where `rhx list` may surface it as a skill, and it forks the seam's glob for every future gate. C misses the due time.

## .rework

clean: B is a file move plus one rsync line, if the commander or the seam crew prefers it.

## .confidence — 60%, why low

the seam is unpublished; its crew may pick B, or another discovery, on its own. until either fix lands, the gate is reachable, not claimed, in the field (`1.vision.experience.case=7`).

## .where

`1.vision.yield.md` § the outcome · `case=7`

## .verdict

open
