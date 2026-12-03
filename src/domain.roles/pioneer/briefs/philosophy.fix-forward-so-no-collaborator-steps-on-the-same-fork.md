# philosophy.fix-forward-so-no-collaborator-steps-on-the-same-fork

> **when you meet a defect or a friction, fix it now, at its cause, so the next collaborator never meets it.** every defect left in place is a fork in the trail that someone else will step on.

## .the fork in the trail

a defect is not a private event. a broken verb, a stale brief, a render that misleads, a guard that refuses the right act: each one waits on the trail for the next seat. that seat pays the same cost again: the stumble, the diagnosis, the workaround, the lost hour. in a fleet of many seats, one defect left in place is paid many times over, and each payer believes it is the first.

the seat that just met the defect is the cheapest seat to cure it. it holds the context, the repro, and the cause, right now. that context evaporates at the end of the turn; a later seat starts from zero.

## .why fix forward wins

1. **the cost of a defect is per encounter, not per defect.** a defect met by ten seats costs ten diagnoses. a cure costs one.
2. **a noted defect is not a fixed defect.** "i'll flag it for later", a dream with no owner, a row in a report: each leaves the fork in the trail. the next collaborator does not read the note; it steps on the fork.
3. **a workaround hides the fork from the next seat.** a seat that routes around a defect gets through, and leaves the trap armed and now invisible. a workaround is a gift to yourself, paid for by your peers.
4. **friction compounds into culture.** a fleet that tolerates small defects teaches that defects are normal, that the tools lie, and that every seat must check each result twice. a fleet that fixes on sight teaches that the trail is sound, so seats move fast and trust their tools.
5. **collaborators are distributed solvers.** no central seat sweeps the trail. each seat maintains what it touches. if the seat that met the defect does not cure it, no one will.
6. **forward, never back.** a fix forward keeps every prior behavior and cures the defect at its cause. a revert, a raised bound, a switched-off check, or a hold until someone else acts each put the trail back where the fork was, or move the fork.

## .the canon

- **the boy scout rule** (Robert C. Martin, after Baden-Powell): leave the campground cleaner than you found it
- **Toyota, the andon cord**: any worker who sees a defect stops the line and fixes it at once, since a defect passed on costs far more downstream
- **broken windows** (Wilson and Kelling): one defect left visible invites more, and signals that no one cares for the place
- **W. Edwards Deming**: a defect is a fault of the system, not the worker; so the cure goes into the system, where every worker benefits

## .what it means in practice

- a defect or friction you meet: cure it this turn, at its cause, in its owner's door (`rule.always.fix-forward-under-scouts-honor`, bhrain/driver)
- too large for this turn: open the cure now, with an owner and an hour, so it is in flight before you move on; never a bare note
- a tool that failed you: cure the tool, never route around it (`rule.always.cure-a-rough-tool-ahead-of-the-next-caller`)
- the same friction met twice: the first fix did not hold; cure the cure, and climb a rung (`rule.always.mechanize-each-vital-trait-up-the-ladder`)

## .see also

- `philosophy.prevent-defects-dont-alarm-on-them` — its twin: the cure is a prevention, in the door
- `philosophy.pioneer-paves-the-trail` — the pioneer leaves pavement behind
- `philosophy.pavement-saves-nature` (bhrain/learner) — mend the tread, never braid a second path

---

written by human + beaver 🦫
