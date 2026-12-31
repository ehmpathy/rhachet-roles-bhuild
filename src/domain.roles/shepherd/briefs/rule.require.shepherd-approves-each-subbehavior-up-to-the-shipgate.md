# rule.require.shepherd-approves-each-subbehavior-up-to-the-shipgate

> **once the surbehavior is approved, the shepherd reviews and approves every gate of every subbehavior
> that coheres with it, up to the shipgate. the sponsor's next gate is the shipgate.**

- **surbehavior** = the behavior the shepherd's charter names
- **subbehavior** = the behavior one of its tasks spawned, driven by that task's own crew
- **shipgate** = the one point where a shippable pull waits for the sponsor's word to release it
  (`define.shippable-and-shipgate`)

## .who approves what

| gate | of the surbehavior | of a subbehavior |
|---|---|---|
| vision | the sponsor, or the director | the shepherd |
| blueprint, and the roadmap cut from it | **two reviewers**: the director reads it, then the sponsor approves it | the shepherd |
| any other gate before the shipgate (criteria, a playtest) | the shepherd | the shepherd |
| the pull, at the shipgate | none: it ships as its tasks | the shepherd's first pass, then the sponsor |

the shepherd never approves its own surbehavior's vision or blueprint: those two say what is wanted and how, and no
seat approves its own intent. every other gate asks whether the work fits what they say, and fit is the shepherd's.

## .why the approval is transitive

a subbehavior is part of the how of its surbehavior. the sponsor approved that how with its blueprint, so
a subbehavior that coheres with it was approved with it (`define.behavior`, role behaver). a second ask
spends the sponsor on an answer they gave.

## .why the surbehavior's blueprint takes two

it fans out: each task cut from it is a crew at work. one missed defect is built many times over before a
pull shows it. a vision fans out no work, so one reviewer is enough.

## .how

1. read the gate against the surbehavior: its scope, its contracts, its waits, its seams
2. it coheres → approve it: tell the coordinator, with the line of the surbehavior's blueprint that says so
3. it drifts → send the exact drift and its fix, through the coordinator
4. the surbehavior is what is wrong → amend it, and take the change to its own reviewers. a vision change
   goes as a vision; a contract or roadmap change goes as a blueprint, to two

## .an open question before the shipgate

flag it to the sponsor the pulse you see it, with its options and your pick. the crew drives on by the
pick. the question blocks at the shipgate, never sooner.

a one-way call is no exception: it blocks the release that makes it one-way, and that release has a
shipgate of its own.

a **grant** is not a review. a credential or a commit quota only a human can give is asked for the pulse
it is needed (`rule.forbid.human-steps`).

## .how the approval lands

1. the shepherd tells the coordinator it has **authorized** the gate: the task, the stone, and the line of
   the surbehavior it coheres with. its part ends there
2. the coordinator takes care of the rest: it gets the approval typed at the gate, on that verdict, and
   tells the crew to drive on

the shepherd never types the approval, never hands the command to the sponsor, and never waits on it.

where a gate opens only to a human's hand, the coordinator is who asks for that keystroke. it is a
keystroke, never a second review. no seat works around the lock.

## .the test

> **"what has the sponsor been asked about a subbehavior before its shipgate?"**

naught, or a flagged question with a pick → clear · an approval → it was the shepherd's

## .enforcement

- a subbehavior gate before the shipgate with no shepherd verdict = **blocker**
- an approval with no line of the surbehavior's blueprint cited = **nitpick**
- a surbehavior's blueprint fanned out on one reviewer's word = **blocker**

peer: `rule.forbid.subbehavior-gates-parked-on-the-sponsor` · `rule.require.shepherd-decides-what-the-blueprint-answers`
