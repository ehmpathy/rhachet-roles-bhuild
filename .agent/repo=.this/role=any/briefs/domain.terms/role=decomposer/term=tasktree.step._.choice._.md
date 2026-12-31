# domain.term: step

term.chosen   = step
term.kind     = noun
term.boundary = tasktree
term.synonyms.forbidden:
- task (a distinct concept: the unit that contains steps)
- action
- todo

## .what

**one act inside a task**, in order, marked by who takes it: `😶` a clone, `⚙️` cicd, `👇` a human. a
task is one benefit at one release and has a slug, a repo, a pull, and a builder; a step has none of
these.

## .refs

- src/domain.roles/shepherd/briefs/clearance/ask/define.every-task-has-a-builder.md
- src/domain.roles/shepherd/briefs/clearance/ask/rule.forbid.human-tasks.md

## .reason

- `term=tasktree.step._.choice.reason.md`
