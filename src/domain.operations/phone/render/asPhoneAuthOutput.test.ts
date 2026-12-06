import { given, then, when } from 'test-fns';

import { asPhoneAuthOutput } from './asPhoneAuthOutput';

const REACH = 'phone://slack=sandpine';
const KEY = 'PHONE_SLACK_BOT_TOKEN';
const LABEL = 'the slack bot token';
const PROOF = 'workspace sandpine (https://sandpine.slack.com/)';

const CASES: {
  description: string;
  given: Parameters<typeof asPhoneAuthOutput>[0];
  says: string[];
}[] = [
  {
    description: '[case1] get, the key absent',
    given: {
      verb: 'get',
      reach: REACH,
      keys: [{ key: KEY, label: LABEL, found: { mark: 'absent' } }],
      isProven: false,
      daemon: 'DOWN',
    },
    says: [
      `${KEY}: absent`,
      'proven on this grove: no',
      `rhx phone.auth gen --reach ${REACH} --vault <vault>`,
    ],
  },
  {
    description: '[case2] get, the key set and proven, the daemon live',
    given: {
      verb: 'get',
      reach: REACH,
      keys: [
        {
          key: KEY,
          label: LABEL,
          found: { mark: 'set', vault: 'os.secure' },
        },
      ],
      isProven: true,
      daemon: 'LIVE',
    },
    says: [
      `${KEY}: set, on os.secure`,
      'proven on this grove: yes',
      'replies heard: yes, the grove daemon is live',
    ],
  },
  {
    description: '[case2b] get, the key locked, the daemon down',
    given: {
      verb: 'get',
      reach: REACH,
      keys: [{ key: KEY, label: LABEL, found: { mark: 'locked' } }],
      isProven: true,
      daemon: 'DOWN',
    },
    says: [
      `${KEY}: locked`,
      'replies heard: no, the grove daemon is down; start it: rhx phone.daemon set',
      'a human unlocks it: rhx keyrack unlock --owner ehmpath --env all',
    ],
  },
  {
    description: '[case3] gen, the key new, then proven',
    given: {
      verb: 'gen',
      reach: REACH,
      keys: [{ key: KEY, label: LABEL, vault: 'os.secure', isNew: true }],
      proof: PROOF,
    },
    says: [
      `${KEY}: set, on os.secure`,
      `proof: ${PROOF}`,
      'replies reach a seat while the grove daemon runs; start it: rhx phone.daemon set',
      `${REACH}/member=<name>`,
    ],
  },
  {
    description: '[case4] set, the key overwritten, then proven',
    given: {
      verb: 'set',
      reach: REACH,
      key: { key: KEY, label: LABEL, vault: 'os.secure' },
      proof: PROOF,
    },
    says: [
      `--key ${KEY}`,
      `${KEY}: overwritten, on os.secure`,
      `proof: ${PROOF}`,
    ],
  },
  {
    description: '[case5] del, on one grove',
    given: {
      verb: 'del',
      reach: REACH,
      keys: [{ key: KEY, label: LABEL, vault: 'os.secure', isRemoved: true }],
    },
    says: [`${KEY}: removed, from os.secure`, 'until a human runs gen again'],
  },
  {
    description: '[case6] del, from the camp vault',
    given: {
      verb: 'del',
      reach: REACH,
      keys: [{ key: KEY, label: LABEL, vault: 'aws.params', isRemoved: true }],
    },
    says: ['aws.params is the camp vault: every grove lost it'],
  },
  {
    description: '[case7] del, of a reach whose key was never set',
    given: {
      verb: 'del',
      reach: REACH,
      keys: [{ key: KEY, label: LABEL, vault: null, isRemoved: false }],
    },
    says: [`${KEY}: already absent`],
  },
];

describe('asPhoneAuthOutput', () => {
  CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the output is rendered', () => {
        const output = asPhoneAuthOutput(thisCase.given);

        then('it says each line the human acts on', () => {
          thisCase.says.forEach((line) => expect(output).toContain(line));
        });

        then('it matches the snapshot', () => {
          expect(output).toMatchSnapshot();
        });
      });
    }),
  );

  given(
    '[case8] gen and set, with a token of another workspace than the reach names',
    () => {
      const WARN =
        '🟡 this reach names tidepool, but the token is of workspace sandpine; if that is wrong, install the app into tidepool and run this again';

      when('[t0] gen renders with the warn', () => {
        const output = asPhoneAuthOutput({
          verb: 'gen',
          reach: 'phone://slack=tidepool',
          keys: [{ key: KEY, label: LABEL, vault: 'os.secure', isNew: true }],
          proof: PROOF,
          warn: WARN,
        });

        then('the header names the doubt, never a bare success', () => {
          expect(output).toContain('the line is in, but check the workspace');
          expect(output).not.toContain('tail slapped');
        });

        then('the warn sits on the line right under the proof', () => {
          const lines = output.split('\n');
          const atProof = lines.findIndex((line) =>
            line.includes(`proof: ${PROOF}`),
          );
          expect(lines[atProof + 1]).toContain(WARN);
        });

        then('it matches the snapshot', () => {
          expect(output).toMatchSnapshot();
        });
      });

      when('[t1] set renders with the warn', () => {
        const output = asPhoneAuthOutput({
          verb: 'set',
          reach: 'phone://slack=tidepool',
          key: { key: KEY, label: LABEL, vault: 'os.secure' },
          proof: PROOF,
          warn: WARN,
        });

        then('the header names the doubt, never a bare success', () => {
          expect(output).toContain(
            'the key is replaced, but check the workspace',
          );
          expect(output).not.toContain('tail slapped');
        });
      });
    },
  );
});
