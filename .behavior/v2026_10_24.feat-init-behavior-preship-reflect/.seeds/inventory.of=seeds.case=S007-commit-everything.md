# seed S007: commit everything; no spurious omission

source: #601 discussion_r5098123627, on `5.5.playtest.stone:134`, 2026-12-30

## .said

why wouldnt preship stage EVERYTHING? why would we leave spurious uncommitted changes?

why would any changes exist in the tree that are not explicitly gitignored OR need to be committed and released?

everything must be either gitignored at the practice level, generically always, OR it always gets released.

please dispatch a rule into the rhachet-roles-ehmpathy mechanic to teach this.

no spurious omissions.

not only do spurious omissions block tree fells, but they also risk rework that each repo will subsequently have to do.

it either is expected to release, is already gitignored, or we need a deep reflection on why it changed in the first place.

(rhachet upgrades ARE expected to ride releases, etc)

## .settled

- preship stages every change; a file is released, ignored by the standard, or reflected on
- the file ledger goes, in 6.preship and in each 5.x stone (5.1, 5.2, 5.3, 5.5)
- the mechanic rule is filed as roles-ehmpathy #1951

## .landed

| where | what |
|---|---|
| templates | 5.1, 5.2, 5.3, 5.5 ledger text removed; 6.preship stages all |
| roles-ehmpathy #1951 | the rule for every mechanic |
