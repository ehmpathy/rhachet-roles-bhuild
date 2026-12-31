# S10 — stage the mods, and place each role

## .said

> pull all of that into this . you should have atleast staged all the briefs and skills into .route/rolemods

> to stage them

> knawmean?

> and then update the vision with al lthe lessons

> and visualizer goes into ehmpathy, not bhuild

> collaborator, sheppard, and decomposer go here though

## .settled

- every source brief and skill is staged verbatim under the route's `.route/rolemods/`, one dir per
  source tree; the dir ignores itself, so no private fact can reach a commit
- the vision then carries every lesson the staged mods teach
- the visualizer belongs in ehmpathy, not bhuild
- the collaborator, the shepherd, and the decomposer belong in bhuild; the collaborator is its own
  role, promoted by a separate crew, so this pr carries the shepherd and decomposer
- the coordinator is not the collaborator: it is a seat the director plays, declared in the
  shepherd's laws (F13)

## .landed

| where | what |
|---|---|
| `.route/rolemods/` | the staged sources |
| `.fulcrums/…F13…` | coordinator here; visualizer to ehmpathy |
| `1.vision.yield.md` | the lessons, per role |
