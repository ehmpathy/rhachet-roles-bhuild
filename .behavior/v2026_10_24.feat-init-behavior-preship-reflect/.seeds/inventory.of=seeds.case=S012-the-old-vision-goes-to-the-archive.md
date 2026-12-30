# seed S012: a significant change leaves the old vision in the archive

source: #601 discussion_r5101021943, a reply in r5100111558 on `1.vision.yield.md`, 2026-12-30

## .said

we should also make clear that significant changes to visions should result in the old vision backedup in $route/.archive/

## .settled

- the vision is still rewritten in place; a significant change first copies the old one to
  `$route/.archive/`, under its own name, `.1` then `.2` on a clash, as bhrain archives a yield
- significant = a reader of the old vision would have expected another outcome, or another
  contract. a repaired word is not
- it lives in `rule.forbid.stale-visions` and in `has-fresh-vision-and-pull`, in both guards
- no review lane reads `.archive/` as what ships: each lane that globs every `.md` leaves it out
- this route's own `.archive/` holds the vision as approved, and the one before the reflect change

## .landed

| where | what |
|---|---|
| role | `rule.forbid.stale-visions` `.md` and `.md.min` |
| templates | `6.preship.guard`, `7.3.release.guard`; the `5.1` and `5.3` review lanes |
| route | `.archive/1.vision.yield.md`, `.archive/1.vision.yield.md.1`; vision, case=20 [t3], c53 |
