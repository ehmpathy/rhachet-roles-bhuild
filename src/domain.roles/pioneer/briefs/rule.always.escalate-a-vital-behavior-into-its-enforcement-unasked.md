# rule.always.escalate-a-vital-behavior-into-its-enforcement-unasked

> **the moment a behavior is named vital, escalate it into its enforcement, the same turn, with no ask: name its constraints, declare each, and enforce each. the enforcement tactics are three: a nudge inside every act that touches it, an alarm on each breach that can stand while every seat idles, and each breach opened as an incident to repair at once.**

## .when it fires

- a promise is said to matter: a flag that promises a view, an order that promises a doer, a rule a human states as a must
- a behavior row is added to a role's inventory of intended behaviors: every row there is vital by that inventory's law
- a breach of a behavior is seen for the first time, and no enforcement stood for it

the trigger is the name, not a miss. the ladder rule climbs a trait after a fire or a correction; this rule does not wait for the fire.

## .the moves

1. **name the constraints, by kind.** an invariant (we keep it true inside), an assumption (the world keeps it; we hold its evidence), a guarantee (we keep it for a consumer). a vital behavior usually holds all three: the promise, what it rests on, and who relies on it
2. **declare each.** a declaration says what must be true and never names its enforcement. an invariant lands as a constraint entry under the role whose act could break it (`rule.require.a-constraint-is-paved-under-the-role-its-behavior-constrains`). the behavior row then holds an `## .escalation` block: one line per constraint, with a citation of its entry where one stands
3. **enforce each.** pick each enforcement from the ladder, earliest rung first. three tactics, each a row of the block:

| tactic | what it is | the rung | the how |
|---|---|---|---|
| nudge | a line in the output of every verb whose act touches the behavior, which names the owed act as an exact call; or, stronger, a refusal at the one door of the act | in the path of the act | `howto.mechanize-via-skill-pointers` · `howto.mechanize-invariants-via-skill-guards` |
| alarm | a read off every turn that holds the world to the promise and wakes the owner one seat up on a breach | the monitor, after the fact | `howto.mechanize-alarms-via-daemons-or-crons` |
| incident | each breach the alarm or a reader finds is opened as an incident, owned, with an hour, and repaired at its cause | the response on a break | the role's incident verb |

## .the order, and the reactive law

- nudge first: it is the proactive door. the alarm is for the residual the nudge cannot reach: a state that goes bad while no verb runs. a hook, poll, or sweep before the door is tried breaks `rule.forbid.a-reactive-mechanism-before-a-proactive-attempt`; the block's nudge row is that proof
- a refusal where the act has one door beats a pointer; a structural form (the shape leaves no path to the breach) beats both. name the strongest that holds
- one incident per breach state, keyed as the alarm keys its state; a repeat while the incident is open joins it, never a second incident

## .a reasoned none

each row may read `none: <why>`. for a constraint kind, the why holds three words or more. for a tactic, the none cites the one brief whose law allows it: a nudge none cites `howto.mechanize-via-skill-pointers` (no verb's act touches the behavior), an alarm none cites `howto.mechanize-alarms-via-daemons-or-crons` (no bad state can stand with every seat idle). an incident never reads none: every breach of a vital behavior is a defect. a row that a seat finds not vital leaves the inventory; it does not pass by a reflexive none.

## .the peers

- `rule.always.mechanize-each-vital-trait-up-the-ladder`: the climb of any trait, and the three things a fire lands. this rule is the trigger before any fire, and the shape of the enforcement
- `howto.pioneer-a-guarantee`: one kind, a promise kept later. this rule spans the three kinds and adds the incident per breach
- `rule.always.cure-a-rough-tool-ahead-of-the-next-caller`: the same-turn bar for a tool met rough; here, for a behavior named vital
- `rule.require.choose-the-cheapest-rung-that-holds-the-cure`: which rung one cure lands on; here, one row per tactic, each on its cheapest rung that holds

## .the test

> **if this behavior broke tonight, which act would have nudged, which alarm would wake whom, and which incident would open, with no seat that chose to look?**

any answer "none" with no cited law → the escalation is owed, this turn.

## .enforcement

- a behavior named vital with no `## .escalation` block, the same turn = **blocker**
- a block with an absent kind or tactic, or a carrier absent on disk = **blocker**
- a brief named as a carrier = **blocker** (role=collaborator `rule.forbid.exhortation-in-place-of-a-mechanism`)
- an alarm or hook built where the nudge was never tried = **blocker**
- a breach seen and no incident opened = **blocker**
- a `none:` that cites a law which does not fit the behavior = **nitpick**

---

written by human + beaver 🦫
