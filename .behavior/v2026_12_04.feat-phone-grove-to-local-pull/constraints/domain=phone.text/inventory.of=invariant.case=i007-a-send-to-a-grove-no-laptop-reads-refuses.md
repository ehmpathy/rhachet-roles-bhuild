# i007 — a send to a grove no laptop reads refuses

## .statement

a text addressed to a grove that is neither reachable from the sender's grove nor read by any laptop is refused at send, and the refusal names the fix.

## .cases

| case | what is true |
|---|---|
| baseline | a laptop has read this grove: the send queues |
| boundary | no laptop has ever read this grove, and it is not registered here: refused at send, with both fixes |
| boundary | a typo in the grove name: the same refusal |

## .why

a text queued for a grove no one reads waits forever, and the sender learns of it only by silence.

## .governs

- `PhoneText`
- the grove
