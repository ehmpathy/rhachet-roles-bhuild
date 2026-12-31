# domain.term: buffer

term.chosen   = buffer
term.kind     = noun
term.boundary = roadmap
term.synonyms.forbidden:
- slack
- float
- cushion

## .what

the days a task can slip before the live day moves. it is read from the tasktree's waits, never padded
onto an estimate. `buffer left` is the laid buffer less the days the task already runs late. a
chain of tasks with no buffer is the critical path.

## .refs

- src/domain.roles/shepherd/briefs/foresight/slip/rule.require.rank-a-slip-by-the-buffer-left.md
- src/domain.roles/shepherd/skills/roadmap/progress/roadmap.progress.get.js

## .reason

- `term=roadmap.buffer._.choice.reason.md`
