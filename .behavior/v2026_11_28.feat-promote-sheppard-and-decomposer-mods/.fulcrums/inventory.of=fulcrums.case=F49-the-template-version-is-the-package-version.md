# F49 — the template version is the package version

## .the fork
the wisher asked for the footer to say which template drew the page (S79). the template has no version of its own.

## .taken
the version of the package that ships it, read at render from the nearest `package.json` above the template.

## .why
it needs no upkeep: a number typed into the template would lag it, and a hash says naught to a reader. a template edited by hand between releases shows the version of the release before.

## .rework
clean: one slot of the template.

## .revoke
two-way.

## .confidence
88%.

## .where
`roadmap/render/roadmap.render.set.sh`.
