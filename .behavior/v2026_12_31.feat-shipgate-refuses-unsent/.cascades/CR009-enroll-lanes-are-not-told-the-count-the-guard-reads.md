---
from: self
repo: ehmpathy/rhachet-roles-bhuild
task: null
---
# the enroll review lanes are not told the count the guard reads

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

- **what happened**: in round three of `5.1.execution`, the lane `enroll-impl-arch-defects` wrote a full review, with its repairs in order, and ended without `N blockers` and `N nitpicks`. the guard read it as a malfunction and blocked the stone, so the lane ran a fourth time on a costly brain, and the findings of the third round counted for naught
- **the layer that should have caught it**: the prompts of the enroll lanes, in the guard templates of this repo (`3.3.1.blueprint.product.guard.*`, `5.1.execution.*.guard`, `5.3.verification.guard`: eleven lanes in all). each `-p '…'` says what to review and names no form for the reply, while the guard parses exactly one form. the lanes that run `rhx review` get the form from the skill; the enroll lanes get it from naught but luck
- **the three whys**: the stone blocked because the reply had no count · the reply had no count because the brain was never asked for one · it was never asked because the prompt of the lane names only what to look at
- **a small idea, to be skepticized**: each enroll prompt ends with the two lines the guard reads, `N blockers` and `N nitpicks`, in the words of the reviewer's output contract, with the zeros written out for a clean review
