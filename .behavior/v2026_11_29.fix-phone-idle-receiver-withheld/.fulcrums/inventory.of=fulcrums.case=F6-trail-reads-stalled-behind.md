# F6 — texts behind a STALLED head read STALLED too

- **fork:** (a) each text that waits behind a STALLED head reads `STALLED · behind <alias>` · (b) they stay QUEUED, with reason `behind <alias>`
- **taken:** (a). in #768 four of five texts read bare QUEUED with a null reason, so the sender saw one stuck text and four that looked fine. they wait on the same cause, so they share the status
- **when the head lands:** the next text becomes the head. its `behind` mark clears; if it is withheld too, its own sidecar starts a fresh clock, since the box cleared once for the head. the texts still behind re-point at the new head
- **rework:** clean. one branch in the `pairsWaited` path
- **confidence:** 85%
- **where:** `src/domain.operations/phone/daemon/setPhoneDeliveriesOfTree.ts:87-92`
- **verdict:** —
