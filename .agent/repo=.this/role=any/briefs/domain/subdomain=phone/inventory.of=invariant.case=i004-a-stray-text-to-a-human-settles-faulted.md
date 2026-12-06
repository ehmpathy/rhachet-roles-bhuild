# i004 — a stray text to a human settles FAULTED, never WITHDRAWN

## .statement

a text to a human whose send stopped mid-call (the process died, the seat was killed) settles FAULTED once a seat next reads or sends. it never reads as QUEUED forever, and never as WITHDRAWN, since slack may have it.

## .baseline

a send to bert hangs, and the seat is killed. the next `phone.text get` shows that text as FAULTED, with the rule: read the thread in slack before a resend.

## .boundary cases

- a send still in flight → never settled by another reader
- a withdraw of a stray text → refused; the seat cannot know slack lacks it
- the stop hook → tells the seat of the stray once
