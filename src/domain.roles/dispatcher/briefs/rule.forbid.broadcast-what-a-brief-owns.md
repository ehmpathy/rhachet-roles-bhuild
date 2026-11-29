# rule.forbid.broadcast-what-a-brief-owns

> **never broadcast by per-seat sends, and never restate in a broadcast a standard a role brief owns. the broadcast is one bulletin, with its full body.**

a broadcast is one message meant for more than one seat: a standard, a notice, a change of course.

| ⛔ forbidden | ✅ instead |
|---|---|
| a `phone.text set` per seat with one message | one bulletin (`rhx bulletin set`). each seat's onTalk hook shows it once, and a parked seat is woken to read it |
| a standard restated in a bulletin, beside the brief that owns it | enbrief the standard in the role first; the bulletin says `new brief unlocked: <path>` — that IS its whole body |
| a bulletin posted for a brief not yet enrolled | write the brief first |
| a new-brief bulletin with no ttl | `--ttl 3h`, so it reaches every live seat and then retires itself |
| a radio task that only points | a task carries its full body: its reader may have none of your context |

## .the body each carries

| the message | its full body |
|---|---|
| news of an update to the subscriber's role | the pointer: `new brief unlocked: <brief path>` |
| a time-bound notice (a stopgap, an outage, a freeze) | the notice, its why, and its retire condition (`--expires-if`) |
| a radio task | the whole ask: what, why, evidence, acceptance — it stands alone |

⇒ a stopgap is a notice, never a role rule: a rule outlives the cause it works around.

## .why

- **one write, every seat.** per-seat sends cost one act per seat, and the seat not in the room when they went out never sees one. a bulletin lives on disk for the whole repo, so a seat that starts later still reads it
- **one owner per standard.** a standard in a brief and again in a bulletin is two copies; the bulletin's copy drifts the day the brief is amended, and no seat can tell which one binds
- **a brief boots; a bulletin is shown.** a brief reaches every session at its start. a bulletin is shown once per seat, and a compacted session forgets it

## .example

the surf school's lesson reminders move to a new sms vendor. the rule *"a reminder names the instructor"* already lives in `rule.require.reminders-name-the-instructor.md`.

👎 `rhx bulletin set --slug reminders --for role=mechanic --say 'reminders must always name the instructor; the sms vendor moves tonight'`

👍 `rhx bulletin set --slug sms-vendor-move --for role=mechanic --author bert --expires-if 'the release that moves reminders to the new vendor lands' --say 'lesson reminders move to the new sms vendor tonight; pause reminder deploys until the release lands'`

## .enforcement

- a broadcast sent as per-seat messages = **blocker**
- a standard restated in a broadcast, or announced before its brief is enrolled = **blocker**
- a radio task with no standalone body = **blocker**
- a stopgap written as a role rule, not a bulletin = **blocker**

peer: `rule.forbid.a-law-in-a-bulletin.md`
