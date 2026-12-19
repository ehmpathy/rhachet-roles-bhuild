# F16 — a thread line carries its full status and reason inline, so a long reason wraps

## .the fork

`phone.text get` renders each text as one line: alias, arrow, the full peer address, then
`STATUS · reason · re <alias>` (`asPhoneTextGetOutput.ts`, the `tags` join). with a full
`phone://` address (~75 chars) and the extant base reason for a wait at an unread screen (~60), the
line is ~165 chars before any clause this pr adds; the stale-bundle clause takes it past 230.

- A. keep the one-line shape; cut this pr's clause to its fewest words (taken)
- B. reshape the thread: the first reason clause on the line, each later clause as a child, above
  the message lines
- C. shorten the address on the line (a tree-relative form), as the reach of each text allows

## .taken

A. the clause is cut from 90 to 70 chars and still names who acts. B and C reshape every thread
line and every snapshot of it, past this wish's three fixes.

## .rework

clean: B or C is a render change in one file plus its snapshots; no record or contract changes.

## .confidence

80%. the doubt: whether a reviewer reads a wrapped line as worse than a two-level line.

## .where

`src/domain.operations/phone/render/asPhoneTextGetOutput.ts` ·
`src/domain.operations/phone/daemon/getOnePhoneSayOutcomeChecked.ts` (`PHONE_REASON_TAIL_BUNDLE_STALE`).

## .verdict

open — for the human, at the council.
