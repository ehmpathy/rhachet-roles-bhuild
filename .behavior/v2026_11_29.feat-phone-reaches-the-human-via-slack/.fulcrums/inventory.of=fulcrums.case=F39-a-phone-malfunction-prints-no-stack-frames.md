# fulcrum F39 · a phone malfunction prints no stack frames

## .the fork

the shared cli wrapper prints a malfunction with its stack frames. a phone malfunction (slack gave
no verdict, the keyrack faulted, a meter has an unknown shape) carries its cure in its message.

- (a) print a phone malfunction's message once, behind its vibe, with no frames; exit 1
- (b) keep the shared wrapper's render: the message, then each frame, masked in snapshots

## .taken

(a), via `withPhoneRefusalVibe`. surfaced in peer round i001 of 5.3 (r8 nitpick.2), where the
contacts.uses meter snapshot lost its masked frame line.

- the reader of a phone malfunction is the human at the seat. the message names the file and the
  fix (`rule.require.errors-name-the-fix`); a frame names a path into the installed build, which the
  human cannot act on
- `phone.text` already prints a FAULTED text as its message alone; (a) makes a malfunction at the
  cli read the same way
- a frame line pins an absolute build path; the acceptance suite had to mask it per run
- what (a) costs: an on-call engineer who debugs a phone malfunction reads the frames from the log
  of a rerun with the error rethrown, not from the human's terminal

## .rework

clean. drop the malfunction branch of `withPhoneRefusalVibe` (seven lines), and the shared wrapper
prints frames again; resnap the malfunction snapshots.

## .confidence

80%. the shared wrapper prints frames for every other skill in this repo, so (a) is a phone-only
divergence a reader may not expect.

## .where

- `src/contract/cli/phone/withPhoneRefusalVibe.ts`
- `blackbox/role=dispatcher/__snapshots__/skill.phone.acceptance.test.ts.snap`

## .verdict

open, for the commander.
