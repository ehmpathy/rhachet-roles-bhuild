---
rework: clean
revoke: two-way
confidence: 88%
verdict: upheld by the shepherd of rhachet-briefs-ehmpathy#16, way b
---
# F002: read the pull's reviews in one function, by ehmpathy's rule

## the fork

#876 says `pull-approved?` asks rhachet-roles-ehmpathy by its own read of an approval (#1838), and reads the reviews itself until that is out. #1838 is merged, but its read lives inside `git.release.operations.sh` (`is_pr_approved`, v1.48.0) with no skill or export to call. so:

- **a. call into the shell function** by a source of ehmpathy's operations file: couples to a private shell lib
- **b. read the reviews ourselves, by the same rule**, in one function, and ask ehmpathy for a public read (CR002)

## taken: b

it is the fallback #876 already names. the rule, read whole from `_jq_review_gate_rules` and `is_pr_approved` (`git.release.operations.sh:699-767`, v1.48.0):

- a review counts when its login is present, not `type: Bot`, has no `[bot]`, is not on the seaturtle robot roster, and its association is `OWNER`, `MEMBER`, or `COLLABORATOR`
- decisive = `APPROVED`, `CHANGES_REQUESTED`, `DISMISSED`; take each counted login's latest decisive review by `submitted_at`
- approved iff some latest is `APPROVED` and none is `CHANGES_REQUESTED`
- a push drops naught. never `reviewDecision`

## rework: clean

one function; when ehmpathy exposes a read, its body becomes one call.

## revoke: two-way

internal.

## confidence: 88%, why not higher

the rule is now read in full. the gap left: its robot roster comes from `get_all_seaturtle_identity_logins` in ehmpathy's `keyrack.operations.sh`, a second private source our copy must also read. a roster drift would pass a stone ehmpathy's gate refuses; `git.release` still gates the merge.

## where

`src/domain.operations/route/ship/`, CR002.
