# define.behavior

> **a behavior is the effect that emerges when a mechanism is engaged.**

a **mechanism** is **brainless** (a riverbed, a checkout) or **brainfull** (a human, a robot). at the root
both are mechanisms, so what someone does by hand is a behavior as much as what code does.

| the mechanism | | engaged by | the behavior |
|---|---|---|---|
| a riverbed | brainless | heavy rain | the town floods |
| a checkout | brainless | a double click | the surfer is charged twice |
| a clerk at the desk | brainfull | "a lesson at nine, please" | her lesson is reserved |
| a crowd | brainfull | an alarm | everyone runs |

a mechanism at rest has no effect. so the behavior is in neither the mechanism nor what engaged it: it
emerges from the two. nobody has to want it, or even see it.

⇒ change the mechanism and keep the effect, and it is the same behavior: a refactor, or a desk clerk
replaced by a site. whatever we build, we build for its behavior; code is only one means.

## .to craft one: down from why, then back up

a behaver takes a behavior from wished to real:

| | down | back up |
|---|---|---|
| **why** we want the effect | wish | the wish, fulfilled |
| **what** the effect is | vision | verification: engage it, and watch for the effect |
| **how** it emerges: the mechanism | blueprint | execution: make the mechanism |

each step up answers the step across from it. the phases belong to the craft, never to the behavior: a
flood has none.

## .behaviors are made of behaviors

the how of one is the why of those inside it. to remind a surfer, the system finds tomorrow's lessons and
sends a text; each of those is a whole behavior too.

- **surbehavior** — a behavior decomposed into tasks, because it is too big for each subbehavior to get
  enough focus, or because it spans separate release boundaries. its effect emerges from its subbehaviors
  together; no one of them contains it
- **subbehavior** — a whole behavior that one task spawns. a task may spawn none

`sur` and `sub` say where a behavior sits, so one behavior can be both.

a **route** is any set of stones walked in order; to craft a behavior is one use of it. say `behavior` or
`route`, never `behavior route`.
