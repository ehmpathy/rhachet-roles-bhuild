# rule.forbid.block-a-novel-concept-on-a-release

> **never park a novel concept on another repo's release when a sanctioned seam can run it today.**

| ⛔ forbidden | ✅ instead |
|---|---|
| "blocked until the package publishes" | run it through a seam; dispatch the upstream change beside it |
| a concept that waits on every consumer to upgrade | link it, or patch it, and prove it now |
| a seam that skips a review, quota, credential, or release gate | a sanctioned seam only; the gates stay |
| a seam left live after its release lands | switch consumers and retire it |

## .enforcement

- a novel concept parked on a release where a sanctioned seam exists = **blocker**
- a seam that skips a human gate = **blocker**

peer: `rule.always.pioneer-without-interdependency-friction.md`

---

written by human + beaver 🦫
