# F6 — turn in flight, read with no pane

- **fork:** read the pane for a spinner (blinded by a wedged tmux) · infer from `/proc` cpu and the
  transcript's mtime · read the `status` field of the session file claude writes per pid
- **taken:** the session file, `<actor dir>/sessions/<pid>.json`. `status: busy` is in flight and
  shields the seat. verified on this grove: this crew's own file reads `"status":"busy"` while it
  works, with `sessionId`, `cwd`, `name`, and `tmux` beside it. the transcript's mtime is kept only
  for idle age
- **rework:** clean. one reader of one file shape; a fallback to transcript mtime is one function
- **confidence:** 70%. the file is claude's own (seen at version 2.1.330), not a published contract;
  its shape may change under an upgrade. so the reader parses it at the boundary and an unknown
  shape stops the run, never reads as idle. a `/proc` read still sees no modal and no typed draft; a
  seat idle past the bound may lose its draft, accepted and itemized in the inventory
- **where:** `1.vision.yield.md` .what this builds, .open questions; inventory itemized cells
- **verdict:** answered by evidence on this grove; not ruled in seed S3
