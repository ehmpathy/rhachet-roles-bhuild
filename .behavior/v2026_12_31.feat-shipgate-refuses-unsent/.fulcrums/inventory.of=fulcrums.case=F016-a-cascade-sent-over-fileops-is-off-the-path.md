---
rework: clean
revoke: two-way
disputes: enroll-verif-snapshot-coverage/i004/blocker.1
confidence: 80%
verdict: null
---
# a cascade sent over os.fileops is off the path the judge prints

## the fork

`radio.task.push --from` writes `owner/repo#<exid>` into the cascade, and the judge reads `#<issue number>`. over `os.fileops` the
exid is eight hex characters, so `dispatched?` reads that task as not found. the fork:

- a. dispute it: the print of the judge leads to gh.issues, and os.fileops is a deliberate flag
- b. refuse `--from` over os.fileops

## taken

a, and it is disputed. the send line `dispatched?` prints is `rhx radio.task.push --from <file>` with no `--via`, and the default
channel is gh.issues, whose exid is an issue number. a driver who follows the printed fix never meets os.fileops; one who types
`--via os.fileops` beside `--from` chose a channel that makes no issue. the acceptance test of `--from` uses os.fileops as the one
channel with no github in the way, so b would cost that test its harness.

- reachable: no. the printed fix never names os.fileops; only a typed `--via os.fileops` reaches it.
- rational: no. a cascade is sent to the issues of a repo, and no route of this repo sends one through a file queue.
- relevant: yes. the judge would read that task as not found, so the refusal would be false for that driver.
- baseless: no. the print of the send line was read in `getShipVerdict.ts`, and the write-back in `radioTaskPush.ts`.
- reckless: no. a wrong dispute costs a false refusal at the last stone, and its cure is one edit of `task:`.
- orphaned: no. none, the refusal of `--from` over os.fileops can follow later.

## rework, why

clean: one refusal in `radioTaskPush.ts`, and the harness of one test.

## revoke, why

two-way: no record outside the file of the cascade is written.

## confidence, why low

80%: a live case of gh.issues with a credential would prove the write-back, and cicd runs only the reads of the judge.

## where

`src/contract/cli/radioTaskPush.ts` (the write-back), `src/domain.operations/route/ship/getShipVerdict.ts` (the send line).
