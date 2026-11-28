# rule.forbid.a-pioneer-path-with-no-promotion-path

> **never trailblaze a path whose owner, seam, and switch are unnamed.**

| ⛔ forbidden | ✅ instead |
|---|---|
| "try it and see where it lands" | name the owner repo first; try it second |
| a seam with no switch named | write how consumers move off the seam, and when |
| an owner outside the home orgs | pick a home-org repo, or keep it an experiment |
| a pioneer copy of an upstream tool with no header | the header names the upstream change and says retire once it ships |

## .enforcement

- a pioneer path with no named promotion path = **blocker**

peer: `rule.always.design-the-promotion-path-before-you-pioneer.md`

---

written by human + beaver 🦫
