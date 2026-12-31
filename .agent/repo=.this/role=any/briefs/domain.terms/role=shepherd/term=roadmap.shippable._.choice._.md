# domain.term: shippable

term.chosen   = shippable
term.kind     = adj
term.boundary = roadmap
term.synonyms.forbidden:
- code done
- code complete
- ready to ship

## .what

a task whose work is complete: built, proven, its pull open. only its shipgate is left. the crew
earns it. it is the second of the three dates a task posts: `started`, `shippable`, `released`.

its peer is the `shipgate` (`term=delivery.shipgate`): shippable is the status, the shipgate is the
place a task stands while it has it.

## .refs

- src/domain.roles/shepherd/briefs/roadmap/define.shippable-and-shipgate.md
- src/domain.roles/shepherd/skills/roadmap/progress/roadmap.progress.get.js

## .reason

- `term=roadmap.shippable._.choice.reason.md`
