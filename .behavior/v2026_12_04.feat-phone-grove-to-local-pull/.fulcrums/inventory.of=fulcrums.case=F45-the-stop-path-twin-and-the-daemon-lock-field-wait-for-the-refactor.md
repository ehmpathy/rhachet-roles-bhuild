# F45 — the stop-path twin, and the daemon lock's field name, wait for the decomposition refactor

## .the fork

r011 round 3, nitpick.3: `delPhoneExchange` repeats `delPhoneDaemon` (read lock, signal if live,
wait for exit, release), and `genPhoneExchange` repeats `genPhoneDaemon`'s spawn-and-wait loop.
the daemon lock names its field `state`; the exchange lock names it `status`.

- **a.** lift `genPidProcess` / `delPidProcess` into `infra/process` now, and rename the daemon
  lock field to `status`
- **b.** catch both in the decomposition dream (F40, item 7), after this change ships

## .taken — b

- the twin ships no harm: each body is short, each is tested at its own grain
- the field rename changes a lock file a live daemon wrote. a daemon started by the prior release
  would read as dead to the new `get`, and a second daemon could start beside it. the rename needs
  a read of either key for one release, which is its own change with its own clamp
- the exchange lock took `status` from the start, so this change adds no new use of the old name

## .rework — dirty

the lock is a file on disk that two releases read. the rename owes a dual read, then a cut.

## .confidence — 80%

## .where

- `src/access/daos/daoPhoneDaemon/index.ts`
- `src/access/daos/daoPhoneExchange/index.ts`
- `src/domain.operations/phone/daemon/`
- `.dream/v2026_12_20.refactor.phone-tether-decomposition.md` (item 7)

## .verdict

—
