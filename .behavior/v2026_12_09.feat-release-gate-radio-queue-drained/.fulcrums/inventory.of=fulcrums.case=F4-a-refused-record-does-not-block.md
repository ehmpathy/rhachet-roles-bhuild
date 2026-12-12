# F4 — a refused record does not block

## .the fork

- **A**: only QUEUED records block. DELIVERED, REFUSED, and DROPPED records have left the queue
- **B**: REFUSED blocks too, until a human acks it

## .taken

A. #810 asks "has every task left the tree or been dropped with a why". a REFUSED record was closed with its refusal on record; `drain` already treats it as closed, not queued (`radioTaskQueue.ts`, the drain paragraph). the drain exits 2 on the run that refused it, so the refusal was surfaced once, loud.

## .rework

clean: one predicate.

## .confidence — 80%, why low

a refusal surfaced in a drain the human never read is still a lost task in practice. the commander may want B.

## .where

`1.vision.yield.md` § assumptions

## .verdict

open
