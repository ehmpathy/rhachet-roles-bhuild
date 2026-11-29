# inventory.of=fulcrums

| case | title | rework | status | confidence |
|---|---|---|---|---|
| F1 | the board lives in the repo's main checkout, untracked (`.agent/.bulletins/`) | clean (before execution) | settled by research (Q1, per S1) | 90% |
| F2 | port the bash skill, not a typescript rewrite | clean (before execution) | best-guessed (flipped from typescript on review) | 75% |
| F3 | a seat is a clone serial, one mark per clone; tree + tag as fallback | clean | best-guessed | 85% |
| F4 | the dispatcher hooks ride onBoot + onTalk for `@all`; a role reads its own tag in its own hook | clean | settled by research (Q2, per S1) | 85% |
| F5 | promote two briefs; rename the broadcast brief to `…-owns`; generalize citations | clean | best-guessed | 75% |
| F6 | the bulletin lands in the dispatcher role | clean | best-guessed | 85% |
| F7 | the committed route swaps every private name for a general one; the asks log stays out | clean (at the first commit) | ruled by the director (S1) | 95% |
| F8 | a post wakes a halted seat: a wake in its phone inbox, said by the daemon, shown by its own onTalk; one wake per post, the moot check spares the turn | clean (before execution) | best-guessed (S2: the how is the driver's); risk moderate; amended in execution | 80% |
| F9 | the worktree sdk runs git in the cwd its caller names; production passes `process.cwd()` | clean | reversed on review (5.3 i002 r1): the sdk runs git in `process.cwd()`, the test injects its own | 95% |
| F10 | a wake fault prints a `💥 MalfunctionError:` line, and the landed post exits 0 | clean | disputed on review (r2) | 80% |
| F11 | the live-pane link of the wake, and the wake cli's real daemon spawn, are a byhand playtest in verification | clean | disputed on review (r8, r9; i003 r8) | 75% |
| F12 | the wake cli reads its args through the shared `getCliArgs` | clean | disputed on review (r9) | 85% |
| F13 | a defect in one delivery halts the daemon loud; only a known fault settles, on both the text and the wake path | clean | disputed on review (i003 r7) | 85% |
| F14 | the bulletin hooks run the skill by its package path, from the repo root, as every dispatcher hook does | clean | disputed on review (i004 r10) | 85% |
| F15 | the wake rides the phone as a text from `clone=bulletin`, its post in the words | clean | disputed on review (i004 r11) | 80% |
| F16 | a wake waits as long as its seat does; the moot read and the read line settle the rest | clean | disputed on review (i004 r11) | 75% |
| F17 | the wake delivery keeps its own say under claim, beside the text's; the fault, outcome, and reason casts are shared | clean | disputed on review (i006 r11) | 75% |
| F18 | the wake never leaves its grove, so this diff owes no new grove connection test | clean | disputed on review (5.3 i001 r3) | 85% |
| F19 | a defect in the wake cli meets the skill's one fallback, so no second clamp is owed | clean | disputed on review (5.3 i002 r2) | 85% |
| F20 | the hook form keeps the source's compact render, the body flush under its fields | clean | disputed on review (5.3 i002 r6) | 75% |
| F21 | the acceptance journey walks the consumer seam; each branch's depth lives in integration | clean | disputed on review (5.3 i003 r10, r11) | 85% |
| F22 | the receipts keep the source's words; the refusal frame is the runner's | clean | disputed on review (5.3 i003 r11, i004 r11); shape and `null` repaired | 75% |
| F23 | the bulletin skill's header boots in full, and the dispatcher budget rises to carry it | clean | disputed on review (5.3 i004 r12) | 80% |

entries: `inventory.of=fulcrums.case=F<n>-<slug>.md`, one per fulcrum.
