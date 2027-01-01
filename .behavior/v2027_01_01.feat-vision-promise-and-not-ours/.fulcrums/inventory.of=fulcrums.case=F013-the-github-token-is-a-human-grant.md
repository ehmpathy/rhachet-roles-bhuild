---
rework: clean
revoke: two-way
disputes: mech-external-contracts/i001/blocker.1, ergo-contract-snapshots/i001/nitpick.2, ergo-acceptance-journey-coverage/i001/nitpick.1
confidence: 84%
verdict: stands, ruled by the shepherd
---
# F013 — the red radio suites wait on a credential only a human grants

- **fork:** block the 5.3 gate until the github token lands in keyrack env test, or name the red as a blocker in the yield and go on
- **taken:** name it. the seven red tests are `getOneGhRepoVisibility` (2) and the radio push case10 (5). each reads real github with `EHMPATH_BEAVER_GITHUB_TOKEN`. the suites belong to the radio dao, which this change never edits, and each fails loud on the absent key: none skips, none is mocked
- **ci:** ci has the token, and ran those seven green on d9bbb7bf. they are red on this box alone, so no human has to fill a key for this pull
- **rework:** clean — a key set later turns them green with no edit
- **revoke:** two-way
- **confidence:** 84% — the rule says a credential gap fails the gate. the gate is red, and the yield names it as a blocker with its command. the doubt is whether a reader of the pull treats a named red as a stop

## the three tests of a dispute

- reachable: yes, the suites fail on every run that lacks the key
- rational: yes, a key absent from keyrack env test is the case on this box today
- relevant: no. the rule under dispute grades the external contracts this change adds, and its real-brain suite runs green. the failed suites test a dao outside the promise, and the reviewer of the acceptance lane grades the same point a nitpick

- baseless: no. `rhx keyrack unlock --owner ehmpath --env test --key EHMPATH_BEAVER_GITHUB_TOKEN` was run and read `absent`, and the two suites were read in the tree
- reckless: no. a wrong call leaves seven tests red until a human acts, and the yield says so
- orphaned: no. `.cascades/CR003-the-radio-suites-need-a-token-in-env-test.md` is `task: dropped`: ci has the token and ran the seven green, so the gap is this box alone
