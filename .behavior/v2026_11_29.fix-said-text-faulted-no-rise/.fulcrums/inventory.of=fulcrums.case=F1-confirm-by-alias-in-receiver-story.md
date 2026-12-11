# F1 — confirm delivery by the said alias in the receiver story

## .the fork

- **A** — fix the rise in rhachet: count the turn the text began as the rise (the wish's first
  option). the defect lives there: `getCloneSubmittedCount` matches the whole json-escaped text,
  so any reformat of a long paste misses
- **B** — in this repo, on `absent` or `unreadable`, read the receiver's story via
  `rhachet clone get @:<clone> --what story --output json` and look for the header line the
  phone itself wrote: `🦫🔔 text <alias> from`

## .taken — B, plus a reseed dream for A

- the wish names B as an equal option
- B fixes every live clone at once: the observe loop and the story read both run client-side, in
  the rhachet this package pins, so an old-bundle receiver is covered too
- the header line is one line, so it survives any paste reformat that defeats A's needle. the
  alias alone is only 8 hex and can collide in a long story, so the needle is the whole header
  line (alias plus full sender address), over the user turns since the say began
- A still matters for every other `clone say` caller, so it is dispatched upstream, not dropped

## .rework

clean: one transformer call in the settle path. if rhachet ships A, B becomes a fallback that
rarely fires; delete it or keep it, no ripple.

## .confidence — 85%, why not higher

the 07a6b127 transcript was not read (it sits in another tree, which the hooks block a direct
read of), so the needle mismatch is inferred from code, not observed. B's fix stands either way:
it reads the alias, not the needle.

## .where

`src/domain.operations/phone/daemon/setPhoneDeliveriesOfTree.ts` → `setOnePhoneDeliverySaid`;
`src/access/sdks/sdkRhachetClone.ts` gains `getStory`.
