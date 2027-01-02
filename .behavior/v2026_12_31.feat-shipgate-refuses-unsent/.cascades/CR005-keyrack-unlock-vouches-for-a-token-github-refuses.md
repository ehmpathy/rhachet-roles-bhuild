---
from: self
repo: ehmpathy/rhachet
task: null
---
# keyrack unlock vouches for a github token that github refuses

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

- **what happened**: `rhx keyrack unlock --owner ehmpath --env prep` listed `EHMPATHY_SEATURTLE_GITHUB_TOKEN` as unlocked, `expires in: 540m`. the next call to github with it got `HTTP 401: Bad credentials`. for the whole route, each push ended in a 401 at the step that opens the pull, and the set of the pull description was refused, so a stone halted until an order allowed a fallback to the human's own login
- **the layer that should have caught it**: the unlock. it is the one moment every caller passes through before the token is used, and it is the only step that already speaks about the token's health (`expires in`). the 540m it prints is the expiry of the local grant, not whether github still accepts the token, and a reader cannot tell the two apart
- **the three whys**: the push failed because github refused the token · github refused it because it had expired or was revoked at github · no one knew, because the unlock checks only its own vault
- **a small idea, to be skepticized**: for a key that is a github token, the unlock makes one cheap read (`GET /user`) and, on a 401, says `github refuses this token` with the fill command that replaces it. the same check could sit in `keyrack status`
