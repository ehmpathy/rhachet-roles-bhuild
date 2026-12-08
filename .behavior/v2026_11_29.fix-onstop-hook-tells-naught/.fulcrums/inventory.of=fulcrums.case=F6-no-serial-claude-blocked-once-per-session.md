# F6 · a claude with no serial, in a tree with queued texts, is blocked once per session

## .the fork

a claude with no `RHACHET_CLONE_SERIAL` is either a human's own claude (no serial by nature) or a
seat that lost its serial (e6). the hook reads only the env, so it cannot part the two.

- **A: block once per session, with a render that serves both readers** (gallery S5): the seats
  that wait, and "if you are a clone, relaunch it". a seat learns its cure; a human learns which
  seats wait, once
- **B: never block a no-serial claude**: a human is never interrupted, but a serial-less seat
  stays silent while its texts wait — the defect the wish exists to fix

## .taken, why

A. the wish's invariant is "tell, or tell why not". B gives up e6 for comfort. the cost of A to a
human is one turn per session, bounded by the ledger (case=5), and the news is true and of use to
a human who supervises the crew.

## .rework

clean: one branch in the no-serial path (block vs exit 0). no caller depends on it.

## .confidence

70%. a human may find even one notice per session unwanted in a tree they share with a crew. if
so, the clean swap is B, or A with a per-tree opt-out.

## .where

`1.vision.experience.case=3.stale-clone.md` (the human given) · inventory e6, e20, e21

## .verdict

open — for the human's review at 1.vision.
