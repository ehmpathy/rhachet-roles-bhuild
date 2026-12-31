# rule.forbid.tests-released-apart-from-their-mechanism

> **a test releases with the mechanism it tests, in the same pull. the tests test the mechs.**

a decomposition never puts a mechanism in one task and its unit, integration, or acceptance cases in another.

| 👎 forbidden | 👍 instead |
|---|---|
| a mechanism's acceptance cases split off to a later probe or task | the cases ride the mechanism's own pull |
| a proof moved to a downstream task because it is costly to run in the mechanism's | the mechanism's task owns the proof, and its cost |
| a "tests for X" task beside an X task | one task: X and its tests |
| a mechanism released with its test owed "in a follow-up" | the test lands first, or the mechanism waits |
| a call that moves a case into another task | the case stays; the call says how the mechanism's own task runs it |

## .why

- a mechanism released with no test ships unproven, so the release asserts what no run checked
- a test in another pull proves naught at the mechanism's merge, and the two drift: the later pull tests the head it lands on, never the one that shipped
- a reviewer of the mechanism's pull cannot see its proof, so the review grades a promise

## .the test

> **"which pull carries the case that proves this mechanism?"**

the mechanism's own → conforms · any other → re-cut: move the case back, or move the mechanism to the case

## .a case, in sandpine

a lesson-reminders roadmap split two acceptance cases of the reminder sender off to a later probe pull, so the sender released unproven. the cases went back to the sender's pull, and the probe pull kept only the probe.

blocker: any act above.
