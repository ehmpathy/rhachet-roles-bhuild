# F26 — a recorded ask exempts its record until the record moves, with no second clock

- **the fork**: once a whole ask is on file, the record never blocks the stop again: no clock bounds the wait, and an auth amend or a new fault keeps the ask (r10.blocker.2, r11.blocker.4, i004). options: (a) an `askedAt` in the age sidecar, a second, longer bound on waits, and an auth amend or a changed fault that clears the ask · (b) the ask stands until the record settles or a seat records a new one, and every stop prints it
- **taken**: (b). the vision lets a whole ask pass and names no second bound; a second bound, and which events void an ask, are policy the vision never settled. the ask is not silent: every stop line reads `awaits <who> · ask <ref>` beside its age, so a stale ask is in front of the seat at each stop. named as a limit in the pr body, beside F17
- **rework**: clean — an additive sidecar field and one more filter in the verdict
- **confidence**: 70%
- **where**: item 35, `asRadioHeldReminderVerdict.ts`; item 34, `setRadioTaskRecordAmended.ts`
- **verdict**: —
