# F6 — a mis-wired seam call exits 1

## .the fork

- **A**: in `--when gate.release`, an unread flag, or a seam flag whose value sits outside its set, is a `MalfunctionError`: exit 1, the flag and the owed call named. an absent seam flag is fine: the verdict depends on none of them
- **B**: keep the queue's convention: an unread flag is a `ConstraintError`, exit 2

## .taken

A. the seam reads exit 2 as "the tree blocks; stdout names the fix" (#1763). a `ConstraintError` prints to stderr (`contract/cli/index.ts` 32–53), so under B the release tree would show a refusal with no fix, and a clone would hunt for a queued task that does not exist. under A the seam shows a malfunction, which is the truth: the gate could not answer the call it got. the release stops in both, so A loses no safety.

## .rework

clean: one error class, in one mode.

## .confidence — 80%, why low

it splits one convention: every other queue verb exits 2 on an unread flag. a direct reader (`case=8`) who mistypes a flag gets exit 1 too, which reads as "the system must fix" when the caller must.

## .where

`1.vision.yield.md` § the contract, § the stdout gallery · `1.vision.experience.case=_` D6

## .verdict

open
