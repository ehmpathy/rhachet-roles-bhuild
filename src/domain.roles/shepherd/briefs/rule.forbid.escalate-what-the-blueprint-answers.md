# rule.forbid.escalate-what-the-blueprint-answers

> **never send up a question the surbehavior's blueprint already answers.**

| 👎 forbidden | 👍 instead |
|---|---|
| "this is the sponsor's call" on a fit the blueprint settles | cite its line, decide it |
| a fork tagged for a human because it touches prod, though it reverses cleanly | decide the design; the prod write waits at the release call |
| a question sent up with no options and no pick | the options, your pick, and why the blueprint cannot settle it |

why: the sponsor already approved that answer. to ask again makes them re-derive it, and every crew waits
on the round trip.

a case, in a sandpine lesson-reminders route: four fit calls named the sponsor's (whether the reminder
opt-in defaults on, which task owns the instructor-schedule read, and two more), each answered by the
blueprint; the sponsor sent all four back.

## .enforcement

- a question the surbehavior's blueprint answers, sent up = **blocker**
- a call sent up with no options or no pick = **nitpick**

peer: `rule.require.shepherd-decides-what-the-blueprint-answers`
