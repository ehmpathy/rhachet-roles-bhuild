# F14 — the stall notice is a push hint; the sender's thread is the truth

- **fork:** (a) say the notice once per stall edge; a notice that can not land is logged, never retried · (b) retry the notice until the sender's pane accepts it, as r010 blocker.2 asks
- **taken:** (a). the stall mark lands on both copies before the notice is said (F7), so the sender's `phone.text get` reads STALLED whether or not the notice lands. this is the extant contract for every fail notice (REFUSED, FAULTED): `setPhoneTextFailNotice` says once and logs a miss. a retry needs a durable notice queue (an outbox per sender, its own clock, its own dedupe), which is a second delivery system inside the first, past nano scope
- **the correlated case:** a sender whose own box is dirty also fails to take a notice. its next `get` still reads STALLED, and its own inbound texts escalate by this same fix, so the sickness is named on its seat too
- **evidence:** `setPhoneTextFailNotice.ts` header (the record is the truth; a miss is logged); `setPhoneDeliveriesOfTree.integration.test.ts` case1 asserts both copies carry the mark before the notice
- **rework:** clean. a notice outbox would wrap `setPhoneTextFailNotice`; no caller changes
- **confidence:** 75%. the doubt: a robot sender that never polls `get` learns only via the notice
- **dream:** `.dream/v2026_12_07.feature.phone-notice-retry-outbox.md`
- **where:** `src/domain.operations/phone/daemon/setPhoneTextFailNotice.ts`
- **verdict:** —
