import { asPhoneKeyNameScoped } from './asPhoneKeyNameScoped';

/**
 * .what = the vaults whose keys keyrack can scope by a reach
 * .why = keyrack's reach policy (rhachet 1.54.5) addresses a reach only on these; aws.params,
 *        os.envvar, and github.secrets refuse any `--reach`
 */
const VAULTS_REACH_ADDRESSED = [
  'os.secure',
  'os.direct',
  'os.daemon',
  '1password',
] as const;

/**
 * .what = where one phone key sits for a vault: a key name and a reach
 * .why = the workspace (and the contact) is the key's reach where keyrack can address one; on a
 *        vault that refuses a reach (aws.params, the camp vault), the same scope rides in the key
 *        name instead, so one repo can still keep keys for several workspaces (F24)
 *
 * .note = e.g. { key: PHONE_SLACK_MEMBER, reach: phone://slack=sandpine/member=bert }
 *         → os.secure:  { key: PHONE_SLACK_MEMBER, reach: phone://slack=sandpine/member=bert }
 *         → aws.params: { key: PHONE_SLACK_MEMBER__sandpine__bert, reach: null }
 */
export const asPhoneKeyAddress = (input: {
  key: string;
  reach: string;
  vault: string;
}): { key: string; reach: string | null } => {
  const isReachAddressed = VAULTS_REACH_ADDRESSED.some(
    (vault) => vault === input.vault,
  );
  if (isReachAddressed) return { key: input.key, reach: input.reach };
  return { key: asPhoneKeyNameScoped(input), reach: null };
};
