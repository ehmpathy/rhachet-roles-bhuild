---
rework: clean
revoke: two-way
---
# F001 — the light route's criteria check rides the 3.3.1 lane

- **fork:** done check 2 wants a criteria blocker. a light route has no `2.1` guard (`getAllTemplatesBySize.ts:44`). either add `2.1.criteria.blackbox.guard.light` with one lane, or let the 3.3.1 light lane read `$route/2.*.md` too
- **taken:** the 3.3.1 lane. it adds no guard file and keeps the size config's choice; a light route is light because it skips criteria review
- **rework:** clean — a glob moves, or a new light guard copies one lane
- **revoke:** two-way — guards are findsert per route; no published term
- **confidence:** 80% — the catch lands one stage late on light routes; a sponsor may prefer the earlier catch
- **where:** `templates/3.3.1.blueprint.product.guard.light` peer lane `requirement-expansion`
- **verdict:** null
