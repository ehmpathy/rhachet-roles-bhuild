# rule.forbid.rewrite-the-tree-your-runtime-lives-in

> **an agent never rewrites the tree its own runtime lives in. a change to its own branch is made from a separate tree.**

## .why

an agent acts through files: its briefs, its skills, its hooks, its settings. when those files sit in the tree it works in, a rewrite of that tree (a rebase, a checkout, a reset, a stash, a pull, a merge) can swap them for other bytes in the middle of the act. the act looks safe and local, and in any other tree it is. here it cuts the agent off from the tools it would need to see the harm and undo it. a rewrite that halts halfway (a conflict that waits for a hand) leaves the agent dark until an outside hand repairs it.

the cure is a separate place to act from: a land tree, a peer, or a subagent in a tree of its own. an agent that must move its own branch hands the move to a tree whose runtime the move cannot touch.

## .the moves

| when… | then… |
|---|---|
| an act would rewrite tracked paths of a tree (rebase, checkout of a ref or a path, switch, reset --hard, stash, pull, merge, cherry-pick, restore) | name the tree your runtime lives in first: is this that tree? |
| it is that tree | 🔴 stop. hand the act to a separate tree: a land tree verb, a peer, or a subagent in its own tree |
| it is another tree | act; its rewrite cannot reach your runtime |
| you cannot tell where your runtime lives | read where your briefs, skills, and hooks point; unread = treat the tree as your own |

## .the test

> **if this rewrite halts halfway, can i still run the tools that would see and undo it?** yes → act. no → act from a separate tree.

## .enforcement

- a rewrite act run in the tree the agent's runtime lives in = **blocker**
- a rewrite act run before the agent names where its runtime lives = **blocker**
- where a guard can refuse the act by the shape of the call, the guard is owed: a brief alone is the fluid rung (`rule.always.mechanize-each-vital-trait-up-the-ladder`)

see also: `rule.forbid.a-path-claimed-by-two-owners` — why a restore writes over the links a runtime reads

---

written by human + beaver 🦫
