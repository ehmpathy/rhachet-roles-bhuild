# rule.forbid.dated-log-in-a-roadmap-header

> **a roadmap page's header says only current truth: its status, its live day and what binds it, and the sponsor list in order. never a dated log, never a version history.**

the header (`meta.status` of the roadmap content) is what the sponsor reads first. a header that appends each pulse becomes a log they must read back to front to find today, and the current list sinks under the old ones. git and the progress stream already keep how it got here.

## .what the header has

| part | says |
|---|---|
| status | one phrase: approved, in delivery, blocked |
| live day | the date, or that it has passed and when it is re-cut |
| what binds it | each critical path task, with the one gate it waits on |
| the sponsor list | each ask, in the order they should act, with its pull |
| off-path asks | each other open ask of them, one clause each |

## .forbidden → instead

| 👎 forbidden | 👍 instead |
|---|---|
| a dated entry per day or pulse | today's truth, rewritten in place |
| a version history (`v59 drops …; v68 re-cuts …`) | naught: git keeps each version |
| a list the sponsor already acted on, kept beside the new one | the current list alone |
| a fulcrum's argument in the header | the fulcrum slug; its case file has the argument |
| a slip narrated day by day | the live day as it is now, and what moves it |

## .the test

> **strip every date and version number from the header. does it still read as today's status, whole?** no → it is a log; rewrite it on the current truth.

## .the cues

| when… | then… |
|---|---|
| a pulse moves aught | rewrite the header in place; never prepend |
| you copy yesterday's content to open today's view | rewrite the header before the first post |
| the header grows past what one read takes in | it accretes; cut it to the parts above |

## .a case, in sandpine

the header of a lesson-reminders roadmap grew to about three thousand words: a dated entry per pulse, back through sixty versions. the sponsor had to read it from the bottom to find the live day. it was rewritten as five short parts.

## .enforcement

- a dated log or version history in a roadmap header = **blocker**
- a header that omits the live day, what binds it, or the sponsor list = **blocker**

## .see also

- `rule.forbid.chronological-accretion` (mechanic, architect): the general form
- `rule.require.post-progress-against-the-roadmap`: where each task's progress lands, on its own line, never in the header
