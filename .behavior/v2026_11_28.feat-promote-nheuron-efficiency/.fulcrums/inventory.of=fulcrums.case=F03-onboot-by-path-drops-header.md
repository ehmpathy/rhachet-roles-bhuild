# F03 — behaver onBoot calls the front by path; the `💪 init role` header leaves bound context

- **the fork**: (a) keep `rhachet run --repo bhuild --role behaver --init claude.hooks/sessionstart.boot-behavior` · (b) `bash .agent/repo=bhuild/role=behaver/inits/claude.hooks/sessionstart.boot-behavior.sh`
- **taken**: (b). (a) starts two `sh` shims and the `run.bun` binary (`node_modules/rhachet/bin/run:37`) before the front runs, which erases the win the front exists for. (b) is the run path #749 names for the `mech.yml` entry, so the hook line and the budget line match
- **cost**: the `💪 init role repo=bhuild/role=behaver/init=…` line the wrapper prints leaves a bound session's context. it carries no behavior content
- **rework**: clean — one string in `getBehaverRole.ts`
- **confidence**: 80%
- **where**: item 32
- **verdict**: —
