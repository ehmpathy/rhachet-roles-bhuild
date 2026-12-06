# i002 — no credential leaves the keyrack

## .statement

a slack bot token and a human's slack member id live only in the keyrack. neither ever appears in a tracked file, a log line, a text record, a refusal, or a text a seat sends.

## .baseline

a seat texts bert. the record of that text names `phone://slack=sandpine/member=bert`, a label, never his member id; the token is read at the send and dropped.

## .boundary cases

- a text whose body looks like a token (slack, github, aws, a private key) → refused before any send, and the refusal never echoes the span
- a send that slack refuses for a bad token → the reason names the fix, never the token
- a contact add → the member id goes into the keyrack; the book has only the label
