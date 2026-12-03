# rule.always.patch-the-package-when-a-mod-refuses-a-path

> **when a package's mod check refuses a path a pioneer needs (`inits/`, `tool.yml`), the cure is a pnpm patch of the package's check. it is never a move to a `.this` role.**

## .the cues

| when… | then… |
|---|---|
| a mod file at `inits/` (a hook, a fast front, its suite) or `tool.yml` is refused by the package's mod check | patch that check in the package, with the paved patch verb, so the mod holds the path |
| the patch lands in the lockfile | its hash is set by the paved patch verb (`pnpm patch`, `pnpm patch-commit`), never typed by hand. a hand-typed hash fails `pnpm install` or hides a stale patch |
| the patch is cut | prove it: a suite red against stock rhachet (the path refused), then green against the patch (the path held) |
| the proof is green | promote it up-tree: the owner repo takes the same change to its check, then the patch is dropped after the release |

## .why

a move to a `.this` role of the same slug makes a second role, not a mod: it forks the role, and every upstream fix stops to arrive (`rule.always.pioneer-a-package-role-change-as-a-mod`). the refusal is a gap in the package's check, so the cure is in the package's check, kept as a patch until the owner takes it.

an upgrade that drops the patch is the risk: the patch suites run red against stock in every upgrade's verification, and the lockfile hash comes from the paved verb.

## .enforcement

- a `.this` role of a package role's slug made only to hold an `inits/` or `tool.yml` path a mod refused = **blocker**
- a hand-typed patch hash = **blocker**
- a patch with no red-then-green proof, or with no promotion path = **blocker**

how: `howto.promote-a-pioneered-path.md` · peers: `rule.always.pioneer-a-package-role-change-as-a-mod.md`, `rule.forbid.a-pioneer-path-with-no-promotion-path.md`

---

written by human + beaver 🦫
