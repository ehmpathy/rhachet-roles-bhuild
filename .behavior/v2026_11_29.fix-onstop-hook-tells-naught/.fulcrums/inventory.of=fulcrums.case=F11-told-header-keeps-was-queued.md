# F11 — the told header keeps `was/were queued for you`

## .the fork

the 5.3 test-intent reviewer (r12, round i003) saw an extant acceptance test's expected header move
from the prior word to `1 text was queued for you`, while the approved vision said
`N texts queued for you`. two exits:

- revert the code, test, snapshots, readme, and skill header to the prior word
- keep the code, and amend the vision and the 5.3 records to the string the code emits

## .taken, why

keep the code. the prior word is on the repo's term blocklist, so every write that touched the
render was refused; a revert re-imports a forbidden term. the past tense (`was/were`) came from an
i001 ergonomist nitpick: `5 texts queued for you, 1 told` read as a contradiction. so the defect was
the record's drift from the code, not the code. amended: `1.vision.stdout.md` (the phrase line, S1
twice), `1.vision.experience.case=1.all-n-told.md`, and the two 5.3 self-review records.

## .rework

clean: one render string, one acceptance expectation, two snapshots, two readme lines. no caller
reads the header.

## .confidence, why not higher

90%. the vision was human-approved with the present-tense phrase; the amendment is a refinement the
approver has not seen. it rides in the PR's pushback footnote.

## .where

`src/domain.operations/phone/render/asPhoneTextsToldAtStop.ts`;
`blackbox/role=dispatcher/skill.phone.acceptance.test.ts` `[case11][t9]`.

## .verdict

unruled; awaits the approver at the PR.
