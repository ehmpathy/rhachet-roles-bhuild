# F19 — a defect in the wake cli meets the skill's one fallback, so no second clamp is owed

## .the fork

- **a.** add a clamp that injects a defect into the body of `cli.bulletinWake`, after its modules load, and asserts the exit
- **b.** rest on the skill's one fallback: any nonzero exit of the wake call, a load failure or a defect in the body, takes the same `else` branch of `bulletin.sh`, which `[case14]` clamps

## .taken

b. `bulletin.sh` runs the wake as `if woke="$(node -e ...)"; then ... else <the one 💥 line> >&2; fi`. a defect thrown inside `cliBulletinWake` is an unhandled rejection, so node exits nonzero, and the branch the poster sees is the one `[case14]` reaches with a broken package path. the post has landed before the wake runs, so either path exits 0 with one stderr line. a body defect clamp would need a fake seam in the shipped cli for this test alone.

## .rework

clean: a defect clamp is one more test case plus an env seam in the cli, with no ripple to callers.

## .confidence

85%. low only in that the raw node stack of a body defect reaches the poster's stderr above the fallback line; that stack is a defect report, and it is meant to be loud.

## .where

- `src/domain.roles/dispatcher/skills/bulletin.sh` (the wake call)
- `src/domain.roles/dispatcher/skills/bulletin.integration.test.ts` (`[case14]`)

## .verdict

disputed on review (5.3 i002 r2 nitpick.1); awaits the council.
