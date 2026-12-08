# F11 — the withheld clock's operation is a `set`, not a `gen`

- **fork:** (a) `setPhoneTextWithheldClock` · (b) `genPhoneTextWithheldClock`, as r004 nitpick.1 asks, since it findserts the sidecar
- **taken:** (a). `rule.require.get-set-gen-verbs`: `gen` = find-or-create, and it never removes. this operation converges the clock both ways to what its input declares: present while withheld (an extant clock kept), absent when not (removed). a `gen` that deletes would break the gen ↔ del mirror the rule names. `set` is the verb for "make it match", and the findsert of the present branch lives one layer down, in `daoPhoneMailbox.genWithheld`, which is named `gen`
- **evidence:** the current body: `withheld === null` → `daoPhoneMailbox.delWithheld`; else → `daoPhoneMailbox.genWithheld`. both branches are idempotent
- **rework:** clean. a rename across two files
- **confidence:** 85%
- **where:** `src/domain.operations/phone/daemon/setPhoneTextWithheldClock.ts`
- **verdict:** flipped to (b), 2026-12-07, by the flap fix (r010 i005 blocker.1). a say not withheld now leaves the clock as is; the settle in `daoPhoneMailbox.set` is its one deleter. the operation no longer removes, so it is a find-or-create: `genPhoneTextWithheldClock`
