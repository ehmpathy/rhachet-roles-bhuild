---
from: self
repo: ehmpathy/rhachet-roles-bhrain
task: null
---
# review calls a reply of 17 tokens a clean review

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

- **what happened**: the stone `5.1.execution` ran nine review lanes on a flash brain, three rounds each. in 26 of the 27 runs, the brain wrote back 17 to 19 tokens, and the review printed `0 blockers`, `0 nitpicks`, `all good 👍`. one such run, opened whole, had 34 files and 77k tokens of input, and replied in 1.5s. the guard read each as approved. the one run that wrote at length, 2,786 tokens, found 4 blockers. the two lanes on a larger brain gave counts in six rounds, and five of them had blockers (6, 8, 7, 6, and 2); one of them said it gave the nine clean reports little weight
- **the layer that should have caught it**: the review skill. it already measures and prints the realized output (`output: 17`). a reply that short cannot have read 34 files against a rule; it is the count line alone. the skill is the one place that sees both the input size and the reply size, and it turns that into a verdict the guard trusts
- **the three whys**: the stone passed its first level on nine clean lanes · they were clean because the brain replied with the count line alone · the review took that as a verdict, since it checks that a count is present and not that a review came with it
- **a small idea, to be skepticized**: where the realized output is far below what a review of that input could be, or the reply has a count and no reason for it, the review reports a malfunction, as it does for a reply with no count, so the guard neither approves it nor tallies it
