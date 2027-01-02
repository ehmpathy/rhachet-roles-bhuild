---
rework: clean
revoke: two-way
confidence: 85%
verdict: null
---
# the lines of a verdict nest under its reason, as children of the last branch

## the fork

a verdict prints `passed:` then `reason:`, and below them a list (each problem, a fix, a command). the list can be:

- a. left as it was: a gutter `│` under the reason, each list line a bare `│  text`, and the last line lifted to the
  outer `└─`. a problem list then ends with no branch of its own, and its last line reads as a peer of `passed:`
- b. nested: the reason is the last branch of the verdict, and its lines sit one level in, each a branch, the last one
  ended with `└─`

## taken

b. two reviewers read a in the snapshots as a broken tree. b is a well-formed tree by the grammar of the role, and the
guard reads `passed:` and `reason:` by text, so the form change cannot move the verdict it reads.

## rework, why

clean: one function of `asShipVerdictOutput.ts`, its layout test, and the snapshots it feeds. no caller reads the glyphs.

## revoke, why

two-way: the output is read by a driver at the moment, and no record keeps it.

## confidence, why low

85%: a blank gutter between two runs of lines stays a bare `│` inside the children, and a send line still runs past
100 columns (F008), so a reader may still see the tree as loose.

## where

`src/domain.operations/route/ship/asShipVerdictOutput.ts`, `asTreeLines`; the samples are in `1.vision.yield.md`.
