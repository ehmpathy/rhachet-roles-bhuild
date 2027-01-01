# F20 — the receipt words the gallery does not draw

## .the fork

the gallery draws two receipt shapes: a KEPT text in `get` (`QUEUED · taken by pop-os 40s ago`) and a withdraw after a take (`was already taken by pop-os, 40s ago`). three cases have no drawn words:

1. a REFUSED receipt in `get`, before the REFUSED mirror lands
2. a REFUSED receipt met by a withdraw
3. a withdraw that finds neither entry nor receipt (the edges table says `unknown here`)

## .taken

1. `QUEUED · refused by pop-os 40s ago: <reason>` — the reason is what the sender acts on
2. the withdraw answers as a settled REFUSED text, and mirrors the out copy to REFUSED at once
3. `was already taken by <g>`, with no age — an entry leaves the spool only on a take or a withdraw, and a withdrawn text is answered before the spool is read, so "taken" is true; "unknown here" would read as a lost text

## .rework

clean: each is one string, or one branch in `delPhoneText.ts`, each with its own clamp.

## .confidence

75%: (1) and (2) follow the extant REFUSED shapes; (3) departs from the vision's edges table on purpose.

## .where

`asPhoneTextGetOutput.ts` `asReceiptWords` · `delPhoneText.ts` · clamps `asPhoneTextGetOutput.test.ts` [case8c], `setPhoneText.integration.test.ts` [t7d, t7h]

## .verdict

open
