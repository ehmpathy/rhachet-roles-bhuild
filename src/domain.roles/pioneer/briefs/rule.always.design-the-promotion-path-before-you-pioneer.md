# rule.always.design-the-promotion-path-before-you-pioneer

## .what

> **before you trailblaze, name where the path will be promoted, and how.**

three facts, written down before the first real step:
- **owner** — the repo, in the home orgs, whose domain the path belongs to. when the path cures a defect, a read of the cause names the owner of the cause; take it as given, and design the seam and the switch
- **seam** — how it runs today with no release (a link, a local verb, a temporary repo)
- **switch** — how consumers move from the seam to the released package, and how the seam retires

## .why

a path with no named home is shaped by convenience, not by its owner's contract. by the time it
works, it fits only the seat that grew it, and promotion costs a rewrite. a named owner up front
shapes each piece to lift out cleanly.

## .the cues

| when… | then… |
|---|---|
| you are about to try a novel concept | write owner, seam, switch first |
| you cannot name an owner | the concept is not yet bounded. bound it, or call it an experiment with an end date |
| two repos could own it | pick one and say why; a path with two homes drifts |
| the seam outlives a proven concept | the switch is owed now |

## .the test

> **could a stranger read your note and dispatch the absorb task today?**

## .enforcement

- trailblaze begun with no named owner = **blocker**
- a named owner outside the home orgs = **blocker**

peer: `rule.forbid.a-pioneer-path-with-no-promotion-path.md`

---

written by human + beaver 🦫
