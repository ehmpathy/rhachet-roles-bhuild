# F9 — the stall notice departs from the approved vision §2 in three words-level spots

- **fork:** (a) ship the notice exactly as vision §2 drew it · (b) ship it with three changes the execution found: title "is STALLED", "once the peer clears", and the reason as child lines
- **taken:** (b)
  - "was STALLED" tells the sender the text is done; a stall is live and still retried. "was" stays for REFUSED / FAULTED
  - "once the box clears" is false for two of the three withheld kinds (a modal, an unrecognized screen); "peer" is true for all
  - §2 drew an abbreviated reason on one line; the record has the full reason, and the notice reuses the §1 child-line split, so no second, shorter reason text exists to drift from the record
- **rework:** clean. three string edits in `asPhoneTextFailNotice.ts` and one snapshot
- **confidence:** 85%. each change makes the notice truer, but each departs from text the wisher approved
- **where:** `src/domain.operations/phone/render/asPhoneTextFailNotice.ts`; snapshot `daemon/__snapshots__/setPhoneDeliveriesOfTree.integration.test.ts.snap`
- **verdict:** —
