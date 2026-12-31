# howto.render-a-roadmap

## .what

draw a roadmap as one html page: a gantt of every task (days to code hatched, days to ship solid),
each build and prove wait as a line, the critical path derived and checked against the roadmap's,
and the tasktree beside it, each task expandable to `.what`, `.why`, `.cost`, `.how`, waits, and steps.

```sh
rhx roadmap.render.set --content <dir>/roadmap.content.<version>.json --into <dir>/roadmap.<version>.html
rhx roadmap.render.get --open                    # see the newest page in your browser
rhx roadmap.render.get --output url | tail -1    # its url alone, to pipe into another tool
```

- the skill and its template, `roadmap.template.html`, ship in this role's `skills/`; the
  template carries no roadmap of its own
- the content file carries the whole roadmap; the skill inlines it, so the page opens from `file://`
- ⇒ to change the page, change the content. never edit a rendered page

## .when

- a roadmap is written or changed, and a human reviews it
- every change is a **new version**, `v<year>.<month>.<day>.n<iteration>`: the day it is written, then an
  iteration that runs on across days. copy `roadmap.content.v2026.12.01.n001.json` to
  `roadmap.content.v2026.12.02.n002.json`, edit, render. the skill refuses to overwrite a page unless `--idem upsert`

## .the steps

1. copy the prior content file to the next version; never edit a prior version
2. edit the content to match the roadmap: `meta.status`, `meta.version`, `meta.built`, every task
   and milestone the roadmap added. fast follows are a major like any other (`M5`); the template
   names no milestone
3. render with the skill
4. **render and look.** a green render proves only that the content parsed. open it with
   `rhx roadmap.render.get --open`; a clone with no screen pipes its url to a browser play, which reads the page's `window.__view` (`laid`, `critPath`, `liveDay`) and saves a full-page screenshot; read
   both. check:
   - the 🏁 live day and the critical path above the chart match the roadmap's cutover day
   - every task from the prior version keeps its laid days, unless the change meant to move it
   - no title runs under its bar: a task that starts on day 0 has the label column alone, so keep
     titles short and move detail into `note` or `benefit`
5. a fix to the page is a fix to the content or to the template, then a re-render with
   `--idem upsert`; a template fix owes the fidelity check below

🟡 the shape has no lag on a wait (e.g. "90 days past the cutover"). such a task draws at its
wait's end; say so in its `note`.

## .the content shape

```jsonc
{
  "meta": {
    "title": "roadmap, <the wish>",
    "what": "every surfer gets a text the day before a lesson",  // the header's one line: what the whole behavior brings, never a status
    "version": "v2026.12.01.n008",                // the day this content was written, then its iteration in three digits; its file and its page are named by it
    "built": "<iso date>",
    "status": "awaits approval",
    "roadmap": {                                  // the stone the roadmap lives in; the header links its repo, its tree, and the stone
      "name": "4.1.roadmap.yield.md",
      "source": "<its path from the repo root>",
      "tree": { "repo": "sandpine/svc-lessons", "branch": "feat/lesson-reminders" }
    },
    "rollout": { "kind": "a cutover rollout", "cutover": "M3.1.1F", "note": "users meet the build at one cutover, M3.1.1F." },
    "day0": "<built + 1 day>",                    // the day every task may start: tomorrow (rule.require.day0-is-tomorrow)
    "critPath": ["M2.1.1F", "M2.2.1F", "M3.1.1F"] // the roadmap's own; the page derives its own and flags a mismatch
  },
  "decisions": [{ "slug": "M0.1", "title": "...", "status": "...", "retired": false }],
  "majors": [{ "slug": "M1", "title": "foundations", "what": "...", "directional": false }],  // directional: optional; true draws the major as a ghost, never dispatched (rule.require.directional-work-marked-and-undispatched)
  "minors": [{ "slug": "M1.1", "what": "..." }],
  "tasks": [{
    "slug": "M1.1.1B",              // F: a user sees it on a screen; B: behind the scenes
    "title": "...", "repo": "...",
    "size": [4, 1],                 // [code days, ship days], the roadmap's own
    "benefit": "...", "why": "...",
    "note": "...",                  // optional: one line a reader of the task needs, e.g. its lag past a wait
    "laid": { "start": "<iso date>", "end": "<iso date>" },  // optional: the first day of work and its end; the skill refuses dates its own schedule does not derive
    "how": ["...", "..."], "steps": ["😶 ...", "⚙️ ...", "👇 shipgate"],
    "waits": [["M1.1.1B", "build", "to land, before its code", "<the proof of the wait>"]],
    "calls": ["M0.2"]               // the M0 decisions it waits on
  }]
}
```

