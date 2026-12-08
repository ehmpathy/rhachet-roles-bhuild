# F16 — the withheld clock stays a sidecar file, not a `withheldSince` record field

- **fork:** (a) the clock is the `.withheld` sidecar's mtime (F2) · (b) a `withheldSince` instant inside the text record, as r011 blocker.3 asks
- **taken:** (a)
  - the record crosses trees and groves (the out copy, the mirror), and older daemons read it; a new clock field widens that shared shape for a fact only the receiver's daemon reads. the sidecar stays local to the one daemon that owns the clock
  - the two crash windows the reviewer names are closed in this round without the field: a lost clock keeps the mark (case13), and a settled text can not carry the mark (`daoPhoneMailbox.set` refuses it, dao case9)
  - an mtime reset by a restore restarts a clock: the text re-escalates after one more bound — late, never silent, and an extant mark is kept (case13)
- **evidence:** `setPhoneDeliveriesOfTree.integration.test.ts` case13; `daoPhoneMailbox/index.integration.test.ts` case9
- **rework:** clean. the clock reader is one procedure (`getOnePhoneTextWait`); a field would swap its source
- **confidence:** 75%. the doubt: an orphan sidecar from a prior head could start a new head's clock early; the sidecar is deleted on each settle, so this needs a crash between the settle and the delete
- **where:** `src/domain.operations/phone/daemon/getOnePhoneTextWait.ts`
- **verdict:** —
