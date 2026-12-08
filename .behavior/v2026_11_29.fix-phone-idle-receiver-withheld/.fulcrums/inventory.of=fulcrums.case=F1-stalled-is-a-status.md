# F1 — a stalled text is QUEUED with a `stalled` mark, not a sixth status

- **fork:** (a) a sixth `PhoneTextStatus` STALLED, non-terminal and still retried · (b) keep QUEUED and derive STALLED from the reason text at render · (c) keep QUEUED and add `stalled: boolean` to the record; `get` and the notice render a stalled QUEUED text as STALLED
- **taken:** (c). first guessed (a); the requirements review flipped it:
  - each tree runs its own installed bhuild (`daoPhoneMailbox/index.ts:26-28`), so a mixed fleet is the norm. (a) fails an older reader's closed status enum (`:41`), and the sender sees its own text as "unreadable". (c) is stripped by the plain `z.object` (`:32-43`), so the older sender reads QUEUED with the full stall reason
  - (a) forces `isPhoneTextQueuedIn`, the stop hook (`setPhoneTextsToldAtStop.ts:52`), and `del` (`delPhoneText.ts:59`) to learn a new status. (c) leaves all three as they are
  - (b) asks every reader to decode the reason text: decode friction, and fragile once a reason changes words
- **the version stays v1:** `PHONE_TEXT_RECORD_VERSION` is a `z.literal` (`daoPhoneMailbox/index.ts:33`); a bump to 2 makes every older reader skip the record. the reader defaults an absent `stalled` to false, so v1 carries the key safely
- **rework:** clean. the mark lives in one record field, one render, one notice line
- **confidence:** 85%. low only because a display status that is not a record status may surprise a reader of raw files
- **where:** `src/domain.objects/phone/PhoneTextRecord.ts`, `src/access/daos/daoPhoneMailbox/index.ts`, `src/domain.operations/phone/render/asPhoneTextGetOutput.ts`
- **verdict:** — (the slug keeps its first name, so the summary and the entry stay linked)
