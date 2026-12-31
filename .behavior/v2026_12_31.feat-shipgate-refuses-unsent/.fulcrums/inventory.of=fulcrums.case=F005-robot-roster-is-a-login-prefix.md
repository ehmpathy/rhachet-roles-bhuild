---
rework: clean
revoke: two-way
confidence: 70%
verdict: null
---
# `pull-approved?` treats a login that opens with `seaturtle` as a robot

## the fork

ehmpathy counts a reviewer only when the login is not on its seaturtle robot roster. that roster
is read by an ehmpathy function that this package cannot call. two ways to stand in:

- a. a login that opens with `seaturtle`, or has `[bot]`, is a robot
- b. read the roster from ehmpathy's keyrack file, which ties this judge to its layout

## taken

a, until ehmpathy exposes the roster read (`CR002`).

## rework, why

clean: the one `robots` list is built in one place of `judgeShip.ts`. a swap is one line.

## revoke, why

two-way: naught is sent or stored; a wrong call refuses or passes one pull, and a rerun reads again.

## confidence, why low

70%: a human reviewer whose login opens with `seaturtle` would not count, and a robot with another
prefix would. neither has been seen, and the roster is short.

## where

`src/domain.operations/route/ship/judgeShip.ts`, `judgeApproved`.
