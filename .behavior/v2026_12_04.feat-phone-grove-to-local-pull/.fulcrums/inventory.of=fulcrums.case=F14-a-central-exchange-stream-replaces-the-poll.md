# F14 — a central exchange with one stream per grove replaces the 15s poll

## .the fork

how does a laptop learn of a text a grove spooled, with no inbound port?

- A: keep the 15s poll, and tune it (backoff while idle, a longer span)
- B: one ssh stream per tree per grove
- C: one exchange per laptop, one stream per grove, a local hand-off to each tree

## .taken: C

- the poll costs an ssh exec per grove per tree per tick, and delivery waits up to a tick; it was ruled unacceptable, so A is out
- B grows with trees × groves, and sshd `MaxSessions` (default 10 per connection) caps it
- C grows with groves only, and the exchange is the one findserted owner of the streams
- the spool, the ack, the per-tree marker, and the refusals stay as built; a scan follows every redial, since a stream drops and inotify loses events
- citations: `appendix/research.stream-and-socks.md` C1–C9

## .rework: dirty

callers and tests are built against the stream; a change back to a timer rewrites the daemon, the grove command, and the clamps.

## .confidence: 80%

the shape is the one ruled for. low spots: `inotifywait` on the groves is unverified, and the resource figures are estimates.

## .where

`sdkPhoneGrove.ts` (a streamed pull), the new exchange, `phoneDaemon.ts`, `setPhonePullsOfTree.ts` (the seam `deliverPulledEntry`).

## .verdict

ruled for by the commander: the poll is out, in this pr.
