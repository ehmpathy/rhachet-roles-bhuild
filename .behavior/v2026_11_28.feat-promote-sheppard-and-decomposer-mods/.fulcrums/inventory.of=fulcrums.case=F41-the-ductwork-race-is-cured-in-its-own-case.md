# F41 — the ductwork race is cured in its own case

## .the fork
`ductwork.verbs` [case10][t3] went red twice in ci, at `6a06b75` and `22daba77`: a peer test part swept the orphan server before the case could. it is on main too. repair it in this pr, or rerun and leave it to its own.

## .taken
repaired here, in the case alone. the owner of the server is a live child until the server is up, so each peer sweep spares it; then the owner is killed, and the sweep must leave no server.

one assertion went: that this sweep's own count is above zero. it proved who reaped the server, which a peer may do as well; what the case proves is that none is left.

## .why
one red was a rerun. a second red blocks this pr, and the repair needs no edit to the harness the ductwork suites share.

## .rework
clean: one case of one test file.

## .revoke
two-way.

## .confidence
90%. the cause is read from the code and two red runs, not reproduced at will.

## .where
`src/domain.roles/supervisor/skills/work/ductwork.verbs.integration.test.ts`
