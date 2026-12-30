# rule.forbid.stale-visions

> **a vision says what ships, now. a change that makes a line of it false rewrites that line in
> the same push.**

the vision (`1.vision.yield.md`, with its experience catalog and demos) is the summary a reader
leans on later to learn what happened in a behavior. a vision kept as first approved, while the
work moved on, tells that reader a story that did not ship.

- rewrite the line in place. the vision states the present
- a significant change first copies the old vision to `$route/.archive/`, under its own name, and
  commits it with the rest; on a clash `.1`, then `.2`. significant = a reader of the old vision
  would have expected another outcome, or another contract. a repaired word is not; git and the
  seeds keep its history
- a demo that no longer ships becomes what ships, or its file and its catalog row go. its number
  is never given to another case
- an approval grades the vision at that moment. it does not freeze the text

test: **read each line against the diff as it stands. is it true of the work?** no → rewrite it.

blocker: a vision that says other than what ships · a note on top in place of the rewrite ("this
was overruled", "kept as approved").

⇒ `rule.require.experience-catalog-evolution` — the same duty for an experience found late.
