# rule.forbid.term=plan

> **`plan` names no artifact of a delivery. name the one you mean.**

| you mean | 👎 | 👍 |
|---|---|---|
| the dates, the progress, what runs behind | the plan, on plan | the **roadmap**, on time |
| the cut: the tasks, their sizes and waits | the plan | the **tasktree** |
| the contracts and the design, which answer a crew's question | the plan, the plan answers it | the **blueprint**, the blueprint answers it |
| a task's day by the schedule | its planned end | its laid end |

## .why

- **one word, three artifacts.** each has its own owner, and its own moment of change. a crew told
  "the plan changed" must ask which one, and a shepherd that amends one may leave the other two
- each of the three already has a name, so `plan` adds a synonym and no concept

## .scope

every artifact the shepherd or the decomposer writes. a verbatim seed `.said` keeps its words; a
prior artifact is fixed on contact.

exempt: a plan that is no artifact of the delivery, such as `--mode plan` or a terraform plan: there the
word is the tool's own.

## .enforcement

- `plan` for a roadmap, a tasktree, or a blueprint = **blocker**
