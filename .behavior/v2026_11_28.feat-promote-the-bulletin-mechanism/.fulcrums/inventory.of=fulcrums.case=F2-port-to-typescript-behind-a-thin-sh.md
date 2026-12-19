# F2: port the bash skill, not a typescript rewrite

## .the fork
- A. port the bash skill (~740 lines) with its jest suite that spawns it; change only what this repo forces (F1, F3, F4, F5, the term rewords)
- B. a thin `bulletin.sh` that dispatches to `cli.bulletin()`, with the logic rewritten as domain operations under `src/domain.operations/bulletin/`

## .taken: A
- the wish's bound is every behavior kept, each with its test. a port keeps both by construction; a rewrite must re-earn each one
- the source already cured its two bash defects in bash: one awk pass over the board (the fork storm), and a gnu-then-bsd `date` fallback for ttl. each has its clamp (the fork-count test, the ttl tests). a rewrite would retire cured code to cure it again
- bash skills are paved here too: the supervisor role ships its verbs as `.sh` with integration suites that spawn them
- the smaller diff is the one a reviewer can check line by line against its source

## .the earlier guess, and why it fell
the first draft took B, after the shape of the dispatcher's phone verbs. a question of each requirement ("could we reach the goal in a simpler way?") found B buys no behavior the wish asks for, and costs a rewrite of 740 lines plus 1170 lines of tests.

## .rework
clean before execution. B stays open as a later refactor once the board earns more verbs.

## .confidence: 75%, why not higher
the dispatcher's newest verbs are typescript, so a reader may expect the same here. the bash form keeps two styles in one role.

## .where
`src/domain.roles/dispatcher/skills/bulletin.sh` + `bulletin.integration.test.ts` + its snapshot.
