# F9 — a Stop payload the hook can not read is a first stop, keyed once, never a silent one

## .the fork

two peer reviewers ask opposite things of one branch, a payload read that faults or is cut off at 2s:

- **a.** read it as a stop claude already blocked (`isStopAgain: true`): the stop can never block
  a stop claude already blocked; but an unnamed seat's why-not is then dropped, exit 0, and its
  texts wait unseen (the "tells naught" defect, on the fault path)
- **b.** read it as a first stop keyed on a fixed ledger session, `payload-unreadable`: the
  why-not reaches the seat; the fixed key means it is named once, so a fault on every stop can
  not trap the seat

## .taken: b

- the wish is that a stop tells every queued text or why not; (a) breaks it on the very path a
  fault takes
- the residual of (b) is bounded and nameable: a truncated stop that follows a blocked stop may
  block once more. the fixed key makes that once per (text, reason), ever, not once per stop
- claude's own `stop_hook_active` still guards every stop whose payload reads whole

## .rework: clean

one return value in `getPhoneStopPayloadFromStdin.ts`, and its test cases 3 and 4.

## .confidence: 80%

low part: claude may cap consecutive Stop blocks in a way that makes (a)'s silence rarer than
assumed here; not measured.

## .where

- `src/contract/cli/phone/getPhoneStopPayloadFromStdin.ts`
- `src/contract/cli/phone/getPhoneStopPayloadFromStdin.test.ts`

## .verdict

open — for the council at the close.
