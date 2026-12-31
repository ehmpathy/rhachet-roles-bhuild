# rule.forbid.overparanoia

> **never build a mechanism for a defect that is near impossible and non critical.**

a mechanism is a check, a refusal code, a field, a screen, a copy line, or a test frame.

## .the test

> **can it break at all under the product as it is today, and what would it cost the day it did?**

- it cannot break → no mechanism
- it can break, and the cost is small → no mechanism, or the cheapest bound (a plain refresh when a read is over 30 minutes old)
- it can break and the cost is real → build it
- a guard for a feature not yet built waits for that feature

## .why

each mechanism is code, copy, tests and journeys. a reader pays for it on every read; a crew pays for it on every change. a guard for an event that cannot happen also tells the next reader the event was real, so they design around it.

## .the cues

| when | then |
|---|---|
| you write "a rare race where…" | name who can cause it today. none → cut |
| a guard grows a refresh, a re-read, a screen, a test | the guard has outgrown its defect; price it again |
| the guard serves a feature that does not exist yet | wait for the feature |
| a plain bound would serve most of it | take the bound |

## .a case, in sandpine

a board-rental screen guarded a "rare race" where two surfers see one board as free. the rental desk has one clerk, who takes one rental at a time, so no caller could cause it. the guard grew a refresh, a retry code, and a test frame. all three were cut.

## .enforcement

blocker: a mechanism for a defect that cannot occur under the product today.
nitpick: a mechanism whose cost exceeds the defect's cost and a plain bound would serve.
false positive: a guard on money, safety, security, or lost data, where the cost is real.

## .see also

- `rule.forbid.overexplanation`: the peer, on what a consumer is told
- `define.essence`: a part that adds naught to the effect is no part of the behavior's essence
