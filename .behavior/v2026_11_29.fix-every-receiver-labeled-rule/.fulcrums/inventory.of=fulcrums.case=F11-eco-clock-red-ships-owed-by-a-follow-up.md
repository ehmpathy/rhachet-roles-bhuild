# F11 — the eco clock red ships, owed by a follow-up pr

## .the fork

- **a)** cut the prioritizer's eco clock fields (`set_at`, `seen_at`, sponsorship `since` / `until`) to dates in #767, with a migration and a rule for sponsorship windows
- **b)** move that cut to its own pr; #767 lands with `ecowork.commit.integration` `[case46][t1]` red, named in its body as owed

## .taken

b, by the owner (the director), on the driver's scope call. seed S1.

## .why

the red is a real defect the bump exposes: the practice gate refuses clock times in tracked files, and the prioritizer writes them. the cure changes when a sponsorship starts and ends (`SQL_NOW` judges each window), so it is a schema change with a migration, outside this pr's wish (the phone's labeled-rule read). an exemption is refused by the lock; a weaker test would hide the defect.

## .rework

clean: the follow-up pr turns `[case46]` green with no change to #767's files.

## .confidence

100% — ruled by the owner.

## .where

`5.3.verification.yield.md` (blockers) · pr #767 body (`one known red, owed by a follow-up pr`) · `blocker/5.3.verification.md`

## .verdict

ruled: b.
