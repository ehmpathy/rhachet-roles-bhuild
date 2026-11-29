# F8: a post wakes a halted seat, via the phone

## .the fork

a halted or parked director sits at an idle prompt. its onTalk and onBoot hooks never fire, so it never reads a post. how does a post reach it?

- A. a Stop hook that exits 2 over unseen posts. it reaches a seat about to halt, but never one already halted when the post lands
- B. `bulletin set` runs `rhx clone say` into each seat itself. it must then handle a busy seat, a modal, a dead pane, and a retry: the work the phone daemon already does
- C. `bulletin set` drops one **wake** into the phone inbox of each seat the tag reaches, and starts that tree's phone daemon. the daemon says it when the seat is idle. the say is a prompt; the prompt fires onTalk; onTalk shows the post

## .taken: C

- **one mechanism, already paved.** the phone daemon owns "say into an idle pane, never forced, wait out a busy seat or a modal, settle a dead pane". the wake rides it and adds no second delivery loop
- **the wake is a doorbell, never the message.** it carries the slug and the author only. the body stays on the board, and the seat's own hook reads it, mark and all. so a post reaches a halted seat by the same path as a live one
- **which seats.** every tree of this repo (the worktrees of its main checkout) × every clone on each tree's roster that the tag reaches: `@all` reaches each; `role=<slug>` reaches a clone whose roster slug is `<slug>`. the roster names serial and slug, and a director's slug is `director`
- **no wake that wastes a turn.**
  - each post drops its own wake. a skip of the second wake while the first waits would lose a post: a seat that saw post 1 between the queue and the say settles wake 1 moot, and post 2 would never wake it
  - just before the say, the daemon reads the seat's bulletin mark. the post the wake names already seen (the seat prompted in between) → the wake settles unsaid, as moot. so two posts cost one prompt: the first say shows both, and the second wake reads moot
- **reach.** the wake goes only to seats of this repo on this grove, the same seats the board already reaches at their next prompt. it needs no contact grant, since it reaches no seat the post does not, and carries no body
- **a fault never fails the post.** the board write lands first. a wake that cannot be queued, or a daemon that cannot start, prints one stderr line; `set` still exits 0 for the post, and names the seats it could not wake

## .rework

clean before execution: the wake is one call after the write, plus the moot check in the daemon. drop both, and the board behaves as the source did.

## .risk

moderate: each wake costs the woken seat one prompt. bounded by one QUEUED wake per seat, by the moot check, and by the tag, which reaches only the seats that subscribe.

## .confidence: 80%

the path rides a delivery the phone already proves. the residuals:
- whether `rhx clone say` treats a halted director's pane as idle, the case the phone already serves for a QUEUED text. execution proves it with a test on a parked seat
- whether a roster slug names the role for every seat. a seat whose slug is not its role is reached by `@all` only

## .verdict

the driver's call, per S2. open, clean, moderate risk: not both dirty and risky.

## .where

`bulletin.sh` after its write; a thin `cli.bulletinWake` entry over the phone's inbox and daemon operations; the moot check in `setPhoneDeliveriesOfTree`.
