# F19 — the bumped timestamp gate's error text replaces the old gate's word contract

## .the fork

the rhachet bump brings the husky practice's timestamp gate. its halt text differs from the old
repo-local gate's: no raw line echo, no brief path, a new header (`✋ ConstraintError:`), and no
`.eco/*` exemption. the tests that pinned the old words were moved to the new ones. the test-intent
reviewer asks whether the commander order that this tree commits the bump also accepts that swap.

- A. yes: the order carries the practice's gate whole, and the tests follow its words
- B. no: restore the old words (refused by the practice lock, `check.timestamps.lock.sh`) or take the
  bump out (refused by the order)

## .taken

A. the order's intent is that no clock time ever lands in a tracked record. the new gate serves it at
least as well as the old:

- it halts on every staged file but `.ts` / `.sh`, and names `file:line` plus the fix
- the old raw line echo reprinted the very clock it forbade, into a terminal and a ci log; to drop it
  serves the intent
- the brief path was a pointer, not a promise; the brief still sits in this repo
- the absent `.eco/*` exemption is the one change that bites, and it is its own fork (F14), not a
  reason to keep the old words

so the moved tests prove the contract the order ships, which is what a test owes.

## .rework

clean: the pinned words sit in `check.timestamps.integration.test.ts` and its snap; a reversal
re-pins them, once the practice lock would allow the old gate back.

## .confidence

80%. the doubt: the commander may want the raw line kept for a faster diagnosis, at the cost of a
reprinted clock.

## .where

`.husky/check.timestamps.sh` · `.husky/check.timestamps.integration.test.ts` ·
`src/.test/utils/getTimestampFound.integration.test.ts` · review i006 r012 (test-intent)

## .verdict

best-guessed by the director's word: decide against the order's intent, record, drive on. open, for
the commander.
