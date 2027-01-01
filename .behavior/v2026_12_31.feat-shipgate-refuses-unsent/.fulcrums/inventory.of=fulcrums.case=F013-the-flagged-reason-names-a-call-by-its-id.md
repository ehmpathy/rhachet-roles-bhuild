---
rework: clean
revoke: two-way
disputes: enroll-verif-snapshot-blemishes/i003/nitpick.6
confidence: 80%
verdict: null
---
# the reason of `flagged?` names each owed call by its id, and the written description carries its title

## the fork

`flagged?` refuses while an unsure dispute or an unruled one-way call is not named in the pull. its reason can:

- a. name each call by its id, and write the whole description, with each call and its title, into a file the fix line names
- b. name each call by its id and its title in the reason itself

## taken

a, and it is disputed. the reason names each id, and the fix line is one command that sets the pull body from the written file. that
file carries each call with its title, so the reader who acts copies a file and edits a line. a title in the reason would grow the
reason by one phrase per call, against the one-line reason that F009 settled.

- reachable: yes. a reader sees the id with no title in the reason.
- rational: no. the next step is the written file, which names each title, and the reader never types an id by hand.
- relevant: no. the rule asks the refusal to say what to name, and the fix line and its file say it.
- baseless: no. the refusal writes the description file, as `[t7]` of the judge cli test shows.
- reckless: no. a title in the reason is a small change later.
- orphaned: no. none, the reason is left as it reads.

## rework, why

clean: one phrase per call in one builder.

## revoke, why

two-way: a reason line is read by the next run, and no record keeps it.

## confidence, why low

80%: a reader may want the title where the id is, with no file open.

## where

`src/domain.operations/route/ship/getShipVerdict.ts`, the `flagged?` judge.