the schedule each page derives, from `size` and `waits` alone:

- start = the latest end of its build waits, else day 0; never before its `addedAt` or `relaidAt`, if set
- its days to ship start at the later of its code's end and the latest end of its prove waits
- the critical path walks back from `rollout.cutover`, along whichever wait set each task's dates.
  a sliced rollout sets `cutover: null`; its path walks back from the last dispatched release
- the 🏁 live day is the cutover's end (sliced: the last dispatched release); the chart spans to the last
  task's end, so a fast follow past the cutover widens the chart and never moves the live day
- directional majors, with their tasks, draw faint and apart: the live day and the critical path
  read dispatched work alone, and the render refuses a dispatched task that waits on directional
  work, or a critical path or cutover that names it
- a task that released, or whose pull merged, draws grey and struck through

🟡 **a task's `status` is computed, never typed**: `queued` → `started` → `shippable` → `released`,
read from its `progress` dates. the skill refuses one typed by hand. a task that a read showed needs
no change was still proved: set its three dates to that day, and say why in its `note`.

## .the overlay — where delivery stands against the roadmap

once delivery starts, post progress so the page draws it over the laid days:

```jsonc
"meta": { "asOf": "<iso date>" },             // the date the progress was posted; the overlay draws only when set
"tasks": [{
  "tree": { "repo": "sandpine/svc-lessons", "branch": "feat/lesson-reminders" },   // optional; where its route lives
  "progress": {                               // optional, per task; absent = not yet started
    "started": "<iso date>", "shippable": null, "released": null,   // iso dates, each on or after the one before; shippable = only its shipgate is left (define.shippable-and-shipgate)
    "note": "in execution; the first prep export runs",            // one line, shown in its tip and its tasktree entry
    "route": { "stone": "1.vision", "status": "approved, not yet passed", "passed": 0, "total": 3, "source": "origin",
               "line": "🗿 1.vision, judge, approved? 👋",     // the seat's own line; null where it could not be rendered
               "pushedAt": "<iso date>" },                     // origin only: the day of the commit the line was read at
    "pull": { "number": 141, "url": "https://github.com/…/pull/141", "status": "ready for review" }
  }                                           // route, pull: posted by roadmap.progress.set, never by hand
}]
```

- a **box** per started task, from its start to its release, or to now: the time it has spent,
  filled faintly so the brick shows through. past its laid end, the box turns dashed in the
  alert color and names the overrun; a box left of its brick names how early the task started
- a **released** task reads as released first: its box ends at the end of its release day with a dot in
  the ink color, its late stretch turns solid in the ink color, and its tag reads
  `⛵ released <weekday> <date>, 2.0d late` in the ink color. the alert color is kept for
  lateness that still runs, so a finished task never reads as late work in flight
