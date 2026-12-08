# F7 — escalation says one notice into the sender's pane, per stalled head

- **fork:** (a) STALLED is written to the record and mirrored, and the daemon also says one notice into the sender's pane via the extant `setPhoneTextFailNotice` · (b) record + mirror alone; the sender learns on its next `get`
- **taken:** (a). the #768 harm was that no cue reached anyone for ~6h; a status the sender must poll for is the same silence, shorter. the fail-notice path already exists for REFUSED and FAULTED, says once, and logs rather than retries when the notice cannot land
- **keyed on the mark's edge:** the notice fires only when the head's `in` copy goes `stalled: false` → `true`, after that write lands. no memory flag, so a daemon restart sends no repeat; a crash between write and notice loses one notice, never the mark
- **once per head:** the trail texts share the head's cause; one notice names the count behind it, so a five-text stall costs the sender one notice, not five
- **rework:** clean. one call at the escalation branch, plus one `next` line in `asPhoneTextFailNotice`
- **confidence:** 80%. a notice into a busy sender's pane is itself a say that may be withheld; the extant path logs that case and moves on, which is the right floor
- **where:** `src/domain.operations/phone/daemon/setPhoneTextFailNotice.ts`, `src/domain.operations/phone/render/asPhoneTextFailNotice.ts`
- **verdict:** —
