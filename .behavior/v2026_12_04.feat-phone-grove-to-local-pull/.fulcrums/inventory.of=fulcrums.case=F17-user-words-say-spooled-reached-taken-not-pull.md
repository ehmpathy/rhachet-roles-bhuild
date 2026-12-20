# F17 — the user-faced words say spooled, reached, taken; never pull

## .the fork

the v1 stdout says `awaits pull from <laptop>`, `last pull from <laptop>`, `was already pulled by <laptop>`. with a tether the grove sends each text the moment it lands, so `pull` reads as a poll.

- A: keep the v1 words; they describe who opens the connection
- B: reword to what a tether does: `spooled for <laptop>`, `<laptop> last reached this grove`, `was already taken by <laptop>`

## .taken: B

- the v1 words never shipped (the pull leg is only on this branch, after v0.26.0), so no consumer leans on them
- the statuses stay (QUEUED, DELIVERED, REFUSED, FAULTED, WITHDRAWN); only the reason words change
- the internal term `puller` (`term=phone.puller`) and its `.puller` markers stay as built; a rename of the dao and the spool dirs is a separate fork, not taken here

## .rework: clean

strings in `asPhoneTextSetOutput`, `asPhoneTextGetOutput`, and `delPhoneText`, plus their snapshots.

## .confidence: 80%

the exact words are a best guess. `taken` could read as `kept`; `spooled for` assumes a sender knows the word spool.

## .where

the stdout gallery in `1.vision.yield.md`; i6.

## .verdict

open; the wisher asked why the words read like a poll, and these are the proposed words.
