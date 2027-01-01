---
from: self
repo: ehmpathy/rhachet-roles-bhuild
task: null
---
# what is owed: a stub reviewer that malfunctions when the guard journeys run side by side

🟡 this text will be public, and what is sent cannot be taken back. never a private fact.

- **what happened**: the four guard journeys of the behaver role ran as one scope. in the tail journey, one level-3 lane of the verification stone came back as a malfunction, and three tests failed. the same journey, run alone, passed all fourteen tests, and ci was green. the stub reviewer returns a fixed verdict, so the malfunction came from the run around it, not from the verdict
- **the layer that should have caught it**: the shared journey harness, `blackbox/role=behaver/.test/skill.init.behavior.guards.journey.ts`, which writes the stubs every journey shares. a harness whose stubs are fixed should yield the same verdict under any load; a flake there makes every guard change look red once in a while
- **a small idea, to be skepticized**: log the stub's own stdout beside the given file for each lane, so a malfunction shows whether the stub ran at all, and check whether the journeys share one consumer dir that two runs write at once
