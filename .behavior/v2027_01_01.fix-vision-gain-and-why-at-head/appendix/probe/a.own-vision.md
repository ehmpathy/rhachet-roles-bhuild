# vision: every vision and every pull opens with what we gain and why we care, in plain words

## what we gain

- a reader opens any vision, or any pull, and its first two sections tell them the benefit and the reason, in words that need no other file
- the same two headers on every change: `## what we gain`, then `## why we care`. a reader learns the shape once, and finds the point in the same place each time
- a vision or a pull description that leans on words the reader was never told, such as a task id, a stone name, or "the route", is sent back by a review before a human reads it. a review reply, a comment, a report, and a dispatched task carry the same rule as a booted cue, with no gate

## why we care

- a reviewer who cannot follow the start of a pull cannot judge it. a pull that took a robot an hour to write can take a human a full read to decode, or it gets approved unread
- measured case: a pull in one of our own product repos began with "what this builds" and "why we want an empty slot", and named three internal ids with no plain purpose. the reviewer could not follow it and asked for a rewrite. that rewrite is where these two headers came from
- a defect hides best in text no one can read. plain text is what a review stands on

## promise

every vision, and every pull description, opens with `## what we gain` and `## why we care`, written plain for a reader with zero context. any text a reader outside the work reads (a vision, a pull description, a review reply, a comment, a report, a dispatched task) that leans on background the reader lacks is a defect a reviewer raises.

## not ours

| what | whose |
|---|---|
| a general rule against riddles and undeclared terms in any prose | bhrain's telepath role: `rule.forbid.riddles`, `rule.forbid.decode-friction`. behaver cites them and does not restate them |
| the dispatch section that every sprout appends to a wish, which says "lead with what this work builds" | the supervisor's sprout template, outside this repo. a cascade names the two headers to it |
| `## promise` and `## not ours` in the vision template | bhuild #875 (pull 892). this work places its two sections above them, once 892 is in main |
| a rewrite of visions and pulls already merged | no one. the rule binds new text; old text is fixed when next touched |

## what this builds

four pieces, each small:

1. **the vision stone** (`templates/1.vision.stone`) opens with `## what we gain` and `## why we care`, each with one line that says what belongs there. they sit above `## promise`
2. **the preship stone** (`templates/6.preship.stone`) already asks that the pull "say what we gain, why we care". it gains the two headers by name, as the first two sections of the pull description
3. **a rule, `rule.require.gain-and-care-at-head`**: both sections, first, plain, in a vision and in a pull description. it says what each section has in it, and carries one worked pair: the riddle start from the measured case, then its plain rewrite
   - neither a gain nor a reason at the head → blocker
   - an old header (`what this builds`, `why we want <x>`) in their place → nitpick. the same header below the two heads is no concern: it is one more section, not a substitute
4. **a rule, `rule.forbid.implicit-background`**: text a reader outside the work reads must not lean on what that reader was never given
   - the set: a vision, a pull description, a review reply, a comment, a report, a dispatched task
   - a sentence whose sense rests on a file, a route, a stone, a prior conversation, or another pull the reader has not read → blocker
   - a bare task id or code word, undefined at first use (`M2.3.2B`, `case=5`, `lever`) → blocker
   - a citation for depth, beside a sentence that already stands on its own (`see 1.vision.yield.md`), is no defect: the reader can stop before it and still follow
   - its riddle half is telepath's: the rule cites `rule.forbid.riddles` as its parent and adds only the reference-out case telepath's examples miss

the two vision guards (light and heavy) each gain one peer review on both rules, in the shape of their extant peer reviews. a peer, not a self-review: "plain to a stranger" is the one check an author cannot run on their own text.

the preship guard has no peer reviewer; its one self-review, `has-fresh-vision-and-pull`, is where the pull description is graded. the release guard carries the same slug, so it gains the same two questions. each gains two questions, not a new slug: does the pull description open with the two heads, in plain words? does any line lean on a stone, a route, an id, or another pull the reader was never given?

## what a driver, a reviewer, and the human read

