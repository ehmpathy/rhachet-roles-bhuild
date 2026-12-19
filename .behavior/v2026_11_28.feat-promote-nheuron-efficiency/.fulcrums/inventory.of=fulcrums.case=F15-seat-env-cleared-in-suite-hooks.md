# F15 — the drain suite clears the seat env in `beforeAll`, restores it in `afterAll`

- **the fork**: `process.env` mutation in test setup (r7.nitpick.4). options: (a) thread an env into every op under test · (b) clear the seat env vars for the suite, restore them after
- **taken**: (b). the ops read the seat from `process.env` by design (a seat is the process's identity); a suite that runs inside a seat must not inherit its seat. jest runs each test file in its own module registry and worker env, so the mutation cannot leak across files; `afterAll` runs even when a test fails. the repo's extant suites use the same pattern for PATH and stub vars. the queue stamp suite's fixtures already build a fresh env per spawn (`Object.fromEntries`, no delete)
- **rework**: clean
- **confidence**: 85%
- **where**: `setRadioTaskRecordsDrainedByPush.integration.test.ts`
- **verdict**: —
