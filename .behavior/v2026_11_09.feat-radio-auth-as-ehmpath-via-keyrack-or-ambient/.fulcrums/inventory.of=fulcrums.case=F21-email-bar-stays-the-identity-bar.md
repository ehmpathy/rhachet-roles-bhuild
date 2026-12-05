# F21 — the git email stays the identity bar; the gh-login match stays a follow-up

- **fork**: the ambient-first default reaches "ehmpath email, human gh login" with no value typed. (a) verify the gh login against the seaturtle roster now · (b) keep the email bar, as the wish names it, and keep the match as its dream
- **taken**: (b). the wish names the email as the bar; a login match needs `gh api user` (a network call per send) and a roster of logins this repo does not hold. the case needs a human to set an ehmpath email by hand on a box with a human login
- **rework**: clean — the match lands inside `getEhmpathTokenFromAmbient`, behind the email check
- **confidence**: 70%. the default raises the stakes; the director may schedule the dream now
- **where**: dream `.dream/2026_11_14.feat-radio-as-ehmpath-match-gh-login-against-roster.dream.md`; vision `.what is awkward?`
- **verdict**: overturned to (a) by the director. an ehmpath email beside a human gh login holds no ehmpath token, so the email alone may not pay. the ambient spot now also reads the graphql viewer login and pays only for a robot login (`isEhmpathRobotLogin`: a seaturtle bot, or a listed robot user that starts with `ehm-seaturtle`; both lists copied from the rhachet-roles-ehmpathy twin, drift-tested). a human login is that spot's miss, named with the fix; keyrack may still pay. the clean rework held: one check inside `getEhmpathTokenFromAmbient`
