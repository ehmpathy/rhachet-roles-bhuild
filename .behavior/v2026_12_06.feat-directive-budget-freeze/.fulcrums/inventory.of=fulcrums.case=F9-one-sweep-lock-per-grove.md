# F9 — one sweep lock per grove

- **fork:** no lock (trust a tick to finish inside 5 minutes) · one lock per crew · one lock per
  grove, which `crew.stow` and `crew.resume` both take
- **taken:** one lock per grove. a tick that finds it taken skips and exits 0; a resume waits up to
  60s, then refuses with exit 2 and names the retry. the plan runs under the lock, so a resume that
  wins the race leaves a live crew the apply then sees as live
- **why not per crew:** the over-budget choice spans a whole target (coldest first until under), so
  two sweeps with per-crew locks could each stow a different crew of one directive and overshoot.
  why not none: case 10's slow session close already shows an apply that can outlast its tick
- **rework:** clean. the lock is one file and one acquire at the head of each verb
- **confidence:** 85%. a resume that waits up to 60s on a busy grove is the one cost; a sweep's
  apply ends a seat in seconds, so the wait is rare and bounded
- **where:** `1.vision.yield.md` .what this builds; case 13
- **verdict:** upheld by the wisher, seed S3
