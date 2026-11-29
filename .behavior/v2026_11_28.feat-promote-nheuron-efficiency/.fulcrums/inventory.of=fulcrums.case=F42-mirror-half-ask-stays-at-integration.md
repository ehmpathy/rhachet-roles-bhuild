# F42 — the mirror half-ask refusal stays at integration, not repeated at acceptance

- **the fork**: the 5.3 snapshot-coverage lane (i005, nitpick 1) noted that the acceptance walk snaps only one half of the half-ask refusal (`--awaiting-human` with no `--ask`); the mirror (`--ask` with no `--awaiting-human`) is snapped only at integration
- **taken**: it stays at integration. both halves are one parse branch in `radio.task.queue set`, and the acceptance walk already crosses that branch through the built package with the first half. `radioTaskQueue.held-stamp` `[case5][t1]` runs the real cli over the mirror and snaps its bytes. a second acceptance variant would cross the same wire again
- **rework**: clean. one `when` in recorder `[case8]`, plus a snap
- **confidence**: 85%. the reviewer graded it `[nitpick][better]`: the refusal text is pinned either way
- **where**: `blackbox/role=dispatcher/skill.radio.task.recorder.acceptance.test.ts` `[case8][t3]`, `src/contract/cli/radioTaskQueue.held-stamp.integration.test.ts` `[case5][t1]`
- **verdict**: open for council
