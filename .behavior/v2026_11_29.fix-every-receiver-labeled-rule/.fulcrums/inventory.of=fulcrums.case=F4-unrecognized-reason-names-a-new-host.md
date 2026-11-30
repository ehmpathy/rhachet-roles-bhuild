# F4 — the unrecognized reason names a new host for the seat

- **the fork:** (a) amend `asPhoneSayOutcome`'s `focus-unrecognized` reason to add that the seat's
  host may predate its tree's rhachet, and name its fix · (b) leave the reason as is
- **taken at the vision:** (a). after the upgrade, a stale host is the likeliest cause of a QUEUED
  text (`rule.require.errors-name-the-fix`)
- **taken at execution:** (b). the reason text stays `peer not at its prompt (mid-turn, or an
  unrecognized screen)`, as main ships it; only a jsdoc `.note` records why
- **why execution reversed it:** three drafts of (a) each failed on one fact: the daemon cannot tell
  a busy peer from a stale host or an old pin, and this reason shows on every busy peer
  - a command (`rhx git.crew.reboot …`) on the common path lets a robot sender end a live turn
  - a condition the reader cannot check (`if the seat's host predates…`) does not gate it
  - a condition the reader can only guess at (`QUEUED while the peer sits idle`) does not either;
    `phone.text get` shows no idleness, and a long build looks idle
  - and until a rhachet release carries #735, a reboot changes naught: the advice cannot work today
  - ⇒ a remedy here cries wolf on the most frequent path and is futile on the rarest
- **where the stale-host fix lives instead:** two places
  - `phone.text --help`, section `when a text stays QUEUED · peer not at its prompt`: wait first,
    then the read-only check `rhx clone get @:<clone> --tail 20`, then `rhx git.crew.reboot --tree
    <tree> --who <role>` and `rhx git.crew.boot --tree <tree> --resume <role>`. a sender reads it
    only when it looks, so a robot never acts on it mid-turn by default
  - part 5's dispatch to the receiver tree the wish names: bump, reboot, resume, per seat
- **the discriminator that would earn (a) back:** a daemon-side gate, e.g. the hint only once one
  text has outlasted N says. it needs an attempt count on the mailbox record (a contract change),
  so it is a dream: `.dream/v2026_11_29.feature.phone-reason-names-a-stale-host-after-n-says.md`
- **rework:** clean — one string, its unit case, one acceptance needle, one snapshot line
- **confidence:** 85%. low part: the approved vision promised (a), so the reversal awaits the
  commander at the pr
- **where:** `1.vision.yield.md` part 4, `case=4`; `asPhoneSayOutcome.ts`; `phoneText.ts` HELP_TEXT
- **verdict:** (a) approved with the vision; (b) taken at execution, for the commander's review at
  the pr
