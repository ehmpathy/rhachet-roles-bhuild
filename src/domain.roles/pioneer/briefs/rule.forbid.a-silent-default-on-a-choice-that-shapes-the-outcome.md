# rule.forbid.a-silent-default-on-a-choice-that-shapes-the-outcome

> **a silent default on a choice that shapes what gets built removes the pit of success. require the choice; refuse a call that omits it, and name the options.**

## .why

- a default answers a question the caller never saw. the wrong answer then runs with no friction and no signal
- the defect does not surface at the call. it surfaces later, in another layer, where its cause is hard to see
- a required choice, with a refusal that names each option and its retry, costs one retry, and makes the wrong state unreachable

## .when a default is fine

a value that never changes what gets built: an output format, a timeout, a render width, a page size. even then, the render says the value it used.

## .the test, before any default

> **if the caller never knew this flag existed, could the result be wrong and look right?**

yes → no default: the flag is required, and its absence is refused with the options. no → a default is fine, said in the render.

## .how to require it

- no value assigned before the args parse; an absent flag is refused, exit 2, a `ConstraintError`, before any gate or write
- the refusal names each option with a retry the caller can paste, its args filled
- where the args already point at one option (a name that marks the kind), lead with that retry, and refuse the others for that name
- every paved caller passes the choice by name, in the same change; prove each caller's suite still green
- where a record stores the choice, a reader of the record reads the raw value, never a helper that fills it with the old default

## .its kin

`rule.forbid.unexpected-defaults` (ehmpathy/mechanic) forbids a silent fallback that hides a failure or an absent value in prod code. this rule is its peer at the interface of a verb: the default that hides a choice. the mechanism that enforces it at the act: `howto.mechanize-invariants-via-skill-guards`.

## .enforcement

- a default on a flag that passes the test above (wrong and right-look) = **blocker**
- a refusal of an absent choice that names no option = **nitpick**

---

written by human + beaver 🦫
