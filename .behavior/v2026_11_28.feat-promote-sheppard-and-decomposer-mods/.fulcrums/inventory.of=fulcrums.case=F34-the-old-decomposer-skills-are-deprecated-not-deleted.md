# F34 — the old decomposer skills are deprecated, not deleted

## .the fork
`decompose.behavior` and `review.behavior` cut by context size, and entaskment replaces them. delete both in this pr, or mark them and delete later.

## .taken
marked. each still runs, says on stderr that it is deprecated, and names `decomposition.init`. the readmes say the same. the behaver's own `review.behavior` is another skill and is not touched.

## .why
a deletion breaks a consumer that calls them, so it is a major release of its own. this pr adds.

## .rework
clean: delete the skills, their cli entries, operations, briefs, and tests (dream `v2026_12_29.remove.the-deprecated-decomposer-skills`).

## .revoke
two-way: the notice can be dropped in any later version.

## .confidence
85%. the wisher ruled the deprecation (S23); the wait before deletion is the guess.

## .where
`src/domain.roles/decomposer/skills/{decompose,review}.behavior.sh`, both readmes.
