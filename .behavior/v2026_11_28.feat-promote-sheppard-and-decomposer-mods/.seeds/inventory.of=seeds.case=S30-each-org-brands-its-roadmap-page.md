# S30 — each org brands its roadmap page

## .said

> how will we let [source org] brand their fonts in the future too? or other orgs to set their colors? we should make that dynamic and default the colors to [source org]. but yeah, system fonts - with a clear example of how [source org] can configure per org to make them their own font. maybe its a repo flag? since all the shepherds run from rhachet-briefs-$org, one per repo would be fine for config. long as its persisted in git.

## .settled

- the page's colors and fonts are set per repo, in a file git tracks
- the default is the source's colors, with system fonts
- a clear example shows how an org sets its own font

## .landed

| where | what |
|---|---|
| `src/domain.roles/shepherd/skills/roadmap.render.sh` | reads `roadmap.brand.json`, refuses a bad one with its fix |
| `src/domain.roles/shepherd/skills/roadmap.template.html` | each color and font is one variable |
| `src/domain.roles/shepherd/briefs/howto.render-a-roadmap.md` | `.the brand`, with a sandpine example |
| fulcrum F38 | the file's place and shape |
