# F22 — a quiet fleet reads stale until a read time is stamped

- **fork**: `meta.asOf` moves only with a post, so a day with naught moved reads `stale`. name the quiet
  day in the howto, stamp a second date, or post the first whole read of each day
- **taken**: post it. a day whose reads all land is posted, moved or not. a fault leaves the prior day in
  place, so `stale` means one fact: a read did not land
- **why the first guess fell**: it named the quiet day in the howto and left the mark. the check then
  said "post it first" of a post that could not be made. an alarm no act can clear teaches its reader
  to skip it
- **why not a second date**: `asOf` already means "true as of this day", and a whole read makes it so
- **cost**: one content version and one page per quiet day
- **rework**: clean — one condition, `isDayPostDue`
- **revoke**: two-way
- **confidence**: 85%
- **where**: `src/domain.roles/shepherd/skills/roadmap.progress.set.{js,sh}`, `howto.run-a-shepherd-pulse`
- **verdict**: overturned
