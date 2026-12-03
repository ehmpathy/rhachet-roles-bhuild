# rule.forbid.a-reactive-mechanism-before-a-proactive-attempt

> **never add, revive, or widen a reactive mechanism (a hook, a stop check, a poll, a sweep) for a behavior until a proactive attempt to cure that behavior was made and its proof is on record.** the reactive mechanism is the last resort; the proof is its ticket.

## .what each term means

- **proactive**: a constraint in the one door every instance of the act must pass (the verb that grants, asks up, answers a modal, writes a file, prints a state). it acts before the act, on the act's structured input, and refuses with the fix
- **reactive**: a mechanism that reads the act or the reply after it happened (a Stop hook over prose, a PostToolUse scan, a cron that sweeps for drift). it pays on every event, catches only what slipped through, and goes dark when quarantined
- **proof of the attempt**: a record that names, for the behavior, each door searched and what became of it

## .the proof, per behavior

the change that adds or revives a reactive mechanism carries a `proactive:` block, one row per door:

```
proactive:
  - door: <the verb or render every instance of the act passes>
    read: <the command or file read that shows the door>
    outcome: built (<path>) | cannot hold it (<why, from the read>)
  - residual: <the instance that still passes every door, with the read that shows it>
```

a reactive mechanism is allowed only for the `residual:` row, under the role's hook count cap, with the hook it displaces named.

## .the order of search

1. the verb that performs the act: constrain it
2. the render that feeds the brain's choice: make it print the true state and the owner's verb
3. only when no verb or render can hold it: a reactive mechanism, for the residual alone

## .the test

> **can I name each door this act passes, and show what became of each, by a read?** no → the proactive attempt is owed first; the reactive mechanism waits.

## .enforcement

- a hook, stop check, poll, or sweep added or revived with no `proactive:` proof = **blocker**
- a proof row with no read (a door called "cannot hold it" on a guess) = **blocker**
- a reactive mechanism wider than the `residual:` row = **blocker**
- a proof that names one door where the act passes several = **nitpick**

## .the next rung

this brief is the fluid rung. the solid rung: the manifest that declares a role's hooks refuses a new hook row with no `proactive:` proof path, exit 2, the fix printed.

## .see also

- parent: `rule.always.mechanize-each-vital-trait-up-the-ladder` (proactive before reactive)
- argument: `philosophy.prevent-defects-dont-alarm-on-them`
- peers: `rule.require.choose-the-cheapest-rung-that-holds-the-cure` · `rule.forbid.userpromptsubmit-hooks`

---

written by human + beaver 🦫
