# domain.term: surbehavior

term.chosen   = surbehavior
term.kind     = noun
term.boundary = behavior
term.pair     = subbehavior
term.synonyms.forbidden:
- plan
- parent behavior
- the route that was decomposed

## .what

a behavior decomposed into tasks, because it is too big for each subbehavior to get enough focus, or
because it spans separate release boundaries. its effect emerges from its subbehaviors together; no one of
them contains it. its pair, a **subbehavior**, is a whole behavior that one task spawns; a task may spawn
none.

## .refs

- src/domain.roles/behaver/briefs/define.behavior.md
- src/domain.roles/shepherd/briefs/seat/define.shepherd-behavior.md

## .reason

- `term=behavior.surbehavior._.choice.reason.md`
