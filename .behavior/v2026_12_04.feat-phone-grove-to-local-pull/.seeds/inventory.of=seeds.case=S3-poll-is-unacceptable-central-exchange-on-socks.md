# S3 — the poll is unacceptable; a central exchange, built on the rhachet socks

## .said

wisher: yeah poll sucks. why wouldn't we just create a central phone exchange socket + stream?

wisher: i'm saying your poller is not acceptable.

wisher: and yeah, this is in scope. we need to think through how to do it per grove, central exchange, findserted once. who owns the spool btw?

wisher: so lets articulate this design in the vision (rewrite it, archive the old vision - we will rewind). and lets articulate the citations for why we do this.

wisher: lets plan to build it directly on their socks

wisher: you can pnpm patch to add the behavior they have articulated to unblock tests in the meantime

wisher: this will be good insight for them to see how you patched to fulfill the contract too

## .settled

- the 15s poll is out; a stream replaces it, in this pr
- one exchange per laptop, one outbound stream per grove; a socket is the local hand-off
- the exchange routes each entry by its tree and acks up the right stream; each text is findserted once at every layer
- the spool needs a named owner
- the vision is rewritten, the v1 vision is archived, and the stone rewinds
- the vision carries the citations for each choice
- the build runs on the rhachet socks (tree `beav/feat-mech-budgets-quarantine-via-daemon-framework`); until that tree ships, a `pnpm patch` of rhachet adds the behavior its briefs name, so the tests run now
- the patch is evidence for the rhachet crew: it shows how the sock contract was fulfilled, and what the briefs left open

## .landed

| where | what |
|---|---|
| `1.vision.yield.md` | rewritten around the exchange, the stream, and the socks |
| `appendix/research.stream-and-socks.md` | the citations |
| `appendix/evidence.sock-contract-patch.md` | the patch plan, and the contract gaps it will surface |
| `archive/v1.poll-per-tree/` | the v1 vision and its experience files |
| F14, F15 | the forks this settles |
