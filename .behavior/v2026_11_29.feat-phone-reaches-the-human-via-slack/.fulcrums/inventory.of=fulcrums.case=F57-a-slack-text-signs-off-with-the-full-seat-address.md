# F57 · a slack text signs off with the full seat address

- **fork**: the last line of each text a human reads in slack names the seat that sent it, either
  - as its full address, `— phone://grove=<grove>/tree=<tree>/clone=<clone>`, or
  - as a short name, the way the replies notice does (`heard by mechanic, in tree lessons`)
- **taken**: the full address, as the vision demos it
  - every slack demo in the vision ends so: case=1 (the hello), case=2 (a channel post), case=3 (a dm), case=4 (a reply in a thread)
  - the address is the one handle that names a single seat across groves and trees; two groves may each have a tree of one name with a `mechanic` in it. a human who wants to reach that seat from a terminal can copy the line as is
  - the replies notice is a different surface: it answers a reply a human just sent in that same thread, so the grove and the tree are already plain from context
- **rework**: clean. one render line in `setPhoneSlackPost.ts` and its snapshots; no caller parses the line, since a reply routes by thread, never by the sign-off
- **confidence**: 85%. a reviewer reads the full address as machine text on every dm; the vision chose it before the replies notice made a short form appear beside it
- **where**: `setPhoneSlackPost.ts` sender line · `skill.phone.slack.acceptance.test.ts` [case13] snapshot · vision case=1..4 · peer round 5.3 i006 r11 (`enroll-verif-snapshot-blemishes` blocker.1)
- **verdict**: open, for the commander
- **since S21**: the relay (`define.phone-reply-relay`) reads the seat address from this sign-off to route a reply across groves, so the full address is load-bearing; a short name would leave the relay no address