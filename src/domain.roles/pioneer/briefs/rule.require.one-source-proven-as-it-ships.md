# rule.require.one-source-proven-as-it-ships

> **each artifact has one source, the final proof runs on exactly the bytes that ship, and the paved path that places them is named before the build begins.**

## .the two halves

| half | the claim | missed, it shows as |
|---|---|---|
| one source | every copy (a stage, a mirror, a cache, an install) is derived from one source and listed | a proof that passed on bytes no consumer receives |
| the placement | the write, the permission, and the verb that put the artifact where its readers find it are known first | a finished artifact that cannot be placed; the gap found last, when it costs most |

## .the test

before the build: **where does the true copy of each artifact live, which copies derive from it, and what paved act places it?**

- no paved act exists → that gap is the first piece built, or the first ask up
- at the end: the proof reads the same bytes the placement ships, by hash

## .enforcement

- a proof run on a copy that differs from what ships = **blocker**
- an artifact built with no named placement path = **blocker**
- a copy of an artifact not listed with its source = **nitpick**

## .see also

- `catalog.of=pavement-preflight._.md`
- `howto.promote-a-pioneered-path`

---

written by human + beaver 🦫
