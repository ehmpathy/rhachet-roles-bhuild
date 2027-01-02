---
from: self
repo: ehmpathy/rhachet-roles-bhuild
task: null
---
# the verification stone names no path for a test whose credential is absent on this box

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

- **what happened**: three judges read github, and a test that reads the real github needs a token this box did not have. the driver took that for a wall and halted `5.3.verification`. the answer needed no human and no new token: write the test, push, and let cicd run it, since cicd has the token. the halt cost a round trip to a director, and the test then took one red run of its own
- **the layer that should have caught it**: the stone `5.3.verification`. it is where a driver decides what proof is owed and where it runs. a behaver brief says an absent credential is a blocker and never a reason to defer, and the stone says no word on where an integration test that needs a credential is proven, so the two read together as "halt"
- **the three whys**: the driver halted because the test could not run here · it could not run here because the token lives in cicd alone · the driver did not look to cicd, because the stone names only local runs
- **a small idea, to be skepticized**: one line in the stone: a test that needs a credential absent here is still written, pushed, and proven by the cicd run, which the yield cites by its run id; halt only when cicd lacks the credential too
