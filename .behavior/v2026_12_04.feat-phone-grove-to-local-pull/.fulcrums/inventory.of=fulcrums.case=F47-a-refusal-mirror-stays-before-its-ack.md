# F47 — a refusal's mirror stays before its ack, so a slow mirror delays the entries behind it

## .the fork

r011 round 3, nitpick.4: takes run one at a time per tether. a refusal whose mirror goes by ssh
delays every later entry on that tether until the mirror returns or its call times out.

- **a.** ack first, then mirror; or log a span line when one take runs long
- **b.** keep the order: the take completes, mirror and all, before its ack goes up

## .taken — b

- the delay is bounded by the ssh call timeout, and no entry is lost
- a refusal is rare: it needs a misfiled entry or an absent tree on the laptop
- an ack before the mirror publishes the take while its out copy is still unfinished. the round-2
  ack-race fix closed that order, and a lost mirror is healed by the mirror outbox (F37), not by a
  second order inside the tether

## .rework — clean

either cure sits inside the entry chain of `runOneTetherLife`: a span log line, or a reorder of
two awaits.

## .confidence — 75%

## .where

- `src/domain.operations/phone/exchange/runPhoneTether.ts`
- `src/domain.operations/phone/exchange/setPhoneSpoolEntryIntoInbox.ts`

## .verdict

—
