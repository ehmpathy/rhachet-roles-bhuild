---
rework: clean
revoke: two-way
---
# F002: the rule is named implicit-background, with telepath's riddles as parent

- **the fork**: author `rule.forbid.riddles-and-implicit-background` whole in behaver, as issue #869 drafts it; or author only what telepath lacks, and cite telepath for the rest
- **taken**: the second. bhrain's telepath role already ships `rule.forbid.riddles` and `rule.forbid.decode-friction`, which forbid riddles and undeclared terms in any prose. a second full rule would be a twin that drifts. behaver adds `rule.forbid.implicit-background`: a reference out to an artifact the reader must open, and a bare id in pull text, with examples in pull vocabulary (`rule.require.specialize-a-rule-its-readers-look-past`)
- **rework, clean**: one rule file and its `.min`; no caller depends on it yet
- **revoke, two-way**: a rule name in a role package can be renamed in a later release
- **confidence, 88%**: the parent ships at bhrain `v0.39.0`, the peer floor, so no consumer lacks it. the rest of the doubt: issue #869's author may want the rule whole in behaver, where a reader who never boots telepath sees it
- **where**: `1.vision.yield.md`, sections `not ours` and `what this builds`
- **verdict**: null
