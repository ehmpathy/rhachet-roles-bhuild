# rule.require.name-the-release-that-makes-a-shared-call-one-way

> **for each open call that crews share, name the release on the roadmap that makes it one-way, and get it ruled before that release.**

each fulcrum declares `rework` (clean or dirty) and `revoke` (two-way or one-way). the driver role owns both axes and the move each pair picks: `rule.always.defer-fulcrums-to-last` (bhrain/driver). the shepherd leans on them for any call the blueprint is silent on, and adds the one part a crew cannot see.

## .why

a crew knows its own release. the shepherd knows the roadmap. a call one crew ships can bind every crew after it: the first crew to publish a shared term, a contract, or an event shape settles it for the rest. that crew may read the call as its own, and ship it unruled.

## .how

- find the first release on the roadmap that carries the call out. that release sets the deadline, whichever crew raised the call
- record it on the call: `one-way at <task>`
- carry the options and your pick to the sponsor before that release
- a recut can pull that release earlier, so read it again on each recut

## .example

two crews at sandpine lean on the name of the lesson reminder event. the reminder crew ships in the first wave, the forecast crew in the third. the name is one-way at the first wave, so it is ruled before then, though the forecast crew raised it.

## .enforcement

- a shared call released one-way with no word from the seat that owns it = **blocker**: the shepherd, where
  the blueprint answers it; the sponsor, where it is silent
- an open shared one-way call with no release named = **nitpick**
- a call sent up with no pick = **nitpick**

peer: `rule.forbid.shared-calls-shipped-unruled` · `rule.require.shepherd-decides-what-the-blueprint-answers` · `rule.forbid.escalate-what-the-blueprint-answers` · `rule.forbid.crew-fulcrums-left-unruled`
