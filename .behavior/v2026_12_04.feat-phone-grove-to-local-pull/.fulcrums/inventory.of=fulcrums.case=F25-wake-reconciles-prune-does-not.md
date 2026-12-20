# F25 — the wake asks for the reconcile; the prune does not

## .the fork

i13 names two supervisor skills that call the reconcile when they finish: `git.grove.wake` and
`git.grove.prune`. the build found that only one of them touches what the reconcile reads.

- **a.** wire both, as i13 reads
- **b.** wire the wake alone; the prune calls naught

## .taken — b

- the forest is written by `git grove set`, a tool outside this repo
- `git.grove.wake` is the step a human runs right after it, and the one that makes a new grove
  reachable, so the wake is where a laptop's exchange learns of it
- `git.grove.prune` kills runaway processes of one name on a grove. it never adds or drops a
  forest record, so a reconcile after it would find the same set and change no tether
- the wake's reconcile is best effort: a laptop with no phone, or a wake outside a clone tree,
  still woke its grove. it names the cure (`rhx phone.daemon set`) and exits 0

## .rework — clean

one `if rhx phone.daemon set` block in `git.grove.prune.sh`, if a reader wants it; no caller
leans on its absence.

## .confidence — 85%

the vision's i13 line was written before the prune skill was read; the read shows the prune and
the forest never meet. the 15% is that the vision meant a different skill (a forest drop that does
not yet exist) by "prune".

## .where

- `src/domain.roles/supervisor/skills/git.grove.wake.sh` — the `phone` block before the summary
- clamp `git.grove.wake.tailnet.integration.test.ts` [case1][t0] `[i13] it tells this laptop
  exchange to reconcile`, [t0b] the reconcile that did not run

## .verdict

—
