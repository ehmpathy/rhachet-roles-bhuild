# philosophy.prevent-defects-dont-alarm-on-them

> **a system that prevents a defect costs once. a system that alarms on a defect costs every time, and still needs a rescue.** build the pit of success: the easy path is the right path, and the wrong act cannot run.

## .the two kinds of systems

| | a system that prevents | a system that alarms |
|---|---|---|
| where the check sits | in the one door the act must pass, before the act | beside the act, after it happened |
| what it costs | once per act, and only on the act | on every event, most with naught to catch |
| what it asks of a brain | naught: the wrong act refuses, with the fix | vigilance: read the alarm, judge it, act |
| how it fails | loud: the act refuses | quiet: the alarm is muted, quarantined, or ignored |
| what it leaves behind | a world where the defect never occurred | a defect plus an alarm plus a rescue |
| what it teaches | the right path, at the moment of the act | that defects are normal, and rescues are the job |

## .why prevention wins

1. **an alarm is a defect that already shipped.** by the time a reactive check fires, the harm is done: the wrong ask reached the human, the seat sat idle, the bad commit landed. the alarm can only report the loss. prevention alone keeps the loss out of the world.
2. **vigilance runs out; a constraint does not.** a brain under load misses an alarm, mutes a noisy one, or reads it through the belief that caused the defect. a refusal in the door needs no one awake to work.
3. **alarms cost attention, the scarcest asset an org holds.** each alarm pulls a human or a seat out of its work to judge it. a fleet of alarms turns every collaborator into a monitor, and the human into the last detector.
4. **alarms breed more alarms.** a check that fires after the fact catches only what slipped past, so each new slip asks for one more check. each one pays on every event, the fleet slows, and the checks get quarantined for cost, which leaves no check at all. a door constraint replaces the whole class.
5. **emergencies are a symptom, not a job.** an org that lives on rescues has built its defects into its process. each fire proves a door lacked its constraint. the cure is never a faster responder; it is fewer ways to fail.
6. **the pit of success shapes behavior with no persuasion.** when the easy path is the right path, every collaborator, new or tired or rushed, does the right act by default. no brief has to be read; the structure carries the knowledge.

## .the canon

- **W. Edwards Deming**, point 3 of 14: cease dependence on inspection to achieve quality; build quality into the product in the first place
- **Shigeo Shingo**, poka-yoke: a mistake-proof device makes the wrong act impossible, so no inspection has to catch it
- **Taiichi Ohno, Toyota**, jidoka: a machine stops itself at the first defect and refuses to pass it on
- **Rico Mariani**, the pit of success: a well-designed system makes it easy to fall into the right practice and hard to fall into the wrong one
- **James Reason**, the swiss cheese model: an alarm layer has holes; the layer that holds is the one that removes the hazard

## .what it means in practice

- before a hook, a stop check, a poll, or a sweep: find the door, and constrain the act there (`rule.forbid.a-reactive-mechanism-before-a-proactive-attempt`)
- before a brief row that asks a brain to remember: ask which verb could refuse the wrong act. a brief tells what holds; the door makes it hold
- when an alarm fires: read it as a report that a door lacks its constraint, and cure the door
- a reactive mechanism is the last resort, for the residual a door cannot see, and it names the door search that proved it

## .see also

- `rule.forbid.a-reactive-mechanism-before-a-proactive-attempt` — the rule this argues for
- `rule.always.mechanize-each-vital-trait-up-the-ladder` — the ladder, proactive before reactive
- `philosophy.fix-forward-so-no-collaborator-steps-on-the-same-fork` — its twin: the cure lands at once
- `rule.require.safe-by-default` (ergonomist) · `rule.require.pitofsuccess` (mechanic)

---

written by human + beaver 🦫
