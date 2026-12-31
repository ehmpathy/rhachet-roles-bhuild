# F41 — the ductwork race waits for its own pr

## .the fork
`ductwork.verbs` [case10][t3] went red once in ci: a peer test part swept the orphan server before the case could. repair it in this pr, or record it and rerun.

## .taken
recorded as dream `v2026_12_31.fix.ductwork-orphan-case-races-a-peer-sweep`, and rerun.

## .why
the case, the harness, and the race are all on main; this pr touches none of them. the repair edits a harness every ductwork suite shares.

## .rework
clean: take the dream's first shape, in this pr or the next.

## .revoke
two-way.

## .confidence
85%. the cause is read from the code and the one red run, not reproduced.

## .where
`src/domain.roles/supervisor/skills/work/{ductwork.verbs.integration.test,work.harness}.ts`
