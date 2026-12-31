# F38 — the brand is one json file per repo

## .the fork
the wisher ruled that each org sets the page's colors, fonts, and logo in a file git tracks, one per repo (S30, S74), and that the first render writes it from the default (S78). what keys it takes was left open.

## .taken
- `.agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json`, every key optional
- `colors`, named by what each marks: `header`, `ink`, `alert`, `screen`, `backend`, `quiet`, `paper`
- `fonts`: `head`, `body`, `mono`, and `href`, the stylesheet that serves them
- `logo`: `beaver`, or an image of the repo by its path from the root
- the default colors are dune and the default title font is Winky Sans, both ruled by the wisher (S80)
- an unknown key or a malformed value is refused, with its fix
- `roadmap.brand.set` writes the file, one flag per key (S35); `roadmap.brand.get` shows the brand as it is (S66). both sit beside `roadmap.render.*`, in the shepherd

## .why
the place was ruled by the wisher (S34): a path that names the repo and the role says whose config it is, and the skill that reads it is the shepherd's (S38). a color named by its role survives a change of hue. the page derives each tint, so an org sets seven colors, not thirty. the default logo is named, never pathed, since it ships in the package and its path would break on an upgrade.

## .rework
clean until released.

## .revoke
two-way, though a brand file written after release makes a rename a migration.

## .confidence
80%: no second org has tried it.

## .where
`src/domain.roles/shepherd/skills/roadmap/`, `howto.render-a-roadmap`.
