# F20 — one cli journey proves the stall's shape; each cause is proven at render and tick grain

- **fork:** (a) one acceptance journey ([case15], stale host) plus tick and render coverage of each cause · (b) a cli journey per cause (current host, unread, modal) and per view (receiver's `get`, `del` on a stalled text), as r010 i005 nitpicks ask
- **taken:** (a)
  - the cli adds no branch per cause: the daemon writes one reason string, and `get`, the notice, and `del` render it through the same code a stale-host stall takes. the cause is chosen in `asPhoneTextStallReason` (unit, snapped per cause) and read in `getOnePhoneStallCause` (unit, per cause; tick cases on a real fs)
  - the receiver's `get` with `←` and STALLED is snapped at render grain (`asPhoneTextGetOutput` case9); `del` on a stalled text is a tick case (case9) and a render snap
  - a respawn onto a current host (r010 i006) flips the reason from stale to current suspect on a later tick; that rewrite is the same `setPhoneTextWaitIfChanged` write any reason change takes, proven at tick grain (case2 current host, case4 flap rewrites the reason), and the cli renders whichever reason is on disk
  - the receiver's stop hook tells a STALLED text through `setPhoneTextsToldAtStop`, a pure read of the mailbox with no cli branch of its own; tick case8 runs it on a real fs
  - each journey adds a full cli + daemon run to an acceptance suite that already runs near its time budget
- **rework:** clean. a second `given` on the case15 stub with a later `spawnedAt`
- **confidence:** 75%
- **where:** `blackbox/role=dispatcher/skill.phone.acceptance.test.ts` [case15]
- **verdict:** —
