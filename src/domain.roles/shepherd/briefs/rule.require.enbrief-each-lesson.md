# rule.require.enbrief-each-lesson

> **a lesson from a pull lands as a rule, its case as an `.example=`, booted, the same round, unasked. the shepherd enbriefs only the part the builder crew cannot see, and never twins the crew's rule.**

the general act (write the lesson into a brief before context fades) is the learner's: `rule.always.externalize.lessons.into_briefs` (role learner). this rule keeps only the shepherd's half.

## .why

a fix cures one case; a rule cures the next one, for the next pull and the next shepherd. the builder crew is the first pass on a review: it may have landed the lesson as a rule in its own repo, or dispatched it upstream to the role that owns it. a twin of that rule drifts from it.

root: `catalog.of=rug.review-defect._.md`, the rugloss entry: a lesson that stays in one thread is a lesson the next reader never saw.

## .how

1. **read first** what the crew already landed or sent: its tree, its radio tasks, its replies on the pull
2. **cite** the crew's rule when found; never write a twin
3. **enbrief the shepherd's part**: what the lesson means for the roadmap and the seams across tasks, as `rule.{require|forbid|prefer|avoid}.{topic}.md` with its case in `.example=`, booted in this role's `boot.yml`
4. **look one layer deeper**: is there a general law the crew's case is one instance of, or a law about the roadmap the crew cannot see?
5. **list what you find as proposed**, with its case. a proposed rule never boots as law until the reviewer or sponsor picks it. a rule they asked for is requested: cite their comment or word
6. **where a tool missed it, cure the tool too**: the clamp case red without the cure, green with it

## .the test

> **has the crew already landed or sent this lesson?** yes → cite its rule, and enbrief only the roadmap and seam part.

## .enforcement

- a twin of a crew's rule = **blocker**
- a lesson enbriefed with no read of the crew's tree, radio tasks and thread replies = **blocker**
- a lesson fixed in its one case with no rule = **blocker**
- a rule with no `.example=` of its case = **nitpick**
- a rule written but not booted = **blocker**
- a proposed rule booted as law before the reviewer or sponsor picked it = **blocker**

## .see also

- `rule.forbid.lessons-left-unbriefed`: the forbid peer
- `rule.require.absorb-each-review-lesson-into-the-blueprint`: the first lesson enbriefed under it
- `rule.always.externalize.lessons.into_briefs` (role learner): the general act this rule narrows
