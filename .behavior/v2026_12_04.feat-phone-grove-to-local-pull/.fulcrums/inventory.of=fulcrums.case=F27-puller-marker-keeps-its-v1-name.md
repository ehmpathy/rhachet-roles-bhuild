# F27 — the `.puller` marker and its dao verbs keep their v1 name until the wisher picks one

## .the fork

the v1 poll named the grove's reach marker `.puller`, and its dao verbs `isPullerKnown` and
`getOnePullerSeenAt`. the v2 tether retired the poll; the grove reader touches the marker each
heartbeat and before each offer. no release ever shipped the name.

- **a.** rename now to the tether's words: marker `.reached`, `isLaptopKnown`, `getOneLaptopReachedAt`
- **b.** keep the name; fix the headers so none says a poll is the cause; ask the wisher

## .taken — b

- a name in the spool is a file a grove and a laptop must agree on; it is the wisher's word to pick,
  and a pick after review is cheaper than two renames
- the headers that read as the mechanism are fixed, so the old word misleads no one about behavior

## .rework — clean

one sweep, no release carries the name, so no data to migrate and no shim. its reach, counted
after the comments that named the poll as a cause were fixed (those misled, so they did not wait):

- identifiers: the `.puller` marker (reader, dao, 4 test files), the `puller` input of
  `asPhoneSpoolEntryHint`, `isPullerKnown`, `getOnePullerSeenAt`
- test titles and fixture tags: ~40 lines in 6 test files (`before-pull`, `after-pull`, `[t7c]`
  `before the pull`, …); several key snapshots, so the sweep re-snaps and reads each diff

## .confidence — 75%

the 25% is that the wisher would rather the leftover word go now, with no question asked.

## .where

- `src/access/daos/daoPhoneSpool/index.ts` — the verbs and the marker path
- `src/domain.roles/dispatcher/skills/work/phone.spool.read.mjs` — the writer of the marker
- `review/self/for.5.1.execution.from_vision._.has-pruned-backcompat.md` — the open question

## .verdict

—
