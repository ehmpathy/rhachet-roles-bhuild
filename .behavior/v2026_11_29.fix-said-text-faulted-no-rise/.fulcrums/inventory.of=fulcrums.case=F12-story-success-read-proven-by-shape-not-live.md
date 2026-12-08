# F12 — the story read's success shape is proven against rhachet's whole json, not a live read

## .the fork

`sdkRhachetClone.getAllStoryTurns` and the `spawnedAt` of `getAllClones` call the real rhachet cli.
a real FAILED read is proven against rhachet itself (`[case3]`: a story read of an absent clone
exits nonzero, and the sdk throws a `MalfunctionError`). a real SUCCESS read is not: it needs a
clone with a transcript.

- A. drive real rhachet to a success read: enroll a live clone, or hand-build the files rhachet
  reads a clone and its episodes from
- B. prove the parse against a stand-in cli that prints rhachet's whole json, as read off a live
  `clone get --what story --output json` and `clone list --output json` (2026-11-29, rhachet 1.54.4),
  and leave the live leg to a dreamed run on a grove

## .taken

B. a clone can not enroll another (rhachet's enroll depth budget), so A means a hand-built copy of
rhachet's private disk layout: its clone registry, its episode links, its brain transcripts. that
layout is not rhachet's contract, and it differs between the committed pin (1.51.0) and the drift
(1.54.4), so a test built on it would reach past rhachet's declared promise and break on a patch
release (`rule.forbid.multiplicative-composition`). the stand-in carries every field the real json
does (`exidsUnreadable`, `exidsAmbiguous`, `exidsForeign`; `exid`, `brain`, `roles`), so a parse
that chokes on an extra field goes red here.

## .rework

clean: a live-brain leg is additive; no code depends on the choice.

## .confidence

75%. the doubt: a reviewer reads the rule as one that wants every success shape proven against the
real binary, and the human may rather pay for a live grove run in ci.

## .where

`src/access/sdks/sdkRhachetClone.integration.test.ts` `[case3]`, `[case5]`.

## .verdict

open — for the human at the commander review.
