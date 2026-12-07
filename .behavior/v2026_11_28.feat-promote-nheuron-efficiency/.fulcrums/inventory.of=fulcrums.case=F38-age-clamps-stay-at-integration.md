# F38 — the re-push age and legacy mtime clamps stay at integration, not repeated at acceptance

- **the fork**: the 5.3 snapshot-coverage lane (i003, nitpicks 6 and 7) asked that two vision cases also run in the acceptance walk: case=7 (a re-push keeps the first age and owner) and case=9 (a legacy record with no age file ages from its file mtime, through the stop)
- **taken**: neither is repeated. each is clamped at the grain that observes it, with no mock: `radioTaskQueue.held-stamp.integration.test.ts` [case3] runs the real push cli twice in a temp git repo and asserts the age and owner kept; stop `[case8]` runs the built hook over a legacy record past the bound and pins `(by file mtime)`; dao `[case5.2]`/`[case5.4]` clamp the seed on rewrite. the acceptance re-push in recorder `[case1][t1]` crosses the same code path
- **rework**: clean. a `then` in recorder `[case1][t1]` that reads the age file, or a legacy record in `[case8]`, is a test-only add with no ripple
- **confidence**: 80%. the acceptance rule asks for each critipath in the wired walk; these two are alterpaths of the age read, and the wired walk already crosses their code
- **where**: `blackbox/role=dispatcher/skill.radio.task.recorder.acceptance.test.ts`, `src/contract/cli/radioTaskQueue.held-stamp.integration.test.ts`, `src/domain.roles/dispatcher/inits/claude.hooks/stop.radio-held-reminder.integration.test.ts`
- **verdict**: open for council
