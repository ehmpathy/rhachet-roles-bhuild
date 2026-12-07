# F18 — the age read takes both instants, eagerly

- **the fork**: `getOneRadioTaskRecordAge` reads the sidecar `heldAt` and the record file's `writtenAt` on every call, so a record with a valid sidecar pays one `statSync` it does not use (r4.nitpick.1, i002). options: (a) read `writtenAt` only when `heldAt` is absent, or pass it as a thunk · (b) read both, and let the pure `asRadioTaskRecordAge` pick
- **taken**: (b). the sidecar can be present yet unparseable (a hand edit, a torn write); only the transformer knows that, so (a) as a null check in the orchestrator drops the fallback in exactly the case it exists for, and a thunk makes the pure transformer do i/o. the cost of (b) is one stat per queued record, microseconds against the ~200 ms node start the cold read already pays
- **rework**: clean — one param shape, one call site
- **confidence**: 85%
- **where**: item 35, `getOneRadioTaskRecordAge.ts`, `asRadioTaskRecordAge.ts`
- **verdict**: —
