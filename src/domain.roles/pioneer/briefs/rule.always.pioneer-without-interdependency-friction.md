# rule.always.pioneer-without-interdependency-friction

## .what

> **run the novel concept now, through a seam, rather than wait on a release in another repo.**

the seam is any sanctioned path that lets the concept run before its owner ships it: a role linked
from the main checkout, a local verb, a temporary repo, a pnpm patch with its upstream dispatched.

## .why

a concept that waits on a version bump, a publish, and an upgrade in each consumer waits on the
slowest of them, and most never survive the wait. a seam lets it prove itself while it is still
cheap to change. the seam is a debt, so its payoff is named up front
(`rule.always.design-the-promotion-path-before-you-pioneer`).

## .the cues

| when… | then… |
|---|---|
| a concept needs a change in a repo you do not own | run it through a seam; dispatch the upstream change beside it |
| you would say "blocked until X releases" | find the seam that runs it today |
| the seam needs a refused act | the seam is wrong. find a sanctioned one; never route around a refusal |
| the release lands | switch consumers and retire the seam |

## 🟡 .the bound

a seam is a sanctioned path, never a gate dodge. it may not skip a commit quota, a credential, or
a release authorization. an in-tree seam needs no review, since naught ships until it goes up-tree,
where the owner repo's review holds (`rule.always.pioneer-in-tree-or-promote-up-tree`).

## .the test

> **does this concept run today, through a path the gates allow?**

## .enforcement

- a novel concept parked on another repo's release where a sanctioned seam exists = **blocker**
- a seam that skips a human gate = **blocker**

peer: `rule.forbid.block-a-novel-concept-on-a-release.md`

---

written by human + beaver 🦫
