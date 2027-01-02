---
rework: clean
revoke: two-way
disputes: enroll-verif-snapshot-coverage/i004/nitpick.2, enroll-verif-snapshot-coverage/i004/nitpick.3, enroll-verif-snapshot-coverage/i004/nitpick.4
confidence: 75%
verdict: null
---
# a snapshot of the render covers each refusal the render prints

## the fork

the snapshot lane lists three gaps in the cli snapshots: nine refusals of the judges asserted by fragment at the integration level; the
`--from` refusals that only a unit test reaches; and the vision case of an approval that is dismissed. the fork:

- a. dispute them: each is covered by one snapshot of the render, plus an assertion on the words
- b. concede each and snap each refusal at the cli

## taken

a, and it is disputed, for each of the three.

- nitpick.2: every refusal is printed by one function, `asShipVerdictOutput`, whose four variants are snapped in the layout test
  and at the cli for each mechanism. the words of each refusal are asserted at the integration level, where a reworded refusal turns
  a test red. a snapshot per refusal adds a file a reviewer reads for the same render.
- nitpick.3: the clash, the file shape, and the absent file are snapped at the cli (`[t0]` to `[t2]` of the from-cascade test);
  the rest are arguments of one parser, asserted in its unit test.
- nitpick.4: the judge reads each review by its status, so a dismissed approval is a review that is no approval, the same read as one
  that is absent. the journey walks the refusal live; the dismissal is one input of `getPullApproval`, covered in its unit test.

- reachable: yes. a reworded refusal of a judge would not show as a snapshot diff.
- rational: no. each refusal has an assertion on its words, and the render of all is snapped.
- relevant: no. `rule.require.contract-snapshot-exhaustiveness` asks a snapshot per variant of a contract, and the variants of the
  render are snapped.
- baseless: no. the snapshot files and the integration cases were read.
- reckless: no. a wrong dispute leaves a refusal without a snapshot, and a snapshot is one test line to add.
- orphaned: no. none, a later snapshot adds to the file.

## rework, why

clean: a test line and a snapshot entry each.

## revoke, why

two-way: a snapshot is read by the next writer, and no record keeps it.

## confidence, why low

75%: the lane grades each variant a caller meets, and a reviewer may weigh the nine above the render.

## where

`blackbox/role=behaver/skill.route.ship.judge.cli.acceptance.test.ts`, `src/domain.operations/route/ship/getShipVerdict.integration.test.ts`.
