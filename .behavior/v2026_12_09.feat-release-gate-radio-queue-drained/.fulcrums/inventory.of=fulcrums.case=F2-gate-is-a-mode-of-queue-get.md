# F2 — the gate is a mode of `radio.task.queue get`

## .the fork

- **A**: `gates/git.release/radio-queue-drained.sh` execs `radio.task.queue get --when gate.release "$@"`; the mode reads and validates `--into`, `--from`, `--mode`, prints the verdict on stdout, sets exit 2 on any QUEUED record
- **B**: a separate cli entry, `cli.releaseGateRadioQueueDrained`, that shares the read and render

## .taken

A. #810 names this mode as the one read a gate and the fell gate both call. that second caller does not exist in this repo: no supervisor skill reads the radio queue (a grep of `src/domain.roles/supervisor/**/*.sh` finds only `.radio` treated as tool dirt). so the case for A rests on one fact alone: the mode shares `queue get`'s read and render, and one help page names it. the queue verbs already refuse a flag they do not read (`assertRadioQueueFlagsRead`), so the seam flags must be declared on the `gate.release` mode, or the gate refuses every call; that same check makes a mis-wired seam call fail loud.

## .rework

clean: B moves the same paragraph into its own entry.

## .confidence — 75%, why low

B would share the same read just as well; A wins only on #810's ask and one fewer help page.

`get` exits 0 even with records queued today; `gate.release` makes `get` exit 2 in one mode. a reader of `get --help` must see that split stated, or it surprises.

## .where

`1.vision.yield.md` § the contract

## .verdict

open
