# F17 — a render names a grove only where a grove is named

- **fork:** every render prints `grove: <grove>`, with `local` for a crew on this machine · a render
  prints the line only for a named grove
- **taken:** the line is left out for a local crew. `local` is an input form, never an address, and
  a printed `local` reads as a peer's address
- **why:** `define.grains.grove-tree-clone` — `local` is cast before it is stored or printed
- **rework:** clean. one helper, `__crew_directive_grove_line`, and the sprout render
- **confidence:** 85%
- **where:** `crewwork.directive.sh`, `git.tree.behavior.sh`
- **verdict:** best-guessed; awaits the wisher
