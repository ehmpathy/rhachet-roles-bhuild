# F4 — dirs already on a grove are not swept by the suite

## .the fork

after the cure, the six dirs listed on #764 (and any on other groves) still sit in `/tmp` under the legacy name.

- **A** — the suite does not touch legacy `rhachet-roles-bhuild.bhrain-consumer.*` dirs; the pr names a one-time removal for the operator
- **B** — the suite sweeps every legacy `bhrain-consumer.*` dir at setup

## .taken — A

- a legacy dir carries no run stamp and no owner pid, so the suite cannot tell a dead run's dir from a live peer's
- a peer worktree on an older branch still writes and reads that name; B would delete its template mid-run
- the wish forbids a sweep outside the repo, not inside it — but a sweep that can reap a live peer is unsafe either way

## .rework — clean

- B is one extra glob + rm in the setup, if the wisher wants it

## .confidence — 85%

- the one-time removal is a human act on each grove; it is cheap and the issue already lists the six paths

## .where

- the pr body · #764

## .verdict

(open)
