# F30 — the exchange's loops absorb a fault into a named log line, never a throw

## .the fork

four catches in the exchange take any error, write it to the exchange log, and carry on:
the forest read in a reconcile, the reconcile itself, the take of one entry, and a tether open.

- **a.** allowlist the known classes (ssh exit, absent forest) and rethrow the rest
- **b.** keep the catch-all at each loop boundary, with the cause named in the log and a retry

## .taken — b

- the exchange is the laptop's only inbound phone. a rethrow from any of these four ends the
  process, and with it every tether, until a human runs `phone.daemon set` again
- no catch hides the fault: each writes its full cause to `phone.exchange/exchange.log`, with the
  cure where one is known (`check it: rhx git.grove.list`, the tailnet line, `git.grove.wake`)
- no catch claims a false success. each keeps the system where it was: a failed forest read keeps
  the tethers (i013, clamped at `setPhoneExchangeTethers` [case2]); a failed take leaves the entry
  unacked, so the next dial offers it again (i005); a failed open is redialed with backoff. the
  failhide rule's harm (a defect reads as success) does not occur
- the set of faults a long-lived loop meets is open (fs, ssh, a peer's bad bytes); an allowlist
  would turn the first unlisted one into an outage

## .rework — clean

wrap each catch in an allowlist; a few lines per site.

## .confidence — 80%

## .where

- `src/domain.operations/phone/exchange/setPhoneExchangeTethers.ts:31`
- `src/domain.operations/phone/exchange/runPhoneExchange.ts:58`
- `src/domain.operations/phone/exchange/runPhoneTether.ts:120, 138`

## .verdict

—
