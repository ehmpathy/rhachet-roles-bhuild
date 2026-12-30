# F16 — a brain whose transcript cannot be read leans live

- **fork:** a brain with no transcript file reads as idle forever (and goes first) · it reads as
  idle for zero seconds (and goes last)
- **taken:** zero seconds. the sweep ends real processes, so a doubt about a brain's idle age must
  never end it; the unread brain is the last one chosen
- **why:** a wrong stow loses a live turn; a wrong keep costs one more tick over the bound
- **rework:** clean. one value in `__stow_idle_sec_of`
- **confidence:** 80%. the clamp `[case12]` pins it
- **where:** `supervisor/skills/work/crewwork.stow.sh`
- **verdict:** best-guessed; awaits the wisher
