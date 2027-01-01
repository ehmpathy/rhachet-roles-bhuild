---
disputes: mech-external-contracts/i001/blocker.1
confidence: 85%
verdict: null
rework: clean
revoke: two-way
---
# F013: dispute — the same absent key, as the external-contract lane sees it

- **the fork**: the same as F012, raised by a second lane: fix the failed credential tests here, or leave them to a human
- **taken**: dispute, on the grounds of F012. the lane asks that a real external call be proved by a test that runs. the tests exist; they fail at the credential check before any call
- reachable: yes. the tests fail on this box
- rational: no. see F012: one absent key, and ci has it
- relevant: no. see F012: this change reads none of those call sites
- baseless: no. see F012
- reckless: no. see F012
- orphaned: no. none, see F012; the tests and the code they read are sound
- **rework, clean**: see F012
- **revoke, two-way**: see F012
- **confidence, 85%**: see F012
- **where**: `5.3.verification.yield.md`
- **verdict**: null
