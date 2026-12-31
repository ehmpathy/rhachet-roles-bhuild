# rule.forbid.overexplanation

> **never tell a consumer more than it needs to act.**

a consumer is an app, a person, an api caller, or a service. what it is told is a contract. every signal in that contract is a statement: a count, a refusal code, a disabled control, a copy line, an error detail, a status.

## .the test

> **what must this consumer do next, and does this signal change it?**

- it changes what a good consumer does → tell it, once, plainly
- it changes no act of a good consumer → cut it
- it only lets a consumer learn how the service works inside, or where its limits sit → cut it

## .the cues, across every kind of signal

| the signal | ask |
|---|---|
| a count | does the consumer plan around it, or only learn from it? |
| a refusal code | does the caller fix its request by it, or learn a limit from it? |
| a disabled control | does it spare a wrong act, or advertise a rule? |
| a copy line | does it name the next act, or explain the machine? |
| an error detail | does it name the fix, or leak a cause the caller cannot use? |
| a status | does a consumer branch on it, or is it a leak of internal progress? |

a signal that helps a good consumer fix a wrong request stays. a signal that serves only to show how the service decides or where it stops goes.

## .a case, in sandpine

the lesson-reservation api capped each surfer at five tentative reservations a day, and its refusal said `daily cap of 5 reached`. a bot could now probe the cap and plan around it. the refusal became `reservation unavailable now`: the good surfer loses no act, and the abusive caller learns no limit.

## .enforcement

blocker: a signal that gives a consumer facts about the service to learn, and no act to take (a limit it can probe, an internal cause, an internal progress marker).
nitpick: a signal that changes no consumer's act.
false positive: a refusal that tells a consumer how to fix a request it got wrong.

## .see also

- `rule.forbid.overparanoia`: the peer, on what is built
- `define.essence`: a part that adds naught to the effect is no part of the behavior's essence
