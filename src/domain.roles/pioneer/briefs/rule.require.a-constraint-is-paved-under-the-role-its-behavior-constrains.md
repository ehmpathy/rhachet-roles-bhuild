# rule.require.a-constraint-is-paved-under-the-role-its-behavior-constrains

> **a behavioral constraint is paved under the role whose behavior it constrains. one role per concern, disjoint. a constraint that spans two roles is split into one per role, each a peer of the other. role=any holds none.**

## .why

- a constraint binds an actor. the seat that boots the actor's role is the one that must keep it; an entry in another role is read by seats that cannot break it and missed by the one that can
- role=any reads as "for all", so a constraint there reads as owned by none. no role answers for its enforcement, its census, or its retirement
- disjoint homes make the ownership a lookup: one id, one role, one path. two homes for one id leave two statements that drift apart
- a split per role keeps each statement in the words of its own actor, and the peer link keeps the whole visible

## .how to name the owner

1. the skill that enforces it: the role that owns that skill owns the constraint
2. that skill is shared (a verb of role=any that many roles call): the rule it enforces names the role whose act it guards; that role owns it
3. neither names one role: the constraint spans roles. split it (below)

## .how to split one that spans two roles

- one entry per role, each with its own id, each stated as the act of that role alone
- each entry names the other under `.relies on` or `.backs`, as a peer, never as a parent
- a row that owes the whole cites both ids

## .the test

> **which role's seat could break this constraint by its own act? is the entry under that role, and under no other?**

one role, and the entry sits there → sound. role=any, or two roles for one id → move or split it.

## .peers

- `rule.forbid.blur-a-brief-into-the-wrong-role`: the same law for any brief; this rule is its sharp case for a constraint
- `rule.require.disjoint-roles-in-symbiotic-composition`: disjoint roles, which disjoint constraint homes keep

## .enforcement

- a behavioral constraint under role=any = **blocker**
- one constraint id under two roles = **blocker**
- a constraint that spans two roles, kept as one entry = **blocker**
- a split pair with no peer link = **nitpick**

---

written by human + beaver 🦫
