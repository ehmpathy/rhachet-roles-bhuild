---
rework: clean
revoke: two-way
disputes: ergo-acceptance-journey-coverage/i003/blocker.3
confidence: 70%
verdict: null
---
# the judge journey asserts the gate, and the judge cli test snaps the text

## the fork

the ship judge journey walks each judge under the bhrain driver: refused, then passed. it can:

- a. snap the whole output of each driver call, masked
- b. assert the gate (the code, the phrase a reader acts on), and leave the text of each verdict to the cli snapshots

## taken

b, and it is disputed. the text of a verdict is the judge's own, and `skill.route.ship.judge.cli.acceptance.test.ts` snaps it
for each mechanism and each fault, under the same stand-ins. the driver's wrap of that text is the driver's own output: it
carries run paths, hashes, and stone lines that change by run, and a snapshot of it would lock bhrain's layout more than this
repo's contract.

- reachable: yes. the journey has no snapshot of its own.
- rational: yes. a change to the wrap shows in no snapshot here.
- relevant: no. the text this pull ships is snapped once, at the cli, and the journey asserts the gate it connects: the code, the refusal phrase, and `passage = allowed`.
- baseless: no. the cli test and the journey were read; each verdict text is in the cli snapshot file.
- reckless: no. a snapshot of the journey can be added later at the cost of a mask.
- orphaned: no. none, the snapshot is left out for the wrap of another repo's driver.

## rework, why

clean: one snapshot per driver call, with the masks, in one file.

## revoke, why

two-way: a test file is read by the next writer, and no record keeps it.

## confidence, why low

70%: the rule asks a snapshot per journey, and a reader may weigh its letter over the cost reason.

## where

`blackbox/role=behaver/skill.route.ship.judge.journey.acceptance.test.ts`.
