# F14 — the amend journey stays in integration

## .the fork

- **A**: add an acceptance journey that amends a set-aside record to as-human, then follows the gate to a pass
- **B**: keep the amend journey in integration, and snap its fix line in acceptance

## .taken

B. the pass after an amend needs a drain of an as-human record, which needs a real gh login to push the issue. an acceptance scene must not own that credential, and a fake of it is the mock `rule.forbid.integration.mocks` forbids. the amend verb is proven at its own boundary in integration, and acceptance `[case8]` snaps the gate's fix line for it. the drain and drop journeys both reach a pass in acceptance.

## .rework

clean: one more `given` in the acceptance file, if the human supplies a scene credential.

## .confidence — 60%, why low

a reviewer may read a journey that stops at the re-render as enough, and the amend step itself may need no login.

## .where

`blackbox/role=dispatcher/gate.git.release.radio-queue-drained.acceptance.test.ts` · peer reports i004 r010 blocker.2, i005 r010 gap 2, i006 r010 important.2

## .verdict

open
