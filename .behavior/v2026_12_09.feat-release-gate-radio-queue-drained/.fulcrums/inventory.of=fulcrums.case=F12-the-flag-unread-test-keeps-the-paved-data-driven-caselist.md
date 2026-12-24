# F12 — the flag-unread test keeps the data-driven caselist frame

## .the fork

- **A**: rewrite `getAllRadioQueueFlagsUnread.test.ts` into `given`/`when`/`then`, since a reviewer reads the frame as the rule for unit tests
- **B**: keep the caselist: add this route's three cases as entries of the table the file already has

## .taken

B. the mechanic role names the data-driven caselist as the paved shape for a unit test of a transformer, and this file is one pure transformer over a flag list. the file had that frame before this route; the route adds entries and leaves the frame as found.

## .rework

clean: a table of entries converts to `given`/`when`/`then` blocks in one pass, if the human prefers the frame.

## .confidence — 70%, why low

the `given`/`when`/`then` rule reads as general; a reviewer may weigh it above the caselist brief.

## .where

`src/domain.operations/radio/record/getAllRadioQueueFlagsUnread.test.ts` · peer report i001 r007 nitpick.4

## .verdict

open
