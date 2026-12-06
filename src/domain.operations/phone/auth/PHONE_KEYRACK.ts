/**
 * .what = the keyrack owner, env, and org every phone key sits under, whatever its adapter
 * .why = env `all`: a token works in every env the seat runs in; owner `ehmpath`: the robot's
 *        keyrack, never the human's yubikey one; org `@all`: a phone key belongs to the far end
 *        (a slack workspace, a member), never to one repo, so it is grove-wide. every seat on the
 *        grove reads the same key whatever org its repo's keyrack names, and an `aws.params` key
 *        authenticates as the grove's own ambient identity, never an org's declared AWS_PROFILE.
 *        one declaration the set, the read, the unlock, and the del commands all cite, so no
 *        adapter names them
 */
export const PHONE_KEYRACK = {
  owner: 'ehmpath',
  env: 'all',
  org: '@all',
} as const;
