# F6 — the level 3 redesigns stay out of this pull

## .the fork

- **a.** take the level 3 redesigns here: split the pull three ways, give the daemon and the render one shared line key, add a reason kind or a new status, split the reason into a cause and a hint node, type rhachet's reason keys as a closed union, and read the thread only when a tag can apply
- **b.** keep the approved vision's shape: one honest reason plus a read-time `behind` tag, in one pull. repair the real defects the level found (a tag behind a head with no reason; a lookup any caller could feed a list that lacks the text), and leave each redesign as a follow-up the director can weigh

## .taken: b

- the vision is approved, and it names the `behind` tag as part of this wish. a split now moves an approved scope with no word from the director
- the practice upgrade (husky hooks, `.gitattributes`, actor settings, the role bumps) sat in this tree before the wish began. it rides this pull, staged by path, and the pull body names its files in their own section, so a reader can review it apart. `src/stream/` stays out of the commit
- the tag now shows only behind a head the daemon has waited (a head with a reason). the daemon skips every text behind such a head in that line, so a tag never names a wait that is not real. the keys still differ on slug against serial (#751): that gap shows no tag, and never a false one. the vision says so
- a reason kind or a new status changes the record contract for every reader of the mailbox. that is a design for its own wish
- a cause apart from its advice changes the stored reason for every withheld text, not just this one
- `REASON_OF_WITHHELD` and its open default predate this pull. an unknown reason renders as `peer withheld it (<reason>)`, which names the raw reason, so it does not hide
- the full-thread read on `get --text` is what the tag needs; the code says why where it happens. it is now one read, and the single text resolves from it
- the follow-ups level 3 named in round i003, each clean, each in its own pull:
  - a parity test of the daemon's skip set against the render's tags, and a shared `asPhoneTextLine` key with an `isPhoneTextWaited` predicate beside the daemon's write
  - `waits behind <alias>` in place of `behind <alias>`, to match `radio.task.queue`
  - a render input that cannot drop a subset (`{ thread, only }`)
  - a notice and a time bound for a long unread wait
  - a log-once assertion on the daemon for the new reason
  - a receiver-side acceptance read, and a receiver's voice for an `in` copy
- round i006 landed four of those here: the one-pass lookup (`getAllPhoneTextsBehind`, keyed by `asPhoneTextKey`, so an entry absent from the thread gets no tag and no subset contract is left), the `isPhoneTextWaited` predicate, the log-once assertion, and the tag's head reason on a one-text read. the rest stay follow-ups:
  - the daemon writes the `behind` cause itself (a lookup from each waited line to its head), or a parity test over `tick()`; either changes stored data or the "read, never written" call, so it is the director's
  - a stable stored cause, with its advice as a hint node gated on a first-withheld stamp
  - the `set` receipt on an unread seat, a seed of a stale pre-upgrade reason, the receiver's voice, a narrow-width snapshot, a group fan-out `behind` case
- the director's bound puts the rhachet bump in this pull (seed S2); the pull body lists each suite it turns red

## .rework: clean

each redesign lands in its own files or its own pull. none of them undoes this pull's reason or tag.

## .confidence: 80%, why low

two reviewers on one level asked for a split. if the director wants three pulls, the work is a rebase into three branches, after this deadline.

## .where

level 3, rounds i002, i003, i006: enroll-impl-behavior-intent, enroll-impl-arch-defects · the pull body

## .verdict

open, for the director in the pull
