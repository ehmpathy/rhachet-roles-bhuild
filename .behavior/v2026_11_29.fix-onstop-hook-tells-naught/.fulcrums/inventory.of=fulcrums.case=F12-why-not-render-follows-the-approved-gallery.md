# F12 — the why-not render follows the approved gallery

## .the fork

the 5.3 snapshot-blemish reviewer (r11, round i003) asked for seven render changes to the why-not
block: a resolved path in place of `<your seat>`, a log or path pointer in the fault why, a cure
that does not name the lone orphan seat, `you:` at one depth everywhere, no `why:` line with
children, a uniform lead on unsaid items, and a `daemon is down` line in every why-not. the fork:
reshape the block, or keep the gallery shape (`1.vision.stdout.md` S2–S5, approved at 1.vision,
reviewed at 5.1 by the ergonomist lanes).

## .taken, why

keep the gallery shape. each point, on its own:

- **`<your seat>`**: at a slow, failed, or faulted roster the hook does not know the reader's seat.
  the one seat listed is the seat whose texts wait, not proof it is the reader's. a resolved path
  would print a guess as a fact (F5 keeps the guessed seat to counts and senders, for the same cause)
- **the fault names its headline**: the headline is node's own error line, and it carries the
  path wherever the syscall gives one (`[case7]`: `scandir '$TREE_DIR/…/skill=phone.text'`). the
  reader's next move, `read yours on disk now`, is named with its path. the fault's own fix is
  the maintainer's, and a why-not is for the seat
- **the cure names the lone orphan seat**: with one orphan seat, `@:mechanic` is the only seat the
  slugless clone could claim; with two, the cure reads `@:<slug>` (render `[case4]`). no guess is
  printed as certain
- **`you:` depth, and a `why:` with children**: depth follows ownership. under the stale-clone why,
  `you`, `spawned`, and `bundle` are the evidence of that why; elsewhere `you:` is a peer fact
  beside a why that needs no evidence. the same fact in two roles sits at two depths, on purpose
- **the unreadable item leads with its file**: an unreadable record has no id or sender to lead
  with; the file is its only name. the reviewer marks it correct
- **no `daemon is down` in a why-not**: the why-not names why the stop could not tell. the
  daemon's status is a second cause beside the real one, and the cure (read on disk) stays true
  either way

round i004 (r11) asked for six more; each keeps the shape for its own cause:

- **the double-fault log line names its path twice**: the line joins two node headlines, one per
  fault, each with its own syscall path. it lands in the tree's phone log for a maintainer, never
  on a seat's screen, and a cut of either headline loses which read faulted. the empty stderr that
  proves the seat saw naught is asserted (`[case7]`: `stderr` `''`)
- **the daemon-down notice words and slot**: `texts wait on it` reads beside its own head line,
  `daemon is down`; the notice sits where 5.1 placed it, after what was told and before what was
  not, since it is why the unsaid texts were not said
- **the short serial in `you:` vs the full uuid in a phone address**: two contracts, two forms.
  an address is the full uuid by `define.grains.grove-tree-clone`; a `you:` fact is the 8-hex short
  serial `@:<short-serial>` accepts as input, so the reader can paste it
- **`why: … seat is unnamed` then `you: serial …, seat unknown`**: the why is the cause, the `you:`
  is the evidence that names the serial; they read one fact from two sides, on purpose
- **no blank line between the `💥` payload line and the `🦫📬` tree**: the two come from two
  emitters in one stderr; the payload reader writes its line before the report exists, so a
  spacer would hang on stops where no tree follows
- **`💧` on both `reply` and the daemon-down notice**: `💧` is the dispatcher's mark for "a next
  move for you" on both; one sense
- **the cure joins an act and a caveat**: `read yours on disk now; a later stop of this session
  stays quiet` is the approved S2–S5 line; the caveat is the reason the act is owed now

round i005 (r11) asked for two more:

- **one cure label for every journey**: the cure names a different actor because a different actor
  can act. the seat reads its own disk; only a human or director can relaunch a seat mid-turn; a
  shell with no serial is told what to do if it is a clone. one label over those would hide who
  must move, which is the fact the line exists to carry
- **two `🦫📬` blocks in one stop, with no link**: each block is its own tree with its own count
  and its own seat line (`clone=<uuid>` vs `seat with no live clone: …`), so the pair names two
  seats, never one text twice. the blank line between them is the treestruct break between trees

## .rework

clean: each is a render string or a branch in one pure transformer, pinned by unit and acceptance
snapshots. no caller reads the block.

## .confidence, why not higher

85%. these are taste calls on a surface a human approved, now re-read by a fresh reviewer; a
human may prefer any one of them.

## .where

`src/domain.operations/phone/render/asPhoneTextsUnsaidAtStop.ts` and its parts
(`asPhoneSeatsUnsaidHeader`, `asPhoneSeatUnsaidLine`).

## .verdict

unruled; awaits the approver at the PR.
