# domain.term: roadmap

term.chosen   = roadmap
term.kind     = noun          # also a verb: the shepherd roadmaps a tasktree
term.boundary = behavior
term.synonyms.forbidden:
- plan
- timeline
- schedule (as the artifact's name)
- tasktree (the cut it is made from)

## .what

a tasktree placed in time: its day 0, each task's dates, the critical path, the buffer, and the
progress against them. the shepherd owns it, and draws it as one page.

## .refs

- src/domain.roles/decomposer/briefs/seam/define.decomposer-shepherd-intersection.md
- src/domain.roles/shepherd/briefs/roadmap/howto.render-a-roadmap.md
- src/domain.roles/shepherd/briefs/roadmap/rule.forbid.term=plan.md
- src/domain.roles/shepherd/skills/roadmap/render/roadmap.render.set.sh

## .reason

- `term=behavior.roadmap._.choice.reason.md`
