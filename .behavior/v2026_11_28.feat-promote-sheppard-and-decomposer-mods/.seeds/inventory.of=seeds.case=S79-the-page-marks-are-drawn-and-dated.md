# S79 — each mark of the page is a brick, and the footer dates the page

## .said

> keep the end label and the lines. i just mean the block that says "now, day 3, thu dec 31" for example inside the gantt

> this is too wordy btw. lets convert to a summary and a legend on this too

> can we make the beaver logo default have the same border radius as the bricks? and maybe the border color of the dark color too? as part of the frame that holds the image

> how come in the critipath, the M1.1.2F is half colored? is there a better way to show how half done or blocked or whatever its trying to represent, instead of just a partial color? even a slant and border on that half color would be better imo. also, the live day should be a brick too maybe

> the star in the circle of the critical path in the gantt is not vertically centered

> the toplevel boxes in the tasktree, their subboxes (n minors, m tasks, on critipath); those need better contrast. critipath needs an outline. 1 minor and 1 task need a background color

> lets drop the outline around "on the critical path" actually

## .settled

- no label for today inside the gantt; the footer names today, the content version, and the template version
- the tasktree takes one line and a legend on demand
- the logo sits in a frame with a brick's corner and edge
- a critical task under way is a brick split by a slanted edge, days spent before it; the live day is a brick
- the star is a shape, never a letter of a font
- a chip on a dark box is light; the one of the critical path is filled, with no outline

## .landed

| where | what |
|---|---|
| `roadmap/roadmap.template.html` | each mark above |
| `roadmap/brand/roadmap.brand.js` | the frame of the shipped logo |
| `howto.render-a-roadmap` | the keys, the legend, the footer |
| F49 | which version the template claims |
