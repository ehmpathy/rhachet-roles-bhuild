# F15 — a dead or deaf peer clears the stall mark, keeps the clock; its own reason names it

- **fork:** (a) a stalled head whose seat then reads dead or deaf drops the stall mark, reads QUEUED with the dead/deaf reason, and keeps its withheld clock · (b) keep the mark across a change of wait cause, as r010 i004 nitpick.3 asks · (c) drop the clock too, so a later withheld say starts a fresh bound
- **taken:** (a)
  - the mark names a withheld say: the seat is live and refuses the keys. a dead or deaf seat is a different cause with its own reason (`... DEAD`), so the text is not silent, and a stale-host suspect on a seat that is gone would mislead
  - the clock is kept (the flap fix, r010 i005 blocker.1): with (c), a seat that flaps between dead and withheld faster than the bound never reaches it, and the sender reads QUEUED for as long as the flap lasts — the #768 harm by another road. kept, the clock counts from the first withheld say of a text not yet delivered; the settle is its one deleter
  - a flap re-marks the text on each return to withheld, and the sender is told once per stall edge. noise, never silence
  - a bound for a seat that stays dead or deaf is #753/#755, which the wish keeps apart
- **blind spot:** a kept clock can raise a false stall. a seat withheld once, then dead for hours, then live with a human mid-type, reads STALLED on its first withheld tick back, though that human may clear the box in seconds. accepted: the false stall is a notice and a check, and the check (`clone get --what buffer`) shows the typed text, so no one tears down; the opposite trade, a reset clock, is the silent wait the wish forbids (r010 i006)
- **evidence:** `setPhoneDeliveriesOfTree.integration.test.ts` case7 (dead: unmarked, reason names `DEAD`, clock kept) and case14 (dead, then withheld: STALLED at once, no fresh bound; two stall notices). case14 went red before the clock was kept
- **rework:** clean. #753/#755 may add their own bound on the dead/deaf wait
- **confidence:** 85%
- **where:** `src/domain.operations/phone/daemon/genPhoneTextWithheldClock.ts`, `setPhoneDeliveriesOfTree.ts` (the `lookup.kind === 'wait'` branch)
- **verdict:** (c) rejected 2026-12-07 at r010 i005 blocker.1; the clock is kept
