# rule.require.gain-and-care-at-head

> **a vision, and a pull description, open with two sections, in this order: `## what we gain`, then `## why we care`. each is a tree of bullets, and reads plain to a reader who knows naught of this repo.**

## .what each section has in it

| section | it answers | it is never |
|---|---|---|
| `## what we gain` | what does a reader get? the benefit they can feel | a list of parts built, or the name of a task |
| `## why we care` | why does it matter now? the cost today, or the case that showed it | a reason that leans on a term the author coined |

the two names are generic on purpose. the same two headers fit any change, so a reader meets the same shape each time, and an author cannot fill them with the name of a task.

## .the form

each of the two is a tree of bullets, and never a paragraph. tell it as you would to a friend who never saw this repo: the short version first, no priors.

- one bullet makes one point, in one short line
- the detail, the "so" and the "because" go in a bullet below it
- a second "and", "so" or "which" in one bullet is the cue to split it
- its parent for the form is `rule.require.bulletize` (bhrain, telepath)

## .the test

hand the two sections to a reader with zero context. can they say what changes for them, and why it matters, with no question? no → rewrite.

## .a worked pair

👎 the riddle: a vision that opens `## what this builds` and `## why we want an empty slot`. a reader cannot follow it: both headers lean on words the author chose.

👎 the paragraph: the same two headers, plain in words, and told as one run-on block: "a surfer who cancels frees the lesson slot, so the next surfer can take it, and each miss is an instructor paid to wait, which is why one lesson in eight hurts". each point is there, and none can be found at a glance.

👍 the same vision, as a tree:

```md
## what we gain

- a surfer who cancels frees the lesson slot
  - so the next surfer can take it

## why we care

- one lesson in eight is missed today
  - each miss is an instructor paid to wait
```

## .where it sits

first in the body, above every other section of the vision, `## promise` included. in a pull description, first, above the file list and the test notes. `## what this builds` may follow below them, as one more section: it is no substitute. a wish that asks a vision to lead with another section yields: the two heads come first, and that section follows.

## .grades

| when | grade |
|---|---|
| neither a gain nor a reason at the head | blocker |
| one of the two absent | blocker |
| a paragraph in place of the tree of bullets, in either of the two | blocker |
| a run-on bullet: one bullet with a second "and", "so" or "which" | nitpick |
| a line that needs a prior: a term or a file the reader was never given | as `rule.forbid.implicit-background` grades it |
| the two in another place, below other sections | nitpick |
| an old header (`what this builds`, `why we want <x>`) in their place | nitpick |
| the two present first, and `what this builds` below | no concern |

## .see also

- `rule.forbid.implicit-background`: the body, and every other text a reader outside the work reads
- `rule.forbid.insider-priors`: the two heads need no prior at all
- `rule.forbid.riddles` (bhrain, telepath): the parent of both
- `rule.require.bulletize` (bhrain, telepath): the parent of the form
