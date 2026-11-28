# rule.require.role-dependencies-point-one-way

> **role packages compose in one direction. a package that composes another may name it; the composed package never names its composer.** if package A composes package B, a role of A may call a verb or brief of B, and no verb, brief, guard, or template of B names a role, verb, or route kind of A.

## .why

a composed package ships to every composer. a name of one composer inside it breaks every other composer, and makes the two packages release together. the direction is what lets each release alone.

## .how a generic tool still reaches a specific one

the tool stays generic; the brain picks. a verb of the composed package asks the brain to name the next step (a route path, a slug, `none · <why>`), and its guard checks only the shape of that answer (the path exists, the reason is present). the brain boots both packages' roles, so it finds the right composer tool in its rules. a wrong pick is a brief gap in the composer role, never a branch in the composed verb.

## .before a pioneer cure lands

1. name the owner package of each file the cure touches (its promotion target, not where it lives today)
2. for each name the file holds of another package: does the file's package compose that one? no → move the name to the composer side, or make the tool ask the brain
3. a pioneered pair in `.this` that will promote to two packages obeys the direction today, so promotion moves files and rewrites none

## .enforcement

- a composed-package file that names a composer role, verb, or route kind = **blocker**
- a generic verb with a branch per composer tool = **blocker**
- a pioneered cure with no owner package named per file = **nitpick**

---

written by human + beaver 🦫