no cli changes. the surfaces are text a clone reads (the stone, via `rhx route.drive`; the self-review prompts, via `route.stone.set`) and the pull a human reads.

**the vision stone, as `route.drive` prints it** (the two new sections, then 892's `## promise`):

```
   │  │  specifically,
   │  │
   │  │  ## what we gain
   │  │
   │  │  the benefit a reader gets, in their words. plain to a reader who knows naught of this repo: no list of parts, no task name.
   │  │
   │  │  ## why we care
   │  │
   │  │  the reason it matters now: the cost today, or the case that showed it. no term you coined, no id you did not define.
   │  │
   │  │  → see `rule.require.gain-and-care-at-head`, `rule.forbid.implicit-background`
   │  │
   │  │  ## promise
```

**the new peer review, as the light and heavy vision guards declare it** (the extant shape of their `dimensional-decomposition` peer review at `templates/1.vision.guard.light:168`, and of 892's `requirement-collapse`):

```yaml
    - slug: gain-and-care-at-head
      run: $rhx review --repo bhrain --mode hard --rules '.agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md' --rules '.agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.implicit-background.md' --refs '$route/0.wish.md' --refs '$route/1.vision.experience.case=_.md' --diffs since-main --paths-with '$route/1.vision.yield.md' --join intersect --conversation $conversation --output "$output"
```

**the preship self-review, with its two added questions** (the last two):

```
   │  │    - does either still name a stone, a step, or a call the diff no longer has?
   │  │    - could a reader who opens only these two learn what happened here?
   │  │    - does the pull description open with `## what we gain` and `## why we care`, in plain words?
   │  │    - does any line lean on a stone, a route, an id, or another pull the reader was never given?
```

**the refusal: a driver at preship tries to pass before the review** (bhrain's extant tree; only the question under it is new)

```
$ rhx route.stone.set --stone 6.preship --as passed

🗿 route.stone.set
   ├─ stone = 6.preship
   └─ passage = blocked (review.self required)

🌕 lets reflect
   │
   ├─ review.self 1/1
   │  ├─ slug = has-fresh-vision-and-pull
   ...
   │  │    - does any line lean on a stone, a route, an id, or another pull the reader was never given?
   ...
   └─ when you've truly reflected, run
      └─ rhx route.stone.set --stone 6.preship --as promised --that has-fresh-vision-and-pull \
         --into .behavior/v2027_01_15.lesson-reminders/review/self/for.6.preship._.has-fresh-vision-and-pull.md

🪨 run solid skill repo=bhrain/role=driver/skill=route.stone.set
   └─ ✋ blocked by constraints
```

**a sharp sample: what a peer reviewer emits on the pull text of case=3**

```
## blocker.1 [blocker][better]

the pull description leans on background the reader was never given (rule.forbid.implicit-background)

- `5.1` — a stone name. say what the step did
- `F004` — a fulcrum id, undefined. say the call it names, or drop it
- `arch lane` — a reviewer slug. say "the architecture review"
- `blocker.2` — an ordinal from a review the reader cannot see. say the concern

fix: rewrite each in plain words; a stranger must follow the text with no other file open

1 blocker
0 nitpicks
```

the sample is `[better]`, not `[urgent]`: the harm is a slow or skipped review, not a shipped defect.

**what the human receives: the head of the pull description, once rewritten**

```md
## what we gain

- every new vision and pull description starts with two short sections: what you get, and why it matters
- a pull that leans on words you were never told, such as a step name or an internal id, is sent back before it reaches you

## why we care

- a reviewer who cannot follow a pull cannot judge it. one of our pulls named three internal ids and no plain purpose, and its reviewer had to ask for a rewrite
```

## the outcome world

**before.** a driver fills the vision template top to bottom. the first header it meets is `## the outcome world`, so the vision begins on a day-in-the-life story, and the benefit shows up somewhere in the middle, if at all. at preship the pull description is written from the route's own words: "closes the stone", "the lane re-raised blocker.2", "per F004". a human opens it, meets four terms they never learned, and either asks a question or skims and approves.

**after.** the template's first two headers are `## what we gain` and `## why we care`. the driver has to say the benefit and the reason before aught else, in a reader's words. the pull description at preship begins the same way. if it names a stone or a fulcrum id with no plain gloss, the self-review or a peer reviewer sends it back, with the exact word that leaned on background.

**the aha.** the reviewer reads two short sections and knows whether they care, and why. the rest of the pull is detail they can trust is about the subject they just understood.

## the experiences

decomposed in `1.vision.experience.dimensions.md`; every cell verdicted in `1.vision.experience.case=_.md`.

| case | experience | feel × care |
|---|---|---|
| 1 | a driver writes a vision; the template hands it the two heads first | happy × critipath |
| 2 | a vision that opens with no gain and no reason is refused | sharp × critipath |
| 3 | a pull description that names a stone and a fulcrum id is sent back | sharp × critipath |
| 4 | a pull description at preship opens with the two heads | happy × critipath |
| 5 | a vision under an old header gets a nitpick, not a block | sharp × alterpath |
| 6 | a dispatched vision has the two heads first and `what this builds` below; no concern is raised | happy × critipath |
| 7 | a pull description with no gain or care is sent back at preship | sharp × critipath |

## mental picture

- to a friend: "every pull now starts with two short answers, what do I get and why should I care, and it can't use words you weren't told"
- the analogy: the first paragraph of a news story. who, what, why, before any detail; a reader who stops there still got the news
- their words vs ours: a reader says "the point" and "the reason". we say `what we gain` and `why we care`, which are close to theirs on purpose. the word we avoid is any term we coined, because that is where a riddle starts

## evaluation

- **the goal, met?** yes, for new text. the template puts the two heads first, so the pit of success is the default path; the rule and the self-review catch a driver who skips them
- **pros**
  - one fixed shape for every change, so a reader finds the point in the same place each time
  - no second riddle rule: telepath has the general law; behaver adds only the pull-text case it lacks
  - small: two template edits, two rules, one peer review in each vision guard, two questions added to the preship self-review
- **cons**
  - two more sections at the head of a vision that already has `## promise` and `## not ours`. the top now has four short sections before the outcome world
  - "plain to a reader with zero context" is judged by a reviewer, not a parser. a robot reviewer can miss a term it happens to know
  - a review reply, a pull comment, a report, or a dispatched task passes through no guard, so there `implicit-background` is a booted cue alone
  - the pull description is graded by the author's own self-review at preship and release, and by no peer: the guard can read only a file, and the description is not one. this is the one check an author cannot run on their own text, accepted here because the description has no file to hand a peer (F008)
  - the behaver boot grows from 3,900 to 4,400 tokens, paid by every behaver boot, for the two cues
- **edge cases**
  - a vision with the two heads, but one says "see the wish" → its sense rests on a file the reader has not read; both rules catch it
  - a vision or a pull that cites `1.vision.experience.case=3...md` after a sentence that already stands → no defect, a citation for depth
  - a pull made by hand, with no route and no preship stone → no guard runs; both rules still bind it as booted cues
  - a pull that is a pure version bump → the two heads still apply, and fit in one line each
  - an id printed beside its own definition in the same text (a fulcrum table with its title column) → not a defect, per telepath's own carve-out for a printed id

## open questions & assumptions

assumptions, each a best guess with a clean rework, recorded as a fulcrum:

- the headers drop the lead dot the issue wrote (`.what we gain`): every header in the vision template is bare. F001
- the new rule is named `implicit-background`, not `riddles-and-implicit-background`, so it does not read as a twin of telepath's rule. F002
- a peer review grades the two sections, not a self-review, and no separate define brief ships. F004
- the pull description stays graded by self-review alone, since it is not a file a guard can read. F008

questions:

- **[answered]** do other stones copy the old headers, as #871 asks us to check? no: `what this builds` and `why we want` have 0 hits under `src/`. only preship names the words, and it is in scope
- **[answered]** does every consumer have telepath's riddles rule, the parent `implicit-background` cites? yes: it ships at bhrain `v0.39.0`, the peer floor
- **[answered]** what if pull 892 is not in main when execution starts? the two sections go right after `specifically,` either way, so a later rebase over 892 is a merge of two adjacent inserts. execution takes main once 892 lands, as the wish asks
- **[answered]** who fixes the dispatch section that asks for "what this builds"? its owner, outside this repo, who is told of it. this route does not block on it (case=6)
- **[research]** which practice dir gets `implicit-background`? it governs visions, pulls, replies, reports, and dispatched tasks, and no extant behaver dir names that set. the blueprint reads the full brief tree and picks. F003
- **[wisher]** none. no question turns on what only the wisher knows, and each fulcrum above is a clean, two-way call they can overturn at approval

## groundwork

### external research

- bhuild issue #871 (read via `rhx radio.task.pull --exid 871`): asks for a brief, a rule, and a stone update for the two sections
- bhuild issue #869 (`--exid 869`): asks for a rule against riddles and implicit background in pull text. #870 is its duplicate
- pull 892 (bhuild #875), open, not merged: its `templates/1.vision.stone` adds `## promise` and `## not ours` right after `specifically,`. our two sections go between `specifically,` and `## promise`

### internal research

- `what this builds` and `why we want` appear nowhere under `src/` (grepsafe, 0 hits). the vision template never carried them; #871's old headers came from the product repo's pull, not from here
- `templates/6.preship.stone:16` already says "its title and description say what we gain, why we care, and each call you were unsure of". the words exist; no header or rule backs them
- `.agent/repo=bhrain/role=telepath/briefs/rule.forbid.riddles.md` and `rule.forbid.decode-friction.md` already forbid riddles, undeclared jargon, index references, and distant referents in any prose. neither names a reference out to an artifact the reader must open, and none of their examples are pull text
- bhrain is a peer dependency here at `>=0.39.0` (`package.json:80`), and `src/domain.roles/telepath/briefs/rule.forbid.riddles.md` already exists at bhrain tag `v0.39.0`. so every consumer of behaver has the parent rule that `implicit-background` cites
- both vision guards (`1.vision.guard.light`, `.heavy`) list their self-review slugs; a change to one must land in both (`rule.require.guard-variant-consistency`)
- the behaver boot has a token budget clamp (`howto.keep-a-boot-under-budget`). the two new rules ship as a `.md.min` at `say`, beside their full `.md`, as their peer `rule.forbid.stale-visions` does

## what is awkward?

- the vision's head grows to four sections (gain, care, promise, not ours). gain and promise overlap: both say what the change does. the line between them: gain is the reader's benefit, promise is the contract the work must keep. if a reviewer finds they repeat, the fix is to cut gain to the benefit alone
- "zero context" is a standard, not a check. a robot reviewer that knows our vocabulary can read "the stone" as plain. the peer review is a second reader, not the author, and the rule names the test (hand it to a stranger), but neither removes the risk
- this vision itself carries `## what this builds`, because the wish's dispatch section asks for it. below the two heads it draws no concern (case=6), but a reader meets two sections that both say what changes. the sprout's text should name the two heads first; that is the sprout's to change (see `not ours`)

## pushback footnote

- the lead dot on `.what we gain` and `.why we care` — bhuild #871 — overturned by read: every header in `templates/1.vision.stone` is bare (`## promise`, `## the outcome world`, `## evaluation`)
- a new, standalone rule against riddles — bhuild #869 — overturned by read: `rule.forbid.riddles` and `rule.forbid.decode-friction` already ship in the telepath role of rhachet-roles-bhrain 0.46.0, which this repo enrolls
- a separate brief to define the two sections — bhuild #871 — overturned by read: each definition fits on one template line (rendered above), and `rule.require.rules-are-clusters` lets a rule carry its one worked case
- a self-review to check the two sections — bhuild #871 — overturned by read: telepath's `rule.forbid.decode-friction` finds an author's own step count "always zero", so plainness needs a second reader; pull 892 grades its `## promise` by a peer review, `requirement-collapse`, in its `1.vision.guard.light`, not a self-review
- "lead with what this work builds" — the dispatch section every sprout appends to a wish — overturned by the measured case in #871: a vision that began with "what this builds" was one its reviewer could not follow
