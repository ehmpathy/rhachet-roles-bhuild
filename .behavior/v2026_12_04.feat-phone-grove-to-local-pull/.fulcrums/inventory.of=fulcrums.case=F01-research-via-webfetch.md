# F01 — research read via WebFetch, since the bhrowser could not start on this grove

## .the fork

- **A (taken)**: read each source with WebFetch; record the bhrowser defect as a reseed dream
- **B**: halt the route until the bhrowser starts

## .taken, why

`rhx browser.start --mode headless` exits 1 at `browser.start.sh:312`: the version probe pipes playwright's install preview through `grep -oP 'chromium-\d+'`, which matches naught under playwright 1.60, and `pipefail` aborts the skill before its own "chromium not found" hint. chromium 1155, 1223, and 1234 sit installed in `~/.cache/ms-playwright`. the defect is bhrowser's; the sources are public pages a fetch reads the same.

## .rework

clean: rerun the reads through the bhrowser once it starts; the grades do not depend on the tool that read them.

## .confidence — 85%, low because

the wish named the bhrowser by name; the commander may want the substitution redone.

## .where

`appendix/research.transport-options.md` · dream `dreams/v2026_12_04.reseed.bhrowser-start-playwright-version-parse.md`
