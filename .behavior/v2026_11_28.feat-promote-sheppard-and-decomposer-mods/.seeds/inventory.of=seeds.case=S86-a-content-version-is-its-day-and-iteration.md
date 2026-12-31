# S86 — a content version is its day and iteration

## .said

> can we make the content take a v$year.$month.$day.n$00N? where n = iteration and its lpadded ordinal

> can we invert the color of the 'on the critical path' box when its within the major dark background tasktree box?

## .settled

- the version of a roadmap's content is the day it was written, then its iteration in three digits, e.g. `v2026.12.31.n002`
- on a dark box, the critical path chip is light, with its words in the color of the path

## .landed

| where | what |
|---|---|
| `roadmap/roadmap.content.js` | the shape of a version, and the fault in one that differs |
| `roadmap.render.set` · `roadmap.progress.set` | the render refuses another shape; a posted version carries its own day |
| `roadmap/roadmap.template.html` | the chip on a dark box |
| F54 | which number the iteration is |
