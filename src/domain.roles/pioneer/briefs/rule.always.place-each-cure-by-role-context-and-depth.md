# rule.always.place-each-cure-by-role-context-and-depth

> **each cure names where it lands before it lands: the target role, the bounded context, the depth (foundation or application), why that role owns it, and the role it must not land in. a cure with no placement line is a guess about where it belongs.**

## .what

one line per cure, in the solution of an incident record and in any plan or vision that proposes a cure:

```
placement: <role> · <bounded context> · <foundation|application> · <why that role owns it> · not <the role it must not land in>
```

| part | the question | the law it leans on (stated there, never here) |
|---|---|---|
| role | which role's reader acts on this cure, at the moment of need? | `rule.always.pave-each-brief-in-the-role-that-needs-it` (a read of who owns the domain, never habit) |
| bounded context | which context's nouns and operations does the cure bind to? | `rule.require.bounded-contexts` (ehmpathy/mechanic) |
| depth | a foundation (the law with no word of today's domain) or an application (the one act it owes in this domain)? | a razor of the foundation from the application |
| why | why does this role own it, and no peer? | `rule.require.disjoint-roles-in-symbiotic-composition` |
| not | which role would a first thought have picked, and why is it wrong? | the miss this line prevents |

a foundation lands in a general role: one whose readers act across domains (any, achiever, learner, pioneer). an application lands in its domain role and cites its foundation (`cites <role>/<brief>`). a cure that holds both is two cures, and owes two lines. each role the `file:` of the cure lands in owes a line.

## .the three misplacements

| miss | the tell | the cure |
|---|---|---|
| a wrong role | the file lands in a role whose reader never acts on it, or whose seat never boots it | land it in the role that owns the domain; name the role it left in `not` |
| a domain case written into a general role | an application in role=any or in a cross-domain role: every seat pays to boot a case it never meets | land the application in its domain role; the general role keeps the foundation |
| a general law written only as a case | a foundation stated in one domain's words, in a domain role: a second domain meets the defect and finds no law | state the foundation in the general role; keep the case beside it as the application that cites it |

## .the size of a cure in a seat with no craft role

| when… | then… |
|---|---|
| the seat boots no craft role and the cure is a few lines | cure it here, clamped red then green |
| the cure is larger | send it as a task to the tree that owns the tool; code a seat writes is pioneer-grade, and the owner critiques its mechanism and keeps its behavior |
| a grant, a quota bump, or an exemption eases the cost | it may bridge the tick; it never replaces the cure |

## .the test

> **whose reader acts on this cure, in which bounded context, at which depth, and which role would a first thought have wrongly picked?**

any one unanswered: the cure is not placed.

## .the handoff

a role that doubts the owner, layer, and grain of a cure razors its depth; a role that cures at the owner acts there; the learner promotes the class into the reader's role. this law holds the pioneer's half: the placement line is where the promotion path starts, and the pioneer names it before the cure is written (`rule.always.design-the-promotion-path-before-you-pioneer`).

## .enforcement

- a cure with no placement line = **blocker**
- a placement that names a role whose domain does not own the file, or a file in a role no line names = **blocker**
- a domain case in a general role · a general law only as a case · an application that cites no foundation = **blocker**
- a placement with no `not` role, or a `not` role equal to the role = **blocker**
- a bounded context that names none = **nitpick**

peers: `rule.always.pave-each-brief-in-the-role-that-needs-it.md` · `rule.require.disjoint-roles-in-symbiotic-composition.md` · `rule.forbid.blur-a-brief-into-the-wrong-role.md`

---

written by human + beaver 🦫
