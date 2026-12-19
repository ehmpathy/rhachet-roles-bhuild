# F9 — a said text's reason keeps rhachet's verdict slug as rhachet wrote it

## .the fork

a FAULTED reason reads `absent: no-rise-observed; not in the receiver transcript when read`; a
DELIVERED one reads `confirmed by transcript (say read no rise)`. a reviewer calls the slug jargon.

- A. keep rhachet's slug verbatim, with plain words beside it
- B. translate the slug to plain prose

## .taken

A. the slug is rhachet's own verdict, so a supervisor can grep rhachet's docs and logs for it; a
translation would hide which verdict fired. the plain clause after it says what the phone did. the
notice's next line already names a command, `rhx phone.text get`.

## .rework

clean: the reason strings live in `asPhoneSayOutcome.ts` and `getOnePhoneSayOutcomeChecked.ts`,
pinned by snapshots.

## .confidence

80%. the doubt: whether a human sender reads the slug at all, or only the clause.

## .where

`src/domain.operations/phone/daemon/asPhoneSayOutcome.ts` ·
`src/domain.operations/phone/daemon/getOnePhoneSayOutcomeChecked.ts`

## .verdict

open — for the human at the commander review.
