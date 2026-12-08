# F13 — `spawnedAt` is proven by the roster schema, not against a live rhachet roster

- **fork:** (a) prove the parse by the schema and a fixture of rhachet's json shape · (b) prove it against real `rhachet clone list` output, as r008 nitpick.4 asks
- **taken:** (a). a real roster needs an enrolled clone in the tree. the integration suite runs in ci with an empty roster, so a live read proves only `[]`, never a `spawnedAt` value. the field is optional and nullable in the schema (`z.string().nullable().optional()`), so a rhachet that omits it reads `null`, and `asPhoneStallCause` then names the cause unread, never a guess. the risk is bounded: a wrong shape degrades to "unread", it never misnames a cause
- **evidence:** `src/access/sdks/sdkRhachetClone.ts:64` (schema), `:183` (cast); `asPhoneStallCause.test.ts` covers the null-spawnedAt case
- **rework:** clean. one more integration case once ci can enroll a clone
- **live check (2026-12-07):** `npx rhachet clone list --output json` on rhachet 1.54.5 emits `"spawnedAt": "<iso instant>"` on each clone — the key and shape the schema reads. a hermetic test of it is out of reach: a clone may not enroll another, and a ci roster is empty
- **confidence:** 90%. the doubt left: a later rhachet renames the key, which degrades to "unread", never a misnamed cause
- **where:** `src/access/sdks/sdkRhachetClone.integration.test.ts`
- **verdict:** —
