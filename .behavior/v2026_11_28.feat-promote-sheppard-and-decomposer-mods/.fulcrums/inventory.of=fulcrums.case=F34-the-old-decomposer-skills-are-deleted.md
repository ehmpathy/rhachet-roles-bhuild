# F34 — the old decomposer skills are deleted

## .the fork
`decompose.behavior` and `review.behavior` cut by context size, and entaskment replaces them. delete both in this pr, or mark them and delete later.

## .taken
deleted, by the wisher's word (S72): the skills, their cli entries, their operations, objects, and brain call, their briefs, and their tests. the behaver's own `review.behavior` is another skill and stays.

## .why
two ways to cut a behavior, one of them wrong, is a trap for the reader who finds the old one first. a mark kept the trap and added a notice.

## .no rule was lost
the seven briefs deleted with them were read against the rules that stay. dependency order, one benefit per part, and "never cut by size" are entask rules; bounded contexts are the mechanic's. none was carried over.

## .rework
clean: git keeps them.

## .revoke
two-way, though a consumer that calls either skill breaks on upgrade; the pr body names `decomposition.init` as the way over.

## .confidence
settled for the deletion. 85% that no rule of the seven briefs is missed.

## .where
`src/domain.roles/decomposer/`, `src/contract/cli/index.ts`, both readmes.
