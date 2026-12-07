# F14 — the new supervisor verbs ship as `git.crew.*`, not `crew.*`

- **fork:** `rhx crew.stow` / `crew.resume` / `crew.directive`, as the vision gallery wrote them · `rhx
  git.crew.stow` / `git.crew.resume` / `git.crew.directive` / `git.crew.stow.timer`, as every extant
  crew verb ships (16 of them)
- **taken:** `git.crew.*`. the lib functions keep the short name (`crew.directive`, `crew.stow`),
  the same split every peer verb has (`git.crew.ledger` → `crew.ledger`)
- **why:** a second family prefix for one subject is a synonym at the surface a human types; the
  readme and the family clamp count one `git.crew.*` family
- **rework:** clean. a rename of the entrypoint files; no contract reads the name
- **confidence:** 85%. the wish named no verb; the gallery's shorter form was the vision's coinage
- **where:** `supervisor/skills/git.crew.{directive,stow,resume,stow.timer}.sh`
- **verdict:** best-guessed; awaits the wisher
