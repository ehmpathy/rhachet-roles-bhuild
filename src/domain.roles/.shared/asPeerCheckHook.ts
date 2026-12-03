import type { IsoDuration } from 'iso-time';

import { asRoleSkillHook } from './asRoleSkillHook';

/**
 * .what = the onBoot hook that runs a role's peer check, built from its peers
 * .why  = a role declares its peers once, as data; the hook command is derived,
 *         so no clamp has to parse a hand-typed shell string back into a list
 */
export const asPeerCheckHook = (input: {
  role: string;
  peers: readonly string[];
}): { command: string; timeout: IsoDuration } =>
  asRoleSkillHook({
    role: input.role,
    skill: `${input.role}.peer.check`,
    args: input.peers.map((peer) => `--peer ${peer}`),
  });
