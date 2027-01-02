---
rework: clean
revoke: two-way
disputes: enroll-verif-test-intent/i003/blocker.3
confidence: 95%
verdict: null
---
# the boot budget of the behaver role stays at 4000

## the fork

the behaver boot grew by one readme line and one skill entry for `route.ship.judge`. the budget can:

- a. stay at 4000
- b. go back to 3900, the value before this pull

## taken

a, and it is disputed. the clamp `roleArtifacts.integration.test.ts` boots the role at a linked copy, and at a budget of 3900 it
went red: the linked boot measured 3,911 tokens, 11 over. at 4000 the clamp is green (70 tests pass). the reviewer read the
src layout (3,836), which the linked render exceeds by the cost of the link.

- reachable: no. a budget of 3900 cannot fit the boot this pull ships, and the clamp proves it.
- rational: no. the clamp was run at both values, red at 3900 and green at 4000.
- relevant: no. the lock guards the boot from growth with no cause; the growth here is the two lines this pull adds.
- baseless: no. the clamp was run at 3900, and its red was read.
- reckless: no. a raise sits in the diff, for review, and a revert is one number.
- orphaned: no. none, the raise leaves no work behind.

## rework, why

clean: one number in `boot.yml`.

## revoke, why

two-way: a budget is one line, and a later pull can lower it.

## confidence, why low

95%: the clamp was run at both values.

## where

`src/domain.roles/behaver/boot.yml`, `budget.tokens`.
