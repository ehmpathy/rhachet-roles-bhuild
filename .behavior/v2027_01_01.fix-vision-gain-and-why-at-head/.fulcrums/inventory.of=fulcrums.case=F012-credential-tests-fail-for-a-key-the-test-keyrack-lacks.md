---
disputes: ergo-contract-snapshots/i001/blocker.3
confidence: 85%
verdict: null
rework: clean
revoke: two-way
---
# F012: dispute — the external-contract tests that fail for an absent credential are not this change's

- **the fork**: fix the failed tests in this pull, or leave them to a human who has the credential
- **taken**: dispute. the failed tests are `getOneGhRepoVisibility` (integration) and `radio.task.push via gh.issues` case 10 (acceptance). each throws at once because the test keyrack lacks `EHMPATH_BEAVER_GITHUB_TOKEN`. this change touches no code those tests read
- reachable: yes. the failure is real on this box
- rational: no. the cause is one absent key, not a defect of the code. ci has the key and is green
- relevant: no. the two rules, the guards, the stones and the templates this pull changes are not read by those tests
- baseless: no. the keyrack status was read: the key is `absent`. the tests were run and their errors read
- reckless: no. a wrong dispute costs one red ci run, which a human sees at once
- orphaned: no. none, the tests and the code they read are sound; the wall is one key a human sets, and it is named in `5.3.verification.handoff.v1.to_foreman.md`
- **rework, clean**: a human sets the key with `rhx keyrack set --owner ehmpath --key EHMPATH_BEAVER_GITHUB_TOKEN --env test`, and the suites run again
- **revoke, two-way**: no message is sent and no record is deleted
- **confidence, 85%**: one step of the proof is not run here: the suites against a real key
- **where**: `5.3.verification.yield.md`
- **verdict**: null
