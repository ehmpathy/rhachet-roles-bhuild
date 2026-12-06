# fulcrum F50 · the slack receiver and its grove host stay one file each

## .the fork

peer round i004 (arch-defects) asked to split two new files:

- `adapters/slack/genPhoneSlackReceiver.ts`: a socket lifecycle in one closure, plus the thread
  decode of an event
- `daemon/setPhoneReceiversOfGrove.ts`: stop, rest, and start in one body, plus an inline `onText`

cut points named: `genPhoneSocketLife`, `asPhoneSlackThreadOfEvent`, `genPhoneReceiverOnText`, and
`delPhoneReceiversUnwanted` / `setPhoneReceiversRested` / `genPhoneReceiversStarted`.

options:

- (a) keep each file whole this round, each covered by its suite, and catch the split as a dream
- (b) split now, with a unit test per cut

## .taken

(a). each file owns one concern a reader reads top to bottom: one socket per workspace, and one
host per grove. each is covered whole: `genPhoneSlackReceiver.test.ts` (62 cases, a fake socket)
and `setPhoneReceiversOfGrove.integration.test.ts` (17). a split moves the lifecycle's closure
apart from the queue that hands texts up one at a time, which is the part a race would hide in,
late in a round where every other review lane is terminal. the split is caught, with its cut
points, as a dream, so it lands as its own change with its own review.

## .rework

clean. a pure decomposition: no contract, caller, or test outcome changes.

## .confidence

70%. the reviewer is right that a split now costs least; a commander who prefers it now would pick
(b).

## .where

- `src/domain.operations/phone/adapters/slack/genPhoneSlackReceiver.ts`
- `src/domain.operations/phone/daemon/setPhoneReceiversOfGrove.ts`
- `.dream/v2026_12_01.refactor.split-the-slack-receiver-and-its-grove-host.md`

## .verdict

open, for the commander.
