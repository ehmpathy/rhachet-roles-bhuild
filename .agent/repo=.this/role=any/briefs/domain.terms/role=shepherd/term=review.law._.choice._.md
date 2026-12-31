# domain.term: law

term.chosen   = law
term.kind     = noun
term.boundary = review
term.synonyms.forbidden:
- rule (a distinct concept: a role's brief, for every behavior)
- fix (a distinct concept: a change to one line of one pull)

## .what

a **reviewer's decision on one pull that binds each task of its roadmap**: it forbids or requires a
shape that recurs across tasks. it lives in `$route/.laws/`, for as long as the route. a law true past
that roadmap is enbriefed as a rule.

## .refs

- src/domain.roles/shepherd/briefs/coherence/lesson/rule.require.carry-each-review-law-to-every-task.md
- src/domain.roles/shepherd/briefs/coherence/lesson/rule.forbid.laws-left-on-one-pull.md

## .reason

- `term=review.law._.choice.reason.md`
