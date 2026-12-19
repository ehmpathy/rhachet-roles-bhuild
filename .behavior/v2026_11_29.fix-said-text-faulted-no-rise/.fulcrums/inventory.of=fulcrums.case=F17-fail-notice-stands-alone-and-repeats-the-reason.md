# F17 — the sender's fail notice stands alone, so it repeats the reason the thread shows

## .the fork

a FAULTED text raises a notice, said into the sender's session, and the same reason sits on the
text's line in `phone.text get`. an acceptance snapshot that pins the thread and the notice side by
side shows the reason twice.

- A. the notice names the reason in full, as the extant notice does
- B. the notice names only the next move, and points at the thread for the reason

## .taken

A. the notice and the thread never meet on one screen in use: the notice arrives in the sender's
session, mid-work, with no thread printed beside it. a notice with no reason makes the sender run
`phone.text get` before it can choose to resend or let it rest, and the choice turns on the reason
(read and lacks it, versus unreadable). the repeat seen in the snapshot is an artifact of the test,
which pins both outputs in one block.

## .rework

clean: one render, `asPhoneTextFailNotice.ts`, and its snaps.

## .confidence

80%. the doubt: a sender who reads the thread right after the notice sees the reason twice.

## .where

`src/domain.operations/phone/render/asPhoneTextFailNotice.ts` · `skill.phone.acceptance` `[case15][t1,t3,t5]`

## .verdict

open, for the human.
