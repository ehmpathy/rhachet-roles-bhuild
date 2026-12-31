# domain.term: stall

term.chosen   = stall
term.kind     = noun, verb
term.boundary = roadmap
term.synonyms.forbidden:
- freeze
- hang

## .what

a task that does not move: blocked, mid-rebase, in conflict, red, or with no push for too long (two days, by default). it is
read from the task's own route and pull. an **upstream stall** is one that other open tasks wait on.

a `grove.saturation.stall` is another concept: a process that waits on a full box.

## .refs

- src/domain.roles/shepherd/briefs/clearance/slip/rule.require.chase-a-stalled-upstream-task-each-pulse.md
- src/domain.roles/shepherd/briefs/clearance/slip/rule.forbid.silence-on-a-stalled-task.md
- src/domain.roles/shepherd/skills/roadmap/pulse/roadmap.pulse.alarm.js

## .reason

- `term=roadmap.stall._.choice.reason.md`
