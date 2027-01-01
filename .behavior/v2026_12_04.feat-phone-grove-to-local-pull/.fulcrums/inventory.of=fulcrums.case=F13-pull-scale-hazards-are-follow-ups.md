# F13 — the pull's scale hazards are follow-ups; the per-tree marker is fixed now

## .the fork

two level-3 reviewers raised a set of hazards in the pull, beyond the first build:

- the `.puller` marker is one per grove, so a pull of one tree of a laptop can make an unread entry of another tree read as pulled
- a lost mirror of a REFUSED settle is acked away, so the sender's copy awaits a pull for good
- the pulls run before the local deliveries, in sequence, so dead groves delay a local say
- a dead grove logs a line every pull, an unreadable entry is offered again every pull, and a backlog above the 4MB buffer never drains
- a spool has no age bound, and the pull has no batch cap
- the route is a reason string, and the route decision is made in three places
- the pull gate infers a puller from a named grove, not from a declared role (F09)

A: build all of it in this pr. B: fix the one defect that makes a withdraw lie, and record the rest.

## .taken: B

- fixed now: the marker is per tree (`tree=<t>/.puller`), touched before each entry is read; the grove marker stays only as the route proof. a clamp [t7f] withdraws a text after another tree of the puller pulled. the age line of the thread still reads the grove marker, so it can read fresh while one tree's daemon is down
- recorded, not built: each of the rest is a scale or a failure-domain hazard with a clean rework, none changes a text that is sent today, and together they are a redesign of the pull into a machine-level puller with a per-entry claim. that redesign is the director's to scope (F09 is its first fork)
- the live proof (the real ssh leg) still gates the pr (F06)

## .rework: clean

each is additive to the pull command, the dao, or the loop; no caller is hardened against the present shape.

## .confidence: 70%

the mirror-lost hazard is the one a reader may find costs a real text; it needs the mirror to fail after a pull took the entry.

## .where

`sdkPhoneGrove.ts` `asPullCommand`; `daoPhoneSpool` `isEntryPulled`; `runPhoneDaemon.ts`; `setPhonePullsOfTree.ts`; dream `.dream/v2026_12_04.feat.phone-pull-scale-hazards.md`.

## .verdict

ratified by the director: the machine-level puller is its own change, caught as a dream; the level-3 concerns on it are disputed against this fulcrum, and this pr ships the push repair plus the first pull.