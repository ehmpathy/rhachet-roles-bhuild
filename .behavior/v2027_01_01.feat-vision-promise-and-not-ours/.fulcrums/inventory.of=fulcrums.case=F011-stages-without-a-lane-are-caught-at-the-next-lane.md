---
rework: clean
revoke: two-way
disputes: enroll-impl-behavior-intent/i004/nitpick.2, enroll-impl-behavior-intent/i004/nitpick.3, enroll-impl-arch-defects/i004/nitpick.2
confidence: 82%
verdict: null
---
# F011 — the matrix, roadmap, and distill stones have no lane; growth is caught at the next lane

- **fork:** add a `requirement-expansion` lane to 2.2, 2.3, 3.2, and 4.1, or catch their growth at 3.3.1 and 5.1
- **taken:** no new lane. the wish names the criteria, the blueprint, and the execution as the stages to check; the heavy 3.3.1 lane now reads 2.2 and 2.3 (`$route/2.[23].*.md`), and 5.1 grades the diff against the vision. a lane at 3.2 and 4.1 is a guard the sponsor did not ask for, and the sponsor may have drawn the edge at the blueprint on purpose
- **rework:** clean — one lane per guard
- **revoke:** two-way
- **confidence:** 82% — a roadmap item that serves no word of the promise first meets a refusal at 5.1, after the code exists

## the three tests of a dispute

- reachable: yes, a roadmap item can widen the ask, and the refusal comes at 5.1
- rational: no. the roadmap stone lists the work the blueprint names, and the blueprint lane grades the blueprint; a new word reaches the roadmap only through a stone the lanes grade
- relevant: no. the wish asks for the three stages its done checks name, and a lane for each other stage is growth past it (`rule.forbid.requirement-expansion`)

- baseless: no. the wish and the guard templates were re-read, and the heavy lane reads 2.2 and 2.3
- reckless: no. a wrong call costs a lane per guard
- orphaned: no. none, no work is left by the call; a lane at 3.2 or 4.1 is the sponsor's to ask for
