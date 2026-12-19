/**
 * .what = the read of the login that owns the box's stored gh session: the graphql viewer, with
 *         the token env vars unset
 * .why = an ehmpath git email says what the box claims to be; the gh login says whose token the
 *        send would carry. the ambient spot pays only when the login itself is a robot's (a
 *        seaturtle bot, or a listed robot user), so
 *        a human's gh login never rides out under the robot label
 *
 * .note = graphql `viewer`, not `gh api user`: an app installation token (ghs_) may not call
 *         /user, yet its viewer names the bot (`ehm-a-seaturtle[bot]`). the same read the
 *         rhachet-roles-ehmpathy twin uses in keyrack.operations.sh
 * .note = the env tokens are unset for the same cause as AMBIENT_READ_GH_LOGIN: the login named
 *         must be the stored session's, the one the send would use
 */
export const AMBIENT_READ_GH_VIEWER_LOGIN =
  "env -u GH_TOKEN -u GITHUB_TOKEN gh api graphql -f query='query { viewer { login } }' --jq .data.viewer.login" as const;
