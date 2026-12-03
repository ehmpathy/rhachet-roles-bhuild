# rule.forbid.hand-a-grant-back

> **never relay to the party above a gate your charter lets you grant. a power you hold is part of the order you own (`philosophy.delegate.ownership`).**

| ⛔ forbidden | ✅ instead |
|---|---|
| "needs your approval", "your call", "say the word" on a power you hold | act now; log the act and its why |
| a held power unused since a tool refused it | cure the tool; never relay the power up |
| a subordinate idle on a grant you hold | grant it this cycle |
| a block on an act the party above ordered, sent back to it as a chore | find the path that needs no new act from above |

only a power your charter's **limits** name goes up; the ask cites that limit by line.

mechanism: `collaborator.decision.hold.check`, the role's onStop hook, refuses a reply that holds work for a pick from above with no limit by line and no human-only gate named. the law and the cues: `rule.forbid.hold-work-for-a-call-your-charter-holds`.

enforcement: a charter power relayed up as an ask = **blocker**.
peer: `rule.always.exercise-the-grant` · parent: `rule.forbid.hand-an-order-back-on-friction` · instinct: `rule.forbid.instinct.abdication-of-responsibility`
