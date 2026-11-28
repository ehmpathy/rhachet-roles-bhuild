# rule.always.read-the-layers-around-a-change

> **before you make a change, read the three layers around it: what hosts it, what shares it, and what it replaces.** its real cost and risk sit partly outside its own file.

| layer | the question | missed, it shows as |
|---|---|---|
| hosts | what process, loop, or caller runs it, and what does that cost per run? | a cheap part that is dear in practice, since its host's cost lands on it |
| shares | what store, link, cache, or file does it write through, and who else reads that? | one write that changes many units at once |
| replaces | what path did it take over, and what did that path do that this one must keep? | a prior behavior dropped, or a cost counted against the wrong path |

## .the test

**can I name the host, the sharers, and the replaced path, each with a read?** a guess at any of the three → read it before the change.

## .enforcement

- a change to a shared store, link, or cache with no read of who else holds it = **blocker**
- a cost or budget set for a part with no measure of its host = **blocker**
- a replacement that drops a behavior of the path it replaced = **blocker**

## .see also

- `catalog.of=pavement-preflight._.md`

---

written by human + beaver 🦫
