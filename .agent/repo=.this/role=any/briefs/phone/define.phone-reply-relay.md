# define.phone-reply-relay

## .what

a slack reply reaches its seat the way a call reaches a phone across cell towers: it lands on
whichever grove slack picks, and that grove relays it to the grove of the seat it answers.

| cell network | phone reply relay |
|---|---|
| a call lands on any tower in range | slack hands the reply to any grove's open socket |
| that tower finds the phone's tower | that grove reads the seat address from the thread's sign-off |
| it hands the call over the backhaul | it writes the reply into that grove's inbox, over the tailnet |
| the home tower rings the phone | that grove's daemon delivers it to the seat |

status: built, in `setPhoneTextFromInboundOrRelay`; the seat's grove takes it as `phone.inbox put`
of kind `inbound`.

## .why a relay

- slack spreads one app's events across every socket the app keeps open. two groves on one
  workspace each hear about half the replies, at random
- an app per grove would split the human's dms across several bots, and cost a setup per grove
- so every grove may connect, and the grove that hears a reply passes it on

## .why no register

a cell network keeps a register of which tower each phone sits on. the relay needs none:

- every slack text a seat sends ends with its full address, `phone://grove=…/tree=…/clone=…`
- the address rides in the message, so any grove routes a reply alone, from slack's own history
- naught to sync between groves, and naught to go stale
- the bot alone may edit its own posts, so no human can redirect a reply by an edit of the sign-off

⇒ the sign-off (fulcrum F57) is the route key, not decoration. shorten it and the relay loses
its address.

## .the backhaul

- the tailnet is the backhaul, and the cross-grove inbox write is the one the phone already uses
  when a clone texts a clone on another grove. no new channel, no daemon-to-daemon protocol
- a relay to a grove it cannot reach fails loud: logged with the grove and the cause, and the
  slack envelope stays unacked, so slack sends the reply again to whichever socket is open
- no queue of its own beyond that. a dead tailnet already stops every other cross-grove act, so
  it is the larger fault to fix first
- a home grove that has no such tree, or two, settles the reply unrouted: that is final, so a
  resend would only loop
- the seat's grove admits the writer itself [i007]: the sign-off says where to look, never who
  may write

## .rejected: each grove polls its own threads

- no cross-grove hop, and no split
- but a reply waits for the next poll, not seconds
- slack's thread-read rate limit caps it as threads and groves grow
- a fresh top-level dm line has no thread, so each dm the grove posted in needs its own poll

## .see also

- `define.grains.grove-tree-clone` — the address the sign-off carries
- `rule.forbid.address-by-repo-branch-or-box` — why the address names grove, tree, and clone
