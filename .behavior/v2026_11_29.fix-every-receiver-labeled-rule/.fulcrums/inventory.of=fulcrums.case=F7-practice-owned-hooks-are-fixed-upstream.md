# F7 — practice-owned husky hooks are fixed upstream, never edited here

- **the fork:** peer reviews found defects in `.husky/check.lockfile.sh`, `check.secrets.sh`, and
  `check.timestamps.sh` (a git stderr drop and an uncaptured grep fault in the lockfile reminder; a
  `grep -I` that reads a binary blob as clean; no snapshot of the hooks' stderr). these files arrive
  verbatim from the declapract-typescript-ehmpathy upgrade (F5). (a) report them upstream and leave
  the files as the practice wrote them · (b) patch them here
- **taken:** (a)
  - `check.timestamps.sh` is pinned by `check.timestamps.lock.sh` by blob id; a local edit stops
    every commit, and the lock's own header forbids a hand edit
  - the other two are not locked, but a local edit drifts from the practice and the next upgrade
    overwrites it (the drift this repo's timestamp brief once warned of). a fix made here would be a
    workaround that lasts one upgrade; the cause lives in the practice
  - the hooks gate this repo's own commits only; no consumer of the package runs them
- **rework:** clean — each local patch is a few lines, if the commander wants them before upstream
- **confidence:** 85%. low part: the lockfile reminder's dropped stderr is real in this repo until
  upstream ships, though its failure mode is an extra reminder, never a missed one
- **where:** `.husky/check.lockfile.sh`, `.husky/check.secrets.sh`, `.husky/check.timestamps.sh`;
  dispatched via radio as **ehmpathy/declapract-typescript-ehmpathy#862**
- **verdict:** awaits the commander at the pr
