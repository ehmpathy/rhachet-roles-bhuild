# domain.term.choice.reason: roadmap

## .etymology

the road ahead, drawn, with where the traveler stands on it. it names both halves: the way (dates,
critical path) and the place on it (progress).

rejected:
- **plan** — names three artifacts at once: the roadmap, the tasktree, and the blueprint. each has its
  own owner and its own moment of change, so a reader must ask which
- **timeline** — names the dates and drops the progress and the waits
- **schedule** — an input to the roadmap: the days its sizes and waits derive. the progress sits
  outside it
- **tasktree** — the cut a roadmap is made from; it carries no date

## .evidence

- **scenario timeline**: the cut changes at a recut; the roadmap changes each day of delivery. in one
  delivery the shepherd posts many roadmap versions over one tasktree
- **test**: "does this need a calendar?" yes → the roadmap; no → the tasktree
- **invariant**: each roadmap date is derived from a size, a wait, and day 0, never typed
