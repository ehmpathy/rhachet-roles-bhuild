# F10 — the gate guard keeps the `assert` prefix of its cli peers

## .the fork

- **A**: name the guard `assertRadioGateReleaseCall`, as `assertRadioQueueFlagsRead` and `assertRadioQueuePositionalsAbsent` are named in the same cli entry
- **B**: rename it to a sanctioned verb (`get*`, `set*`, `gen*`, `del*`, `as*`, `is*`)

## .taken

A. `rule.require.get-set-gen-verbs` covers domain operations and dao methods, and exempts cli entry points. the guard sits in `src/contract/cli/`, returns no value, and throws. each sanctioned verb would misname it: it gets no record, sets none, and casts none. a rename would split it from the two guards it sits beside.

## .rework

clean: one rename and one import line.

## .confidence — 80%, why low

the reviewer reads the rule as a bound on any named operation. the exempt list names "contract/cli entry points", not the guards a cli file imports.

## .where

`src/contract/cli/assertRadioGateReleaseCall.ts` · peer report r004 nitpick.1

## .verdict

open
