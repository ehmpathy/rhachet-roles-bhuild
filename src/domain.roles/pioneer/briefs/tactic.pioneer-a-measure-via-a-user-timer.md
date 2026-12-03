# tactic.pioneer-a-measure-via-a-user-timer

> **a measure goes live in minutes: one read verb that puts to the one measure stream with a bound, run by a systemd --user timer. the read comes first and is its own verb; a sweep, if any, is a second verb. the path is a stopgap with its promotion named before the first run.**

## .when

a harm is asked of many seats and no meter reads it (`rule.always.pave-the-measure-before-the-cure`), and the grove that must read it can host a user timer today. a strategy role owns the stream, the bound, and the alarm; the pioneer stands up the fast path so the first row lands before the design is whole.

## .the steps

1. **the read verb**: one verb, read only by default, that measures one harm per unit and per writer. a flag `--put` writes the rows into the one measure stream: the total, and a substream per axis (kind, writer). each row carries a bound and a breach flag
2. **the bound**: a number with a reason in the verb header, set by the read of the first run, not by hope. a read past it prints the breach and exits 2
3. **skip what is held**: a unit held, banned, or closed by a bulletin is said and never dialed. a read of a unit that is not ours is a fault
4. **the timer**: a verb with `get`, `set`, `del`, plan by default, `--mode apply` to install, idempotent. it writes a service and a timer into the user unit dir and runs `loginctl enable-linger` so the timer outlives the login
5. **the unit**: `Type=oneshot`; `Nice=10` so a read never starves a seat; a wall bound (`TimeoutStartSec`) shorter than the cadence, so a pass that hangs dies before the next fire; the cadence set off the minutes other timers use
6. **the exit law**: exit 0 = read, exit 1 = malfunction, exit 2 = the read stands past its bound. the unit treats exit 2 as success (`SuccessExitStatus=2`): a breach is a row and an alarm, never a failed unit. a failed unit means the meter broke
7. **the sweep is a second verb**: the measure runs first, whole, and its rows land; a sweep runs after, as its own verb, owned by the role that removes the waste. a sweep that runs inside the read, or before it, keeps the disk green and hides the writer that leaks again. the read before the sweep is the proof of each cure
8. **prove it**: run the verb by hand with `--put`, read the row from the stream, run the timer once with `systemctl --user start <unit>`, read the row again. the order closes on the series where it runs, never on the unit file

## .the weakness

- **one grove**: the timer lives on the grove that ran `set`. the grove dies or is rebuilt and the series stops
- **it sleeps with its grove**: a grove that suspends fires no timer. set `Persistent=true` to catch one missed fire; a row with a gap is still a gap, so read the lapse by a check on the series, not by trust
- **a user unit has no peer**: no second seat sees it fail. a check that faults a series that lapses is the net
- **the bound is local**: a bound set by one grove's first read can be wrong for another

## .the promotion path (named before the first run)

| piece | where it goes up |
|---|---|
| the timer | a timer declared in infra code (the repo's iac), or the scheduler of the target platform (a cron of the cloud, a job of the cluster). the user timer is deleted when the new one lands, the series name kept so the stream has no seam |
| what to observe | an observer role: a brief of the aspects of a grove, each read, bound, and writer axis, and read only skills. it never assumes a scheduler and never writes |
| the removal | an operator role: the sweep skill that removes the waste. a strategy role reads the sweep by its before and after rows |
| the stream, bound, alarm, drive-down loop | a strategy role |

the promotion order cites `howto.promote-a-pioneered-path` and `howto.pioneer-via-repo-mods`.

## .the seams

- the observer teaches what to read and offers reads; it never writes
- this tactic is the cadence of a seat that deploys the read; the cadence is never the observer's
- the operator removes; a strategy role judges by the series

peer: `rule.always.pave-the-measure-before-the-cure.md` · `rule.always.design-the-promotion-path-before-you-pioneer.md` · `rule.require.disjoint-roles-in-symbiotic-composition.md`

---

written by human + beaver 🦫
