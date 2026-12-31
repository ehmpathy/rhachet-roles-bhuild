# domain.term: tasktree

term.chosen   = tasktree
term.kind     = noun
term.synonyms.forbidden:
- tree (a tree is a worktree)
- task tree
- decomposition (the act, never the artifact)

a root term: `tasktree.entask` and `tasktree.entaskment` are bounded by it, and it is bounded by none, since
whatever has parts can be entasked.

## .what

the tasks an entaskment yields, in dependency order: each one's slug (`M$N.$M.$O` plus `F` or `B`),
benefit, repo, size, and waits. it carries no dates. the decomposer owns it; the shepherd roadmaps it.

## .refs

- src/domain.roles/decomposer/briefs/seam/define.decomposer-shepherd-intersection.md
- src/domain.roles/decomposer/briefs/entask/howto.decompose-into-a-tasktree.md

## .reason

- `term=tasktree._.choice.reason.md`
