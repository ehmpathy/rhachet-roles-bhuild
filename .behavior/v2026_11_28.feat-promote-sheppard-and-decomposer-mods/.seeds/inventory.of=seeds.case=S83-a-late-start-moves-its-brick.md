# S83 — a late start moves its brick

## .said

> can we better visualize late start? lets show a task that has a late start, started 3 days late, 1 day after its span, with a 2 day span (1d code, 1d ship); and one never started with a 2 day span; and one started 3 days late with a 5 day span

> how about instead of the pill when it starts, why dont we just move the box to the start date when it actually starts, and leave a dotted outline for where we expected it to start (e.g., dragged forward visually)

> can the late bricks still be bricks? just with an extra outline around them, in the late section below the critical path? or actually, just drop the late section below the critical path line, cause we can see whats late from the gantt chart ideally

> yes! beautiful

## .settled

- a brick is drawn where its work is: a late start moves it whole, and a dotted outline stays where it was due
- the line of late chips above the chart is gone; the chart says it

## .landed

| where | what |
|---|---|
| `roadmap/roadmap.template.html` | `drawn`, `asOutline`, `asDrag` |
| `howto.render-a-roadmap` | the overlay, the keys, the legend |
| F53 | the tasks that wait on a late one stay at their laid days |