- each task's **label** names its repo without its org; the tasktree names it whole
- a **pull line** under the title, once a pull is open: its repo, then its link, on the one line where
  its repo and size were; its brick already says its size. 👀 in the ink color
  when it is ready for review (the sponsor's move), 🐢 while it is under repair, in the alert
  color once changes are asked or a check is red and neutral until then, 🍂 once closed unmerged
- a **seat line** past the brick: the exact line its crew's seat shows for its route
  (`route.line`, bhrain's own render, e.g. `🗿 1.vision, judge, approved? 👋`), and where it was read
  from: a local tree, or origin, named with the day it was pushed (`as pushed <date>`). 🟡 a crew
  commits only at its gates (vision, blueprint, done), so an origin line can lag its tree by days;
  the push day says how far. no line → the stone in words. beside a tag (released, late), the
  tag takes the upper line and the seat line sits below it, so the two never run into one line
- a **late start** moves the brick whole, to the day it began; a dotted outline stays where it was due, with
  chevrons between the two, and the tag opens `started Nd late`. so a brick always shows where its work
  is, and its end is the soonest day it can now end
- a task not begun is late once now passes the last day its code could begin and still ship on time.
  its brick then rides the today line, one day later each day, tagged `not started, Nd late`
- 🟡 a late brick moves alone: each task that waits on it stays at its laid days, and so does the live day.
  a wait that now runs backward is the sign to re-lay the roadmap
- the **today line** reads the viewer's clock, so the page tracks the day it is opened; `?now=<iso>`
  pins it. the footer names that day, beside the version of the content and of the template. progress is only as fresh as `asOf`, which the header names
- post progress from the execution yield, as a new content version, each time a task's status moves

🟡 **a task added in delivery carries `addedAt`** (`"addedAt": "<iso date>"`, on the task). its code
starts no earlier than that day, so its brick sits where the roadmap first knew it, and its overrun
counts only days it existed. without it, a task with no wait is laid at day 0, as though the roadmap
always knew it. a task re-laid in delivery carries `relaidAt` the same way. `roadmap.progress.get` lays the roadmap the
same way, so the page and the check agree on every buffer.

- a task's **pull line** shows how far its pull has reached: `🌴 pull #N, approved`, then
  `🌊 pull #N, released into main`, then `⛵ pull #N, released into prod` once the task is released; a
  released task's tag opens with ⛵
- a **blocked** task names what it waits on, in the alert color after its seat line (`✋ blocked on …`),
  from the reason its crew gave when it marked the stone blocked. the reason lives in the route,
  so the pull carries it: a blocked stone with no reason draws no blocker, and the cure is the
  crew's reason, never a hand note in the content

🟡 **the content is pulled, never typed, wherever a source exists.** `route` and `pull` come from
`roadmap.progress.set`; a field typed by hand is a defect where the pull could read it

## .the keys — what a reader looks for first, drawn above the chart

- **★ critical path**: one brick per task, as wide as its days, up to the 🏁 live day, a brick too. a
  task under way is hatched for the days spent, up to a slanted edge, and white for the days left
  (`day 1.7 of 4`); ✋ marks one that is blocked, ⛵ one that is released. where the page derives another path than `critPath` names, a 🟡 says so

each brick opens its task in the tasktree below. what runs late shows on the chart, beside its brick.

## .the legend — one swatch per mark, drawn with the chart's own marks

the legend is a dropdown above the chart, in two sections: **boxes**, what is drawn on the chart, and
**statuses**, what is written beside a task once progress is posted. the tasktree has its own, in two
sections: **levels** (major, minor, task) and **whose step it is** (😶 a clone's, ⚙️ cicd's, 👇 yours).

the legend is the page's contract with its reader: every mark the chart can draw has one swatch,
and each swatch is built from the same svg the chart uses, so the two can never drift. a new mark
owes its swatch in the same change.

the color grammar, which every mark obeys. name a color by what it marks, never by its hue; the
brand owns the palette:

| color role | sense |
|---|---|
| the ink color | on time, released, or the sponsor's move (a pull ready for review) |
| the critipath color | the critical path, and it alone: a path is no trouble |
| the alert color | lateness that still runs, a blocker, or the crew's move (changes asked, a check red) |
| a screen task (`F`) | a task a user sees on a screen |
| a backend task (`B`) | a task behind the scenes; the seat line, a quote from the crew, shares its quiet tone |
| the neutral color | no one's move yet (merged, approved, a check out, a draft) |

the **boxes**, in legend order:

| mark | sense |
|---|---|
| brick, screen or backend fill | one task: its days to code hatched, then its days to ship |
| ★ edge in the critipath color | on the critical path |
| white bar, dotted line | done code that waits on a prove wait |
| solid line to a dot | a build wait: it stops the code |
| dashed line to a dot | a prove wait: it stops only the ship |
| line in the critipath color | a wait on the critical path |
| faint rule in the backend tone | the end of a sunday |
| brick with a slanted edge, above the chart | a task of the critical path under way: its days spent, then its days left |
| faint box in the ink color, a dot below | time spent so far; the dot where it became shippable |
| dashed, alert color, past the brick | time spent past its laid end, while it runs |
| solid, ink color, past the brick, a dot | released, its day and any days late in the tag |
| dotted outline, chevrons, then the brick | a late start: where it was due, then where it began, or today |
| vertical line, ink color | today |

the **statuses**, in legend order:

| mark | sense |
|---|---|
| `👀 pull #N`, ink color | ready for your review; a click opens it |
| `🐢 pull #N`, neutral or alert color | under repair |
| `🍂 pull #N`, neutral color | closed, never merged |
| `🌴 pull #N`, ink color | its pull approved |
| `🌊 pull #N`, ink color | its pull released into main |
| `⛵ pull #N`, ink color | its task released into prod |
| `🗿 …`, backend tone, past the brick | the crew's seat line for its route, verbatim |
| `✋ blocked on …`, alert color | what a blocked task waits on, from its route |

one mark names itself on the chart, so it needs no swatch: a faint ghost, `(directional, not
dispatched)`, is a directional major, drawn and never dispatched.

## .the brand — each org's own colors, fonts, and logo

the page declares no color, font, or logo of its own: it wears the brand file of the repo its shepherds
run from (e.g. `sandpine/rhachet-briefs-sandpine`). **the first render in a repo writes the whole default
there, and says so**, so every option is in plain view. change it with one skill:

```sh
rhx roadmap.brand.get                                       # see the brand as it is now
rhx roadmap.brand.get options --fonts.head 'Figtree, Onest' --open   # draw options side by side, and pick by eye
rhx roadmap.brand.set --help                                # every color, font, and logo, with examples
rhx roadmap.brand.set --colors.ink '#2B4916' --mode apply   # set one color; the rest is kept
rhx roadmap.brand.set --logo assets/logo.svg --mode apply   # an image of this repo, in place of the beaver
```

commit the file, changed or not, so every shepherd of the repo draws in the same brand. a branded one:

```jsonc
// .agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json
// plain json in the real file: no comments
{
  "colors": {
    "header": "#FCE166",   // the band behind the title
    "ink": "#2B4916",      // text, edges, the course below the band. it is read on every other color, so pick a dark one
    "critipath": "#C6704F", // the critical path
    "alert": "#C6704F",    // lateness, a blocker, the crew's move
    "screen": "#FCE166",   // a screen task
    "backend": "#DDE4D5",  // a backend task
    "quiet": "#697A5D",    // the seat line, the end of a sunday
    "paper": "#FCFBF7"     // the page behind it all
  },
  "fonts": {
    "head": "Josefin Sans",    // titles
    "body": "Quicksand",       // all else
    "mono": "IBM Plex Mono",   // slugs and code
    "href": "https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@600;700&family=Quicksand:wght@500;600;700&family=IBM+Plex+Mono:wght@400;600&display=swap"
  },
  "logo": "assets/logo.svg"    // an image of this repo, by its path from the root, or "beaver", the default
}
```

- to find fonts and colors worth a look: `howto.compare-roadmap-brands`
- every key is optional: one left out keeps its default
- `href` serves the fonts, so a new font owes its stylesheet. with no network, a font the reader lacks
  falls back to the system one, so the page always reads
- the logo is an svg, png, webp, or jpg, drawn 84px square and inlined, so the page carries it
- every tint is derived from the eight colors, so a brand never names one
- the file is read at each render, so the next pulse redraws in the new brand; a page already
  rendered takes it with `--idem upsert`
- an unknown key or a malformed value exits 2 and names the fix

## .order the tasks

🟡 **order the tasks so each follows every task it waits on.** the skill refuses content where a wait
names a later or absent task, or a call names an undeclared decision. it also refuses a header with no meta.what or tree; a dispatched
wait on directional work; a `size` or `tree` off its shape; a key by its old name; and `laid` dates its
own schedule does not derive. each refusal exits 2 and names the fix.

## .prove a new template version

a change to the template is a new version too, and it owes a fidelity check before use: render the
prior version's content through the new template, then compare the gantt, the waits table, the legend,
the tasktree, and the derived schedule against the prior page. any difference is either intended and
named, or a defect.

## .see also

- `define.decomposer-shepherd-intersection` (role decomposer) — whose the tasktree is, and whose the roadmap
- `howto.decompose-into-a-tasktree` (role decomposer) — the tasktree this draws
- `rule.require.task-slugs-by-milestone` (role decomposer) — the slugs the content carries
- `rule.require.day0-is-tomorrow` — the day the content's `day0` names
- `rule.require.directional-work-marked-and-undispatched` (role decomposer) — the ghost major
- `roadmap.progress.set` · `roadmap.progress.get` — post `route` and `pull`, and
  flag each task that runs behind
