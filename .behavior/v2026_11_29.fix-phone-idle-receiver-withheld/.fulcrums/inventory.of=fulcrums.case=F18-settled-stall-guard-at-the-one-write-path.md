# F18 — "a settled text carries no stall mark" is enforced at the one write path, not a typed union

- **fork:** (a) the dao refuses a settled, stalled record at `asRecordJson`, the one path every record write takes · (b) a discriminated-union input to `set`, plus a refusal in `PhoneTextRecord`'s construction, as r011 i005 blocker.2 asks
- **taken:** (a)
  - every record write in the phone goes through `daoPhoneMailbox.set` → `asRecordJson`, so no path skips the guard: abstraction enforcement by one write path (`define.constraint.grain=enforcement`)
  - the guard runs before the write, so a wrong record never lands; a crash mid-settle leaves the text QUEUED with its claim, which the next tick retries
  - (b) reshapes `set` and its ~10 settle callers, and `PhoneTextRecord` is a shared shape older peers read; a refusal at construction would also reject a record read from a buggy older peer, where the read path today degrades it to unreadable and skips it
- **evidence:** `daoPhoneMailbox/index.integration.test.ts` case9 (a DELIVERED, stalled set is refused, the record unchanged)
- **rework:** clean. a union input is a type change at the callers; no data shape moves
- **confidence:** 75%
- **where:** `src/access/daos/daoPhoneMailbox/index.ts` (`asRecordJson`)
- **verdict:** —
