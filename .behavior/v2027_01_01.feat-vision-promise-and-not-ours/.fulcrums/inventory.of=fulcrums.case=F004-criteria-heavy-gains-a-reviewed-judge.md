---
rework: clean
revoke: two-way
---
# F004 — 2.1 heavy gains a `reviewed?` judge so its lane can refuse

- **fork:** `2.1.criteria.blackbox.guard.heavy` has `peer: []` and no `judges`. a peer lane there needs some judge. add `reviewed? --allow-blockers 0` alone, or also `approved?`
- **taken:** `reviewed?` alone, the same form as `1.vision` and `3.3.1`. no `approved?`: the heavy criteria stone gains no human gate
- **why the judge at all:** bhrain refuses a guard with peer reviews and no judges — `setStoneAsPassed.js:328` (rhachet-roles-bhrain 0.46.0), `BadRequestError('guard has reviews but no judges')`
- **rework:** clean — one judge line
- **revoke:** two-way
- **confidence:** 95% — only the `approved?` omission is a choice; the `reviewed?` judge is forced
- **where:** `templates/2.1.criteria.blackbox.guard.heavy`
- **verdict:** null
