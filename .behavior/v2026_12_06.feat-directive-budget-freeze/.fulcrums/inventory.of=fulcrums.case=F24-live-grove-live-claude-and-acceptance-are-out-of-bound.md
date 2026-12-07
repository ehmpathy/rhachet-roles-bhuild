# F24 — a live grove, a live claude, and acceptance runs are out of this round's bound

- fork: should verification drive a real grove, a real claude session, a real systemd timer, and acceptance tests?
- taken: no. every suite runs against a private temp dir with fakes at the process edge; the sprout success render and the timer install stay unsnapped.
- why: the bound is a pr with ci green, and ci has no grove, claude, or systemd. a live run would pass on one box and fail on the next.
- rework: clean. a live suite is additive and gated on a grove that is present.
- confidence: 60%. five reviewers (r2 b1, r3 b1/b2, r4 b1) read this as a gap.
- where: `src/domain.roles/supervisor/skills/work/*.integration.test.ts`
- scope: also out of this round: a hermetic join of the real `eco.priority get --flags` output into the real stow sweep, and a built-package run of the director role and the crew verbs. both are additive suites on a new surface, and the sweep reads the shield shape through one seam that the shields suite snaps.
- verdict: open. caught as dreams: the sprout seam, the timer install read-back, the shield join, and a blackbox journey for the director role and the crew verbs.
