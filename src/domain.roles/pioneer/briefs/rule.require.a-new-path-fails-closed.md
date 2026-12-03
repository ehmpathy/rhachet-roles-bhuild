# rule.require.a-new-path-fails-closed

> **a failure is silent unless a seat forces it loud. each new path fails closed, and a test proves it fails on a miss.**

fail closed = on an error, an absent input, or an unread value, the path refuses or reports; it never proceeds as if all were well.

## .the test

for each new path: **if its input were absent, malformed, or misread, what would happen?**

- it stops, or it names the fault → closed
- it proceeds with a default, an empty set, or a suppressed error → open: cure it
- and a case exists that feeds it the miss and asserts the refusal

## .the shapes of a silent failure

- an error sent to the void (`2>/dev/null`, an empty `catch`, `|| true`)
- a lookup that finds no match and reads as "no rule applies"
- a write cut short by a size limit, reported as done
- a default that stands in for an unread value

## .enforcement

- a new path that proceeds on a miss = **blocker**
- a new path with no test that feeds it a miss = **blocker**
- a suppressed error with no stated reason = **nitpick**

## .see also

- `catalog.of=pavement-preflight._.md`
- `rule.forbid.failhide` · `rule.require.failfast` (ehmpathy/mechanic)

---

written by human + beaver 🦫
