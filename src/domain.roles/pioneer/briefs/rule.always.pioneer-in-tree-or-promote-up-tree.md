# rule.always.pioneer-in-tree-or-promote-up-tree

> **a pioneered path lands by one of two routes. in-tree: edit it where you stand, live at once. up-tree: promote it into its owner package, under the owner repo's review. a third path proves a change built apart: trial-install its exact built commit into a trial tree, then revert. it lands naught; it proves.**

| route | where the edit lands | live when | gate |
|---|---|---|---|
| **in-tree** | through the role link in your own seat's tree (it resolves to the main checkout), or a pnpm patch in the tree that needs it, or a proposal file beside it | the moment it is written: every tree that links the role reads it on its next boot | none. no new tree, no pr, no merge |
| **up-tree** | a pr to the owner package (rhachet-roles-bhuild, rhachet-roles-ehmpathy, …) | at its release | the owner repo's review, every comment answered |
| **trial (build apart, then install)** | naught lands: the built commit of a promote pr, or of a large pavement built in its own tree of the owner package, is installed into a trial tree, proven, and reverted | only in the trial tree, until the revert | the trial precedes the human's review of the pr; never a live seat, never committed, pinned to a sha (`rule.always.trial-a-built-commit-before-review`) |

## .the cues

| when… | then… |
|---|---|
| the role is a package role (a role a linked package ships) | the in-tree edit is a **mod** in `.agent/repo=.mods/role=<role>/` (`rule.always.pioneer-a-package-role-change-as-a-mod`), live on the next render |
| a role brief or skill in this repo needs a change | in-tree: a subagent of your seat edits it through the link, this turn — never a handoff to another seat |
| you would sprout a crew tree to change a linked role | 🔴 no. a crew tree builds on origin/main, so its edit is live nowhere until a merge, and it reds on what the checkout holds and origin/main lacks |
| the in-tree path is proven | up-tree: dispatch its promotion to the owner package |
| you wait on a merge for a role change to take effect | the route is wrong. move it in-tree |
| a promote pr is built and its crew calls it ready | trial: install its head sha into a trial tree and prove the seat runs on it, before it joins the human's queue |
| a new pavement is too large for a pnpm patch (many files, new skills, a build step) | build it in its own tree of the owner package, then trial-install its built commit; the small diff stays a pnpm patch |

| a defect sits in the repo your seat runs in | fix it in-tree this turn (a subagent builds, clamps, tests it); never dispatch it to the same repo, hand it sideways, or park it |
| a live pile of edits is ready to land | land by behavior, never in bulk by dir: one small pr per behavior, with every file its tests read, merged on green. re-cut a backlog from the live pile |
| an in-tree edit goes through a link that is shared | it is live at once and owes a reviewed path to its owner: keep the link, and put each write in a tree with its own pr |
| you carry a pile up-tree | the carry owns only its patch, byte-equal to the live copy (`howto.promote-a-pioneered-path`, the carry) |

## .the order

in-tree first, proven, then up-tree. the up-tree task, issue, or pr is filed only once the proof passed; filed mid-build = **blocker** (`howto.promote-a-pioneered-path`).

## .the bound

in-tree skips no human gate: commit quota, credential, prod write, and release stay where they are. it skips only a review the path never needed, because naught ships until it goes up-tree.

## .the peers

the route is the pioneer's job and no more. which role owns the root cause, which layer and repo hold the fix, and one-off or tool-wide: a role that reads and doubts the cure names these, and hands the pioneer the owner, layer, repo, and grain. the act at the owner's published file is the act of a role that cures at the owner. the pioneer takes the owner as given, picks in-tree or up-tree, and names the seam and the switch (`rule.always.design-the-promotion-path-before-you-pioneer`); it hands back the promoted cure.

## .enforcement

- a crew tree sprouted to change a linked role = **blocker**
- an in-tree role change held for a merge or a review = **blocker**
- an up-tree promotion released without the owner repo's review = **blocker**
- an up-tree task filed before the proof passed = **blocker**

the cost when it is missed: rows parked a week at a human review gate for role changes that were live the moment a seat wrote them through the link.

---

written by human + beaver 🦫
