# F37 — the gh stub stays cited to its real peer suites, not to the vision

- **the fork**: the 5.3 mech-external-contracts lane noted that four suites stub `gh`, and asked to either pull the real create/update suite into the reviewed surface, or cite a github-mock exception in the vision
- **taken**: neither. the stub and its `.real` notes predate this pr; this pr touches those suites only to pass the two new amend fields (`awaitingHuman`, `askRef`) as `null`. no github path changed, so the vision owes no github exception: its scope is the boot guard, the stamp, and the Stop bound, all local reads
- **the real proof**: `skill.radio.task.push.via-gh-issues` [case1]-[case6] create and update real issues with the keyrack token; on head 2186485 it ran in ci run 46236089283, shard `test-shards-acceptance (explicit, ...)`, 32 passed. the 401 path runs real in `setRadioTaskRecordsDrainedByPush` [case7]
- **rework**: clean. a vision line that names the stub exception is a one-line add, no code ripple
- **confidence**: 85%. the lane's ask is reasonable for a change that moves a github path; this one does not
- **where**: `setRadioTaskRecordsDrained.integration.test.ts`, `setRadioTaskRecordsDrainedByPush.case9.integration.test.ts`, `radioTaskQueue.integration.test.ts`, `skill.radio.task.recorder.acceptance.test.ts`
- **verdict**: open for council
