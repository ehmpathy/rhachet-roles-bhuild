# F13 — the unreadable-record fix line loses its dangle

## .the fork

- **A**: keep `repair the record file: valid json, in the shape named above. …` as the dao shipped it, since a locked assertion and snapshot carry it
- **B**: cut `, in the shape named above`, since no line above names a shape, and the gate prints the line on its own stderr

## .taken

B. two reviewers asked for opposite calls on this line: the snapshot-coverage lane graded the dangle a gap in the gate's own output, and the test-intent lane graded the edit a change to a locked assertion. the dangle is a defect a human reads in the gate's stderr, and the cut is three lines (source, dao assertion, acceptance snapshot), each clamped by a test that still locks the new text.

## .rework

clean: a revert restores the three strings in one pass.

## .confidence — 65%, why low

a reviewer weighs a locked assertion above a reword, and the line is dao text that older queue verbs share.

## .where

`src/access/daos/daoRadioTaskRecord/index.ts` · its integration test · peer reports i004 r010 nitpick.2, i005 r010 gap 3, i006 r012 blocker.1

## .verdict

open
