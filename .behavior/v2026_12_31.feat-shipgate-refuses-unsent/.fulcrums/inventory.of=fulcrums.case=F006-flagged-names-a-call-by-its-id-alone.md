---
rework: clean
revoke: two-way
confidence: 80%
verdict: null
---
# `flagged?` checks that the pull names a call by its id, and not by its confidence

## the fork

the wish says the description names each call "by its fulcrum and its confidence", and refuses a call that is named with another confidence. two ways to read that:

- a. check the id alone, so a driver may keep prose beside it, and a confidence that moves is read by the reviewer
- b. check the id and the confidence in a table of four columns, and refuse a mismatch

## taken

a. the approved vision shows the id alone, and the section is a list of the calls with a link each.

## rework, why

clean: the check is one match in `judgeFlagged`, and the table is a change of `asPullBodyWithCalls`.

## revoke, why

two-way: the check reads a pull and writes a draft; a change of it refuses or passes one pull, and a rerun reads again.

## confidence, why low

80%: the wish names the confidence, and a reader of the pull may trust a stale number. the vision, which the sponsor approved, dropped it.

## where

`src/domain.operations/route/ship/getShipVerdict.ts`, `judgeFlagged`.
