import { MalfunctionError } from 'helpful-errors';

import { asPhoneRootOfReach } from '../../auth/asPhoneRootOfReach';

/**
 * .what = the workspace a slack root reach names: `phone://slack=sandpine` → `sandpine`
 * .why = a refusal of the token names the workspace in its fix; the reach is already proven a
 *        slack root by the time it is read here, so a reach that is not one is a malfunction
 */
export const asPhoneSlackWorkspaceOfReach = (input: {
  reach: string;
}): string => {
  const parsed = asPhoneRootOfReach(input);
  if (parsed?.adapter !== 'slack')
    throw new MalfunctionError('reach is not a slack root', input);
  return parsed.root;
};
