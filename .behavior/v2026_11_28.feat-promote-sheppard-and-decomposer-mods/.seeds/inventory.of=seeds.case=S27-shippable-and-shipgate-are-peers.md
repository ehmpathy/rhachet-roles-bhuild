# S27 — shippable and shipgate are peers

## .said

> code late or shippable late?

> seems like shippable and shipgate are peer terms

> we should formalize the definition of shipgate vs shippable here too right?

## .settled

- the alarm is `shippable-late`
- `shippable` is the status of a task whose work is complete; the `shipgate` is where it waits for the sponsor's word
- both are defined here, each beside the other

## .landed

| where | what |
|---|---|
| `src/domain.roles/shepherd/briefs/define.shippable-and-shipgate.md` | the definition |
| `.agent/repo=.this/role=any/briefs/domain.terms/role=shepherd/` | `term=roadmap.shippable`, `term=delivery.shipgate` |
| F37 | `codeDone` → `shippable`, release gate → shipgate |
