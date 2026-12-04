# F09 — a grove's tree daemon also pulls its peer groves, and never rests

## .the fork

F03 keeps a daemon awake while its forest names a grove, and pulls each named grove every 15s. a
laptop's forest names the groves it reaches; a grove's forest names its peer groves too.

- A: as built — every daemon pulls every grove its forest names, laptop or grove
- B: pull only where a machine opts in: the laptop's `phone.daemon set --pull` writes a marker the
  daemon reads; a grove never sets it

## .taken: A, as the vision drew it

- the approved vision says F03 with no laptop/grove split, and the director approved it
- the cost is bounded: one ssh per peer grove per 15s per woken tree, over a shared connection, and
  each pull of a peer that pushes finds an empty spool
- the harm is resource noise, not a wrong text: no text is lost, duplicated, or misrouted

## .rework: clean

a gate before `setPhonePullsOfTree` in `runPhoneDaemon.ts`, plus the same gate in `isTreeQuiet`;
one cli option. no contract a caller reads changes.

## .confidence: 60%

the immortal daemon on a grove is a real cost the vision did not weigh. B (opt-in) is likely the
better shape; it waits on the director, since it adds a step to the laptop's setup.

## .where

`src/domain.operations/phone/daemon/runPhoneDaemon.ts`, `isTreeQuiet` and the pull gate in
`setPhoneTicksUntilRest`.

## .verdict

ratified by the director as built for this pr: a daemon never idles while its forest names a grove. the follow-up (dream phone-pull-scale-hazards) names its cost: trees x groves of ssh per 15s, a log line per dead grove per pull, and a daemon for a deleted tree.