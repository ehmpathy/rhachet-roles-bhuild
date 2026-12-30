# F20 — a shield read that is stale or of unknown age stows no one

- **fork:** the shield read stops the run when it is stale, and a stow records the seat's cwd and
  actor so a resume needs no re-derivation · the shield read stops only on a fault
- **taken:** the first, for the shield read. the wisher settled it as a hard invariant: a crew with
  eyes is never stowed, and a stale or unreadable flag read never reads as "no shield". the sweep
  fetches its clone once, then reads the age of the clone from its own `FETCH_HEAD` (outside any
  tracked file, so no clock value enters one). a read older than 1800 seconds, of unknown age, or
  from a clone that trails its upstream on `.eco` stops the run, exit 1, with no brain stowed. the
  by-hand stow of one seat meets the same gate
- **not taken:** the recorded cwd and actor. the tree and the seat name already fix both on every
  grove this repo runs, so a resume re-derives them; no defect ships without the record
- **why:** the invariant is the wish; the stale read is the one way an eyes flag can be missed
- **rework:** clean. one function and one seam (`STOW_SHIELDS_AGE_CMD`); the bound is one value
- **confidence:** 80%. a grove clone must be able to fetch, or the sweep refuses, loud
- **proof:** clamp `[case27]` is red without the enforcement (five tests fail) and green with it;
  `[case28]` proves the real age answers 0, 3, and 1 against a real origin and clone
- **where:** `crewwork.stow.sh` `__stow_shields_age_sec`, `__stow_shields_are_fresh`
- **verdict:** built in this pr, as the wisher ruled
