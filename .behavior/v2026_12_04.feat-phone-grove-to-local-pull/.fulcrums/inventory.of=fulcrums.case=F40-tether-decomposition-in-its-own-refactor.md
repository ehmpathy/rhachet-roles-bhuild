# F40 — the five tether decomposition items land in a refactor of their own

## .the fork

r011 nitpicks 1–5: one route reader, one wire codec, an sdk split, a shorter `runOneTetherLife`,
and `genReceipt` moved to fixtures.

- **a.** do them now, beside the level-3 behavior fixes
- **b.** catch them as one refactor dream, after this change ships

## .taken — b

- none ships a harm; each is a multi-file move with no behavior change
- a refactor beside the claim, the up-beat, and the re-offer would bury those behavior changes in
  move noise for the next reviewer
- dream: `.dream/v2026_12_20.refactor.phone-tether-decomposition.md`

## .rework — clean

each item is internal; no contract a caller reads moves.

## .confidence — 85%

## .where

- `src/access/sdks/sdkPhoneGrove.ts`
- `src/domain.operations/phone/exchange/runPhoneTether.ts`
- `src/access/daos/daoPhoneSpool/index.ts`

## .verdict

—
