# i005 — a DELIVERED text to a human carries its exid; a REFUSED or FAULTED one carries none

## .statement

a text to a human reads DELIVERED only with the id slack gave the post. a REFUSED or FAULTED text carries no such id, and always a reason.

## .baseline

slack answers ok for a text to bert. the text reads DELIVERED, with slack's id for the post, so a reply can thread on it.

## .boundary cases

- slack answers not ok → REFUSED with slack's own words and the fix, no id
- slack answers http 500, or the call times out → FAULTED with the resend rule, no id
- a reply to a text with no id → refused: there is no thread to answer
