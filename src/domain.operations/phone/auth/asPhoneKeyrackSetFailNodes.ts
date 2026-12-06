import type { PhoneTreeNode } from '../render/asPhoneTreeLines';
import { PHONE_KEYRACK } from './PHONE_KEYRACK';

/**
 * .what = the fix lines of a keyrack set that exited non-zero
 * .why = the set runs at keyrack's own prompt, so its words reach the human's terminal and never
 *        this process. the commonest cause, a host with no keyrack yet, is named here too, so a rerun
 *        of the set alone is never the only advice: it fails the same way until the init runs
 */
export const asPhoneKeyrackSetFailNodes = (input: {
  command: string;
}): PhoneTreeNode[] => [
  {
    text: `a host with no keyrack yet? a human, once per host: rhx keyrack init --owner ${PHONE_KEYRACK.owner}`,
  },
  { text: `then run it by hand, or this again: ${input.command}` },
];
