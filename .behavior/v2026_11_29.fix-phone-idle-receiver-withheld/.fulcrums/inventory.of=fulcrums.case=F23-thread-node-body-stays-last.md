# F23 — a thread node's body stays its last child, below the stall's reason lines

- **fork:** (a) a STALLED node lists its suspect, check, and cure as child lines, then the text's body last, as every node lists its body last · (b) lift the body above the reason lines on a STALLED node, or set it apart with a label, as 5.3 r011 i004 nitpick.1 asks
- **taken:** (a)
  - every node in `phone.text get` has one shape: the status line on the node, child lines that qualify it, the body as the last child. a QUEUED, DELIVERED, or WITHDRAWN node with no reason lines shows only the body; a STALLED node adds three lines above it and moves naught
  - a reader who scans for a text's words finds them in the one place they sit on every node. (b) would give STALLED nodes a second shape, and a reader would have to know which status they look at before they knew where the words were
  - the status line already says `STALLED · withheld 10m+: …`, so the lines under it read as that status's detail; the body is the line with no `suspect:`, `check:`, or `cure:` lead
- **rework:** clean. one render function (`asPhoneTextGetOutput`) and its snapshots; no caller reads the order
- **confidence:** 70% — a label on the body could help a skim; the doubt is whether one shape beats one more marker
- **where:** `src/domain.operations/phone/render/asPhoneTextGetOutput.ts`
- **verdict:** —
