# F3 — bundle age from the clone's `spawnedAt` and the tree's `bin/*.bc` mtime

## .the fork

- **A** — ask rhachet to report bundle staleness in `clone list --output json`, and wait
- **B** — read it here: `spawnedAt`, which `clone list --output json` already prints per clone,
  against the newest mtime of the tree's `node_modules/rhachet/bin/*.bc`
- **C** — a static hint on every `focus-unrecognized` reason, with no detection

## .taken — B, plus a reseed dream for A

- the wish asks the reason to *name* a stale clone; C names it on every clone, which is noise
- B lands this round; A is the right long-term home, so it is dispatched

## .rework

clean: the bundle read is one sdk method (`getBundleWrittenAt`); when rhachet exposes the field,
the method reads it instead.

## .confidence — 80%, why not higher

the start time is rhachet's own json contract. the `bin/*.bc` layout is not: rhachet does not
promise it. an absent bin dir or an unread stamp yields "unknown", and the reason stays as today —
never a false stale claim. a reinstall of the same bytes moves the mtime too, so the clause claims
only "started before … was last written".

## .where

`src/access/sdks/sdkRhachetClone.ts` (`getAllClones` · `getBundleWrittenAt`);
`src/domain.operations/phone/daemon/getOnePhoneSayOutcomeChecked.ts`
