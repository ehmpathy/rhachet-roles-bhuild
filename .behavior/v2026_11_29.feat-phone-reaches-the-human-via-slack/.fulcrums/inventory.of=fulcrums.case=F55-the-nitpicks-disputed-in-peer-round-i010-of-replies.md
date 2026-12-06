# F55 · the nitpicks disputed in peer round i010, after late replies landed

- **fork**: fix each r10 i010 nitpick this round · leave each as it stands, with its reason
- **taken**: leave them, each `better`. the one blocker of the round (a late reply after the idle drop) is repaired: a send files its tree on a replies roll that never drops for quiet, and a landed reply puts the tree back on the say roll. none of the four names a shipped harm in this release:
  - **two groves on one workspace split replies.** this needs two groves that share one app token (`aws.params`), each with a live receiver. slack then spreads events across both sockets, and the grove that lacks the thread answers "no seat heard this line".
    - the real cure is one listener per workspace, or a forward between groves. that is a topology decision for the human, not a guess for the driver.
    - a one-grove setup (the shape every case here proves) is unaffected.
    - a guide line, or a mute on the unrouted notice when another grove may own the thread, is a clean follow-up. that mute trades against the i004 repair, which forbids a silent drop.
  - **`phone.text get` says naught of whether replies are heard.** `phone.daemon get` names each receiver LIVE or RESTING, with its why and fix (the i006 repair). a send wakes the daemon (the i008 repair). and a reply now lands however late it comes. a per-text hint would restate the daemon's status on every slack text.
  - **a fallback line on a seat-unfixable refusal.** re-raised from F54, with no new evidence. F54's reason stands.
  - **the wish says a cap per hour; the build caps 300 per minute.** the human set the cap (S17), and the pr body names it (F35, F49). the wish is the human's own artifact; the driver does not amend it.
- **rework**: clean. each is a guide line, a render line, or copy. no caller is hardened against today's shape
- **confidence**: 75%. lowest on the two-grove split: a camp that runs one app token on several groves would meet it on day one
- **where**: `genPhoneAdapterSlack.ts` auth steps · `asPhoneSlackNoticeOfLanded.ts` · `asPhoneTextGetOutput.ts` · F35, F49, F54
- **since, in round i011**: three of the four got their cheap half: a delivered dm names where its reply lands and the command that shows the listener; a refused or faulted text says to carry the words in the report; the setup guide says to let one grove per workspace read the app-level token. the topology choice and the wish's cap line stay open
- **verdict**: open, for the commander
- **human direction (S21)**: the topology is a relay. any grove may hold a socket; the grove that hears a reply relays it to the seat's grove by the sign-off address, over the tailnet (`define.phone-reply-relay`). a dead tailnet fails loud, no queue of its own. built in this pr: `setPhoneTextFromInboundOrRelay`, `phone.inbox put` of kind `inbound`, and the setup guide now says every grove may read the app-level token. the two-grove split is closed; the wish's cap line stays open