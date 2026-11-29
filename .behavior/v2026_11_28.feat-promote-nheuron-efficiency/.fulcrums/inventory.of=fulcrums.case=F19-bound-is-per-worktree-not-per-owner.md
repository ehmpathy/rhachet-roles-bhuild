# F19 — the bound blocks any seat that stops in the worktree, not only the owner seat

- **the fork**: the verdict blocks on any record this worktree can move past 30 min, and never compares `ownerSeat` with the seat that stops (r10.blocker.2, r11.blocker.4 owner half, i003). options: (a) block only when `ownerSeat` equals the current seat env · (b) block any seat in the worktree, and print the owner so the seat knows whose record it is
- **taken**: (b). one worktree = one crew, and the drain, del, and set acts the block names are worktree-wide: any seat there can run them. (a) would let a stale record pass every stop where the seat env is absent or the owner left (a legacy record has `ownerSeat` null, hook case12 `owner none recorded`), which is the exact silent stall the vision cures. the owner is shown so a seat that did not push the record knows whom to ask. every surface says so: the block header reads `a seat in this worktree can run its next act`, and the hook, cli, and `mech.yml` say `a record this worktree can move` (r11.blocker.3, i004)
- **rework**: clean — one filter in `asRadioHeldReminderVerdict`, one env read in the cold read
- **confidence**: 80%
- **where**: item 35, `asRadioHeldReminderVerdict.ts`
- **verdict**: —
