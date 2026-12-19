# F13: a defect in one delivery halts the daemon loud; only a known fault settles

## .the fork

a text's or a wake's say throws a value no fault allowlist admits — a TypeError, a RangeError, a bug in our own code. what does the daemon do?

- A. settle it like a fault (FAULTED, or QUEUED to retry), and go on with the tick, so one bad seat never stalls the others
- B. rethrow it, so the daemon exits loud; the claim on disk tells the next daemon what it must know

## .taken: B

- **a defect is not a fault.** a fault is a world event that may pass (a roster read that timed out, a lock that was busy); a defect is the same bug on every tick. under A, the tick re-runs it forever and logs `retry:` lines that read as a flaky seat, so the bug is never seen (`rule.forbid.failhide`)
- **the two delivery paths agree.** the text path and the wake path share one allowlist, `phone/daemon/isPhoneDeliveryFault`: a helpful error from our own sdks and daos, or a node errno. a TypeError from either path rethrows (clamps: `setPhoneText [case9][t2]`, `setPhoneWakeDelivery [case11]`)
- **no say is lost or doubled.** the claim still reads `say` when a defect follows the say, so the next daemon settles that one record FAULTED and never says it twice (`[case11]` asserts the claim act)
- **the reviewers asked for opposite moves.** mech-failhides (i003 blocker.1) asked the text path to rethrow defects, as the wake path did; arch-hazards-behavior (i003 nitpick.1) asked the wake path to settle them, as the text path did. B satisfies the blocker and makes the two paths one

## .rework

clean: one line per path (`if (!isPhoneDeliveryFault(input)) throw input.error;`). to flip to A, delete the line and widen the allowlist; no caller changes.

## .confidence: 85%

low by 15: a daemon that exits on one defect stalls its tree's other texts until a new daemon starts. the onStop hook still tells each clone of each text left for it, so no text is lost, only slowed.

## .verdict

the driver's call; disputed on review (i003: r7.nitpick.1).

## .where

`src/domain.operations/phone/daemon/isPhoneDeliveryFault.ts`, `setPhoneDeliveriesOfTree.ts`, `src/domain.operations/phone/wake/setPhoneWakeDelivery.ts`.
