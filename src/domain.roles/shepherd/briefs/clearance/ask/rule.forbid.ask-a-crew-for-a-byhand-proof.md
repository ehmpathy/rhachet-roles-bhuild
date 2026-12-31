# rule.forbid.ask-a-crew-for-a-byhand-proof

> **a shepherd never asks a crew to prove a mechanism by hand. it asks for the blackbox case that provisions the scene and verifies the outcome in one run.**

| 👎 forbidden | 👍 instead |
|---|---|
| "one more update on the probe job, then read the queue count and the consumer log" | an acceptance case that makes its own job, mutates it, and asserts the consumer ran, run against prep |
| a proof that a crew must mint a fixture for, by hand, on a live stage | the suite mints and cleans its own fixtures |
| a metric read by a repo-local skill | the paved observer skill; a gap there is dispatched to its owner |
| a release step that a brain must run and read to know it passed | the same check as a case in the suite the deploy already runs |

why: a byhand proof lives in one crew's memory. the next change cannot rerun it. it begets repo-local hand skills that only that proof uses, and each one is upkeep.

test: **can the proof I ask for rerun with no brain?** no → ask for the case instead.

the bound: a watch on prod after a release (a monitor) is no test; it reads through the paved observer skills, never a hand skill.

blocker: a shepherd ask for a byhand proof where a blackbox case could provision and verify.

## .a case, in sandpine

the shepherd of a lesson-reminders roadmap asked for prep proofs by hand: an update on a probe reservation, the new queue's receive count, the consumer's invocations. the crew minted six repo-local `prep.*` skills to run them. the sponsor's review struck two of them inline: provision and verify through blackbox tests, and match the paved observer pattern.

⇒ peer: `rule.forbid.tests-released-apart-from-their-mechanism` (role decomposer)
