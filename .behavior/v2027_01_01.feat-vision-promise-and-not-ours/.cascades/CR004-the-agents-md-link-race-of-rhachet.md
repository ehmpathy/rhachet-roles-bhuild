---
from: self
repo: ehmpathy/rhachet
task: null
---
# what is owed

🟡 this text will be public, and what is sent cannot be taken back. it names no private fact.

a run of `rhachet` that links a role can fail with `EEXIST` on the `AGENTS.md` symlink when two runs link at once. it was seen once in a full acceptance run that ran many suites in parallel; the same suite passes alone.

the error: an `EEXIST` from the symlink of `AGENTS.md`, at the step that links the agent files of the repo. the run's stack was not kept, so the next time it is seen, paste the error whole here.

where: the link step of `rhachet roles link` and `roles init`, in `ehmpathy/rhachet`. no issue there has it yet.

why not here: the link step is upstream code. this repo only runs it, in parallel suites.

a small idea, to be skepticized: make the link idempotent. on `EEXIST`, read the target; when it points where it should, carry on, and fail only when it points elsewhere.
