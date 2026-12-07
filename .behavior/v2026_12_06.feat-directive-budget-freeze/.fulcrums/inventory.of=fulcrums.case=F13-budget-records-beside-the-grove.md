# F13 — a budget is one file per target under `~/.directivework/budgets/`, read on the grove it runs on

- **fork:** a file per target in the director's own dir (`~/.directivework/budgets/<kind>=<slug>.json`)
  · a key inside the supervisor's `~/.crewwork/` · a record in the prioritizer's eco database
- **taken:** the director's own dir, one file per target (`directive=<slug>` or `org=<org>`),
  `{ target, crews }`, written whole via a temp file under one flock; no timestamp. the sweep reads
  it through `rhx directive.budget get --output json`, never the files. `get` takes no `--grove`:
  it reads the grove it runs on, so the gallery's `--grove` line drops (the sweep runs grove-side)
- **why:** the seam says the director declares and never reaches into the grove; a director-owned
  dir keeps the supervisor's records free of a second writer, and the eco database is per repo, not
  per grove
- **rework:** clean. one reader (the sweep, through the skill's json); a move of the dir is one env
  default (`DIRECTIVEWORK_DIR`)
- **confidence:** 70%. the dir name is a coinage; the per-grove place is the wisher's (F4)
- **where:** `director/skills/directive.budget.sh`
- **verdict:** best-guessed; awaits the wisher
