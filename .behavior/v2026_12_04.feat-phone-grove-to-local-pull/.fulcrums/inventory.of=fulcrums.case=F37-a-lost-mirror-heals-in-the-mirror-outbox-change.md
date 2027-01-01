# F37 — a lost mirror heals in a mirror-outbox change, not in the tether

## .the fork

r011 blocker.3: a mirror that fails is logged and dropped; past the 24h receipt sweep the sender's
out copy reads QUEUED `spooled for <laptop>` for good.

- **a.** converge the out copy from the receipt now, on the spool path alone
- **b.** leave the mirror as #572 shipped it; catch a convergence for every mirror path as a dream

## .taken — b

- the gap is the mirror's, not the tether's: the push path from #572 drops a failed mirror the same
  way. a repair on the spool path alone leaves two mirror paths with two rules
- inside the receipt's day the sender sees the truth: `get` reads `taken by`, `del` refuses as taken
- no text is lost or said twice; the harm is a stale status line past a day
- dream: `.dream/v2026_12_20.feat.phone-mirror-converges-from-receipt.md`

## .rework — clean

the convergence is a new tick step in the tree daemon; no extant contract moves.

## .confidence — 75%

## .where

- `src/domain.operations/phone/text/setPhoneTextOutMirror.ts`

## .verdict

—
