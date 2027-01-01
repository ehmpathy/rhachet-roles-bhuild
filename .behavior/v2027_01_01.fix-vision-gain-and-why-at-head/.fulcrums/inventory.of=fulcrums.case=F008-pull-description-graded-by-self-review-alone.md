---
rework: clean
revoke: two-way
---
# F008: the pull description is graded by self-review alone

- **the fork**: feed the pull description to a peer lane as a captured file, or grade it by the self-review of preship and release alone
- **taken**: self-review alone. a guard reads files, and a pull description is no file of the route; a captured copy would be a second source of the same text that drifts from the pull
- **rework, clean**: a later stone writes the description to `$route/`, and a peer lane reads it
- **revoke, two-way**: the lane is one more entry in a guard
- **confidence, 75%**: #871 asked for the pull as well, and the vision's own argument says an author cannot judge their own text
- **where**: `1.vision.yield.md` cons; `6.preship.guard`, `7.3.release.guard`
- **verdict**: null
