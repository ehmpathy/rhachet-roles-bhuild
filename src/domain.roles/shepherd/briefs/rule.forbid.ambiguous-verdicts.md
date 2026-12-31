# rule.forbid.ambiguous-verdicts

> **never send a verdict a crew can read two ways.**

| 👎 forbidden | 👍 instead |
|---|---|
| "its own reminder job" (owner, or mechanism?) | "task M1.1.1B owns the reminder send; the how is the crew's" |
| a verdict that cites a mechanism the blueprint offers as one option of several | name the outcome, and the options the blueprint allows |

the shape it catches, first seen in a `sandpine/svc-lessons` route,
`.behavior/v2026_12_01.feat-lesson-reminders/`: a verdict meant as an owner was read as a
mechanism; the crew had to send it back to ask.

## .enforcement

- a verdict sent back for its sense = **blocker** on the next one: the shepherd owed one sense

peer: `rule.require.verdicts-have-one-sense`
