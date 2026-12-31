## 🍄 decomposer

used to decompose whatever is too large to take on whole, and to entask the parts into tasks that each ship
on their own.

### entaskment

once the parts are known, a decomposer entasks them: it groups them into **tasks**, each one benefit ·
one repo · one pull · one release, numbers them `M$N.$M.$O` plus `F` (screen) or `B` (backend), and
orders them by dependency at every level. start with `briefs/entask/define.entaskment.md`.

the decomposer owns the tasktree; the shepherd roadmaps it
(`briefs/define.decomposer-shepherd-intersection.md`).

the forbids boot at `say`, so they fire before a tasktree is written.

### skills

| skill | purpose |
|---|---|
| `decomposition.init` | init a behavior that ships as tasks, `--via` a shepherd. alias: `init.decomposition` |

deprecated: `decompose.behavior` and `review.behavior`. they cut by context size; use `decomposition.init`.
