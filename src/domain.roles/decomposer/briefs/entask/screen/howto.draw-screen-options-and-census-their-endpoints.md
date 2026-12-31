# howto.draw-screen-options-and-census-their-endpoints

> the steps that satisfy `rule.require.screen-options-census-their-endpoints`: options per screen,
> a census per screen, one root catalog with a thumbnail of every option, the gaps merged into the
> blueprint and the tasktree.

## .when

- a tasktree has a frontend task (a task whose subject is a screen a person sees)
- run it before the roadmap is approved, so each backend task already carries the reads

## .the steps

### 1. list the screens

- every screen the frontend tasks build, plus how a person reaches each one: a text, a link,
  a button on another screen
- a page owned by another org (a hosted payment page) is a node in the flow, never a screen to draw

### 2. draw two or three options per screen

- one file per option: `appendix/view.<screen>.option=<A|B|C>.v1.html`
- draw them apart on purpose: a plain one, a dense one, one that leads with a different fact.
  the spread is the point; three near-twins hide the fields their peers would need
- draw at the device the screen ships on (a 390px phone screen for a native app), in the
  product's own look, and with real-shaped data from the worked case (e.g. a first-time surfer
  with a pack of five lessons)
- each option lists, below the screen, the datums it shows ("data it needs")
- one subagent per screen works in parallel; it returns the files and its census, and you look at
  each render yourself before it counts as done

### 3. census each screen

- one file per screen: `appendix/census.of=endpoints.screen=<screen>.md`
- one entry per datum: options that show it · the read that supplies it · in the blueprint?
- sort each entry: baseline · 🔴 gap · outlier, cut
- a gap is shaped as the domain fact (events with date, kind, amount), never as one widget's figure

### 4. consolidate the endpoints

- one file across all screens: `appendix/proposal.of=endpoints.screens.md`
- one entry per endpoint, numbered (`E1`, `E2` …): owner service, gateway route, extant or new,
  widened or unchanged, baseline or open call
- the route count before, at the baseline, and at most
- an open call: a datum only a disputed design needs, or one that collides with a blueprint rule.
  it waits on the sponsor; it never enters the baseline on its own

### 5. merge into the blueprint and the tasktree

- write the baseline into the blueprint in place (contract table, file tree, cross-service table)
- each open-call spot carries "proposed, awaits the sponsor's call"
- each new or widened read lands in the `how` of the backend task that owns it; a new route lands
  in its gateway task's title and benefit
- re-render the roadmap (`rhx roadmap.render.set … --idem upsert`, role shepherd), check it, read it

### 6. the root catalog, with thumbnails

- one page: `appendix/catalog.of=screen._.html`
- the flow on top: an svg of every screen and the act that leads from one to the next; each
  screen node links to its card
- one card per screen, from a json block in the page: what the person does there, where it ships,
  a thumbnail of each option, the census link, the verdict (gaps closed, open calls named), the next
  screen
- **each thumbnail is a live preview of its option page**: an iframe scaled down inside a link,
  never a screenshot file, so it can never go stale

  ```css
  .frame { width: 132px; height: 264px; overflow: hidden; }
  .frame iframe { width: 440px; height: 880px; border: 0; transform: scale(.3); transform-origin: 0 0; pointer-events: none; }
  ```

  the iframe is lazy, skipped by the tab key (`tabindex="-1"`), and hidden from assistive tech
  (`aria-hidden="true"`); the link around it carries the label, so one option is one tab stop
- mark the option the sponsor named closest (a name chip, a distinct frame)
- a link to the endpoint proposal above the cards

### 7. check and look

- load each page in a browser and assert the thumbnail count (`.opts a.thumb` = one per option),
  then scroll to the cards and screenshot them; read the shot
- open every page for review as a tab in one browser session

## .the worked case

the prepaid lesson packs of sandpine, a surf school: five screens, 17 options, five censuses,
endpoints E1 to E9 (seven gateway routes at baseline, nine at most), and one root catalog with a
live thumbnail of each option.

## .see also

- `rule.require.screen-options-census-their-endpoints` — the rule this satisfies
- `howto.render-a-roadmap` (role shepherd) — the re-render in step 5
