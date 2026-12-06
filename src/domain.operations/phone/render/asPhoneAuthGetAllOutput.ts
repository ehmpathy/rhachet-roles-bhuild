import { asPhoneAuthGenCommand } from '../auth/asPhoneAuthGenCommand';
import type { PhoneAuthKeyMark } from '../auth/getAllPhoneAuthKeyMarks';
import { asPhoneAuthKeyMarkText } from './asPhoneAuthKeyMarkText';
import { asPhoneOutput } from './asPhoneOutput';

/**
 * .what = the output of a bare `phone.auth get`: the grove adapter, then each root this grove has
 *         proven, each key and the vault it is on
 * .why = a human asks "what is set up here?" with no root in mind; a root never proven on this
 *        grove is unknown to it, so the last line names how to read or set up any other
 */
export const asPhoneAuthGetAllOutput = (input: {
  grove: string;
  reaches: {
    reach: string;
    keys: { key: string; label: string; found: PhoneAuthKeyMark }[];
  }[];
}): string =>
  asPhoneOutput({
    vibe: "here's what each line needs",
    root: 'phone.auth get',
    nodes: [
      { text: `grove: ${input.grove}` },
      {
        text: 'the grove',
        children: [{ text: "ambient: the grove's own access; no keys" }],
      },
      ...input.reaches.map((one) => ({
        text: one.reach.replace(/^phone:\/\//, ''),
        children: one.keys.map((key) => ({
          text: `${key.key}: ${asPhoneAuthKeyMarkText({ found: key.found })}`,
        })),
      })),
      {
        text: 'another root',
        children: [
          {
            text: 'read it: rhx phone.auth get --reach phone://slack=<workspace>',
          },
          {
            text: `set it up: ${asPhoneAuthGenCommand({ reach: 'phone://slack=<workspace>', vault: null })}`,
          },
        ],
      },
    ],
  });
