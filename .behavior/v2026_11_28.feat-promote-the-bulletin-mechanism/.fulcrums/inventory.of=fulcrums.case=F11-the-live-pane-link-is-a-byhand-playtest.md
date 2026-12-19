# F11: the last link of the wake, a say into a live parked pane, is a byhand playtest

## .the fork

the wake's chain: a post drops a wake → the daemon says it into an idle seat → the say is a prompt → the prompt fires the seat's onTalk → onTalk shows the post. which links does an automated test prove?

- A. every link, with a live claude pane in ci
- B. every link this repo owns, in ci; the live pane once, by hand, in verification

## .taken: B

- **the links this repo owns are proven.** the drop (`setBulletinWakes`, 15 tests), the delivery for each seat status and each fault (`setPhoneWakeDelivery`, 9 cases), the render the seat reads (`asPhoneWakeRecord.test`), and the onTalk form that shows the post (`bulletin.integration.test`, 130 tests)
- **the live link is rhachet's contract, not this repo's code.** `rhx clone say` into an idle pane as a prompt is the same say the phone already rides for every text; this repo's phone suites stub it too, since a live claude pane needs a brain session and a terminal that ci does not have
- **a stub that lies is the risk.** the stub returns rhachet's documented json (`delivered`, `verdict: released`), parsed by the same `asPhoneSayOutcome` the text path uses
- **the wake cli's glue is the same link.** `cli.bulletinWake` is three tested calls in sequence: `setBulletinWakes` (the drop), `genBulletinWakeDaemons` (the starts, each outcome and fault), `asBulletinWakeStdout` (the `woke:` line, each count). its one untested act is `genPhoneDaemon` with a real spawn, which starts a long-lived daemon per tree; the byhand playtest runs that, end to end, with `set` and the wake on

## .rework

clean: add one acceptance test once rhachet ships a headless pane fixture.

## .confidence: 75%

## .verdict

the driver's call; disputed on review (i001: r8.blocker.2, r9.blocker.8; i003: r8.nitpick.1, the wake cli's happy path). if a reviewer keeps it after this answer, it is a wall the driver cannot close (a live pane in ci needs a grant), and the stone halts with the ask.

## .where

`5.3.verification` byhand playtest; `src/domain.operations/phone/wake/setPhoneWakeDelivery.integration.test.ts`.
