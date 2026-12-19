# F18 — a FAULTED notice hedges every resend, even where the transcript lacks the text

## .the fork

a text settles FAULTED with `not in the receiver transcript when read`. the notice's next move reads
`resend, or let it rest (a resend may say it twice)`. a reviewer reads the hedge as a contradiction:
the transcript says the text did not land, so why warn of a double say?

- A. hedge every FAULTED resend, the read-and-lacks case included
- B. call a resend safe where the transcript was read and lacks the text

## .taken

A. the transcript is read once, right after the say returns. a receiver mid-turn may write the turn
later, so "not in the transcript when read" is a fact about that moment, never proof the text was
lost. to call a resend safe there invites a double act on the receiver's side. this hedge was the
urgent concession of execution round i004, and the vision's case=2 specifies it.

## .rework

clean: one line in `asPhoneTextFailNotice.ts`, and its snaps.

## .confidence

85%. the doubt: a sender who wants a crisp yes or no gets a choice instead.

## .where

`src/domain.operations/phone/render/asPhoneTextFailNotice.ts` · `asPhoneTextFailNotice.test.ts` `[case1]` ·
`skill.phone.acceptance` `[case15][t1]`

## .verdict

open, for the human.
