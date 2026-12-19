# F07 — a withdraw after the pull says "pulled", not "DELIVERED"

## .the fork

the vision (E8) words the late-withdraw refusal as `text <id> was already DELIVERED`, as for a
local text. the grove that has the spool can see only that the entry left its spool.

- A: say `was already DELIVERED`, as the vision drew it
- B: say `was already pulled by <grove>`

## .taken: B

- once an entry is pulled, the grove does not yet know the seat's verdict: the laptop may still
  refuse the seat (E6) and mirror REFUSED back. "DELIVERED" would claim a fact the grove lacks
- "pulled by <grove>" is true at the moment of the refusal, and names where the text went

## .rework: clean

one string in `delPhoneText.ts` and its clamp `[t7d]`; no caller reads the text of the refusal.

## .confidence: 85%

the vision's phrase may have aimed at parity with a local withdraw rather than at the precise
fact; if parity is preferred, A is a one-line swap.

## .where

`src/domain.operations/phone/text/delPhoneText.ts`, `delPhoneTextAtPeer`, the `isPullBound` branch.
