# F10 — the outcome check stays one orchestrator, not a typed classifier

## .the fork

the say outcome is read in three leaves (`asPhoneSayOutcomeOfRecord` for the status,
`VERDICTS_UNPROVEN` for a proof owed, `isPhoneSayWithheldAtUnreadScreen` for a stale clause), joined
in `getOnePhoneSayOutcomeChecked`. a reviewer asks for one pure classifier that returns
`{ status, reason, owes }`, closed unions out of `asPhoneSayRecord`, and two split operations
(`getOnePhoneStoryProof`, `getOnePhoneBundleStale`).

- A. keep the three leaves and the one orchestrator, each leaf over the one parsed record
- B. refactor to the typed classifier and split operations

## .taken

A. every branch now keys on rhachet's own slugs from one parse; no reason text carries control
flow, and each join is pinned by a test (`[case1..12]` of `getOnePhoneSayOutcomeChecked.test.ts`).
B is a redesign of the say record's type and the daemon's outcome contract, graded `better` by its
own reviewer: no shipped harm. it rewrites code this pr adds, so it is a clean rework later.

## .rework

clean: the leaves are local to two files, and the tests name each case by its outcome, not by its
shape, so they carry over.

## .confidence

75%. the doubt: a new rhachet verdict would need two leaves to learn it, where B would need one.

## .where

`src/domain.operations/phone/daemon/asPhoneSayOutcome.ts` ·
`src/domain.operations/phone/daemon/getOnePhoneSayOutcomeChecked.ts` ·
`src/domain.operations/phone/daemon/asPhoneSayRecord.ts`

## .verdict

open — for the human at the commander review.
