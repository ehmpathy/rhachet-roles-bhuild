# rule.require.pioneer-tests-fly-like-jetpacks

> **a pioneer blazes the pavement; it moves like it has a jetpack, never like it wades in molasses. its tests mark the boundaries, they never exhaust them. each runs fast in walltime: a pioneer test over 1 minute instafails.** the promotion is careful, thorough, exhaustive; the pioneer is rapid, effective, efficient.

| ⛔ forbidden at pioneer time | ✅ instead |
|---|---|
| a matrix or edge sweep per boundary | one case per boundary: the edge that proves the line, red without the cure, green with it |
| a suite file over 60s walltime | cut it under 60s, or it fails. no timeout raise, no skip |
| a fresh shell, clone, repo, or network read per case | one shared setup (`useBeforeAll`, `useThen`), stand-ins for slow deps |
| the whole role's suites for a one-file change | only the suites that read that file |
| the thorough suite written now | written at promotion, in the owner package |

test: **does each boundary of the cure have exactly one case, and does the suite finish in under a minute?**
enforcement: a pioneer suite over 60s = **blocker** (the gate instafails it) · an exhaustive sweep at pioneer time = **nitpick**.
peer: `howto.promote-a-pioneered-path` (the thorough suite lands there).

---

written by human + beaver 🦫
