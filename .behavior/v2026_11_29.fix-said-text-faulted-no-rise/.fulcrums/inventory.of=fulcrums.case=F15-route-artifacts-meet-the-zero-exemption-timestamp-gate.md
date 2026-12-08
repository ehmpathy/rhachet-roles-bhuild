# F15 — this route's own artifacts meet the zero-exemption timestamp gate

## .the fork

the bumped gate scans every staged file but `.ts` / `.sh`, and finds a clock with no seconds and a
dash clock after a `T`. the repo-local gate it replaces did neither. so a commit of this route dir
halts: ~270 lines match, in three kinds:

- the review reports the bhrain engine writes: each names its log dir, `.log/bhrain/review/<iso
  stamp with a dash clock>…`, in `logs:` / `scope:` / `metrics:` lines
- the self-reviews that quote a test log path by its stamp
- prose with a clock of day, among them the approved vision case 4 (`given a mechanic clone started
  at <hour>`)

the options:

- A. mask each line in this route before the commit (`[time]`); the engine reports are records,
  so a mask edits a record, and the next review round writes fresh stamps
- B. bhrain prints its log dir with no clock (a run id, or a datestamp plus a serial), so new
  reports pass; extant ones still need A once
- C. the route's review reports leave tracked files (the route keeps them, git does not)
- D. an exemption in the gate (forbidden by the practice and its lock)

## .taken

none yet; the commit is after open hours and after the route asks. best guess: B upstream, plus A
once for this route at commit time, since the stamp in a log path carries no sense a reader needs.

## .rework

dirty: A touches engine records and an approved vision artifact; B is a release in bhrain; C
reverses how every route here records its reviews.

## .confidence

60% on B + A. the doubt: whether a masked review report still matches the hash the guard keys a
clean reviewer by.

## .where

`.husky/check.timestamps.sh` (the practice) · `.behavior/v2026_11_29.fix-said-text-faulted-no-rise/**`
· the bhrain review output · dream `v2026_12_02.reseed.bhrain-review-reports-name-a-clock-stamped-log-dir`.

## .verdict

settled at commit, by C plus A once:

- the engine review reports and self-reviews sit under `.reviews/peer/` and `review/self/`, whose own
  `.gitignore` keeps them local, so the gate never sees them
- vision case 4's clock became "started first … rebuilt an hour later"; the sense stays
- the achiever's ask log (`.goals/`) carries the wisher's words verbatim, clock times included; a
  route `.gitignore` keeps it local rather than edit a verbatim record

B (bhrain prints a clock-free log dir) stays dreamed, for routes that track their reports.
