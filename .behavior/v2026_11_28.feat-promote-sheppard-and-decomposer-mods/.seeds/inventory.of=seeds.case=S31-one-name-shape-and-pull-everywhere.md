# S31 — one name shape, and `pull` everywhere

## .said

> keep --via shepherd | marathon ; have decomposition.init be the main, init.decomposition an alias; and yes, say pull everywhere. ;;; yes, status

## .settled

- `--via shepherd | marathon` stays
- `decomposition.init` is the skill, noun first as its peers are; `init.decomposition` is its alias
- a pull request is a `pull` in every line these two roles write
- a roadmap entry carries `status`

## .landed

| where | what |
|---|---|
| `src/domain.roles/decomposer/skills/decomposition.init.sh` · `init.decomposition.sh` | the skill, and its alias |
| `src/domain.roles/{shepherd,decomposer}/` | `pull` in prose, output, and tests; `gh pr` stays in a gh command |
| `src/domain.roles/shepherd/skills/roadmap.render.sh` | reads `status`, and names it to data that still carries the old key |
| fulcrums F27, F37 | the calls |
