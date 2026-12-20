# F21 — the laptop ships the grove reader down the tether

## .the fork

the grove reader runs on the grove, as the far end of an ssh the laptop opens. it can come from:

1. the grove's own installed `rhachet-roles-bhuild`: the ssh must find a tree there that has it, and the reader is whatever version that tree runs
2. the laptop: the exchange reads its own copy of the reader and runs it on the grove as `node -e`, base64 in the remote command so no quote can break it

## .taken

2. the reader is one dependency-free file (`phone.spool.read.mjs`), so the grove needs node alone. the laptop that acks is the one whose reader parses its acks, so the two ends of a tether never run different versions. a grove with no tree of this package can still be read

## .rework

clean: the remote command is one string in the exchange; option 1 swaps it for a path.

## .confidence

80%: the cost is a few KB of base64 per dial, and one shared schema in two places (the reader writes the receipt the dao reads) — clamped by [case3], where the dao reads what the reader wrote.

## .where

`src/domain.roles/dispatcher/skills/work/phone.spool.read.mjs` · the exchange's remote command (step 3)

## .verdict

open
