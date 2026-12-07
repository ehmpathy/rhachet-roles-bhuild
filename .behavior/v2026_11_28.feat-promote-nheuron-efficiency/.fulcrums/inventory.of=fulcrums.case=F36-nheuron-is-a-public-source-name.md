# F36 — the route names `nheuron`, its public source repo

- **the fork**: the 5.3 repo-rules lane asked whether `nheuron`, named in the route title and its yields, is a private notebook that `rule.forbid.private-business-in-published-roles` says to cite without its name. either keep the name, or scrub it from the committed `.behavior/` artifacts
- **taken**: keep it. `gh repo list ehmpathy --json name,visibility` reports `rhachet-roles-nheuron PUBLIC`. the rule forbids a private operator's name; a public ehmpathy repo is on its "not leaks" list ("public ehmpathy / rhachet repos and packages")
- **rework**: clean. a scrub is a rename of the route dir plus a word swap in its prose, with no code ripple; but the branch name also has the word, and a branch rename on an open pr is the dirtier half
- **confidence**: 95%. the visibility is a fact read from github, not a guess
- **where**: the route dir name, `1.vision.yield.md`, `5.1.execution.from_vision.yield.md`, the branch `beav/feat-promote-nheuron-efficiency`
- **verdict**: open for council
