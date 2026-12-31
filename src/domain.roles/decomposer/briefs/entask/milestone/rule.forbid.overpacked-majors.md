# rule.forbid.overpacked-majors

> **a major names ONE behavioral accomplishment. work that serves a second accomplishment is a
> second major, never a minor packed under the first.**

`define.entaskment` says a major is a condition a human checks and says "that works now". a major
that carries two such conditions has no one moment a human can check: half of it can work while the
other half has not begun, and its title has to list them both.

## .the test

> **read the major's title and `.what` aloud. does it name one condition, or a list joined by "and"?**

- one condition → it fits
- a list of conditions, each a human could check alone → split them, one major each
- a list whose parts only work together → it is one condition; name that condition, not its parts

the source of the conditions is the wish and its blueprint. when the blueprint names its own moves or
objectives (e.g. see it, pre-fund it, bound it, improve it, offload it), each move earns at least
one major; no major spans two moves.

## .the shapes

| 👎 overpacked | 👍 instead |
|---|---|
| a major titled "X widens and Y runs" | two majors, X and Y, in dependency order |
| a last major that collects every task after the first slice | one major per accomplishment left; the grab bag hid them |
| a major whose minors each serve a different objective of the blueprint | each objective its own major |
| a tasktree with fewer majors than the blueprint has moves | a move with no major is a move nobody will check |
| a capability the wish needs on its own (e.g. onboard an instructor) buried as a hand act or a minor of a later major | its own task, in the earliest major it serves |

## .the bound — not a call to split every minor

a major may carry many minors and many repos, as long as every minor serves its one condition. the
rule binds the count of accomplishments per major, never the count of tasks.

## .enforcement

- a major whose title or `.what` names two or more accomplishments a human could check apart = **blocker**
- a blueprint move with no major of its own = **blocker**
- a major title that lists its parts where one named condition would serve = **nitpick**

## .demos

- `rule.forbid.overpacked-majors.demo=sandpine-m3-grab-bag.md` — a three-major tasktree whose M3 packed
  four of the blueprint's five moves, recut into seven

## .see also

- `define.entaskment` — what a major is
- `howto.decompose-into-a-tasktree` — sliced vs cutover majors
- `rule.require.dependency-order-at-every-level` — the order the split majors take
