import { given, then, when } from 'test-fns';

import { asPhoneAuthGetAllOutput } from './asPhoneAuthGetAllOutput';

const CASES: {
  description: string;
  given: Parameters<typeof asPhoneAuthGetAllOutput>[0];
  says: string[];
}[] = [
  {
    description: '[case1] a grove with no root set up yet',
    given: { grove: 'bert-laptop', reaches: [] },
    says: [
      'grove: bert-laptop',
      "ambient: the grove's own access; no keys",
      'set it up: rhx phone.auth gen --reach phone://slack=<workspace> --vault <vault>',
    ],
  },
  {
    description: '[case2] a grove with one workspace proven',
    given: {
      grove: 'bert-laptop',
      reaches: [
        {
          reach: 'phone://slack=sandpine',
          keys: [
            {
              key: 'PHONE_SLACK_BOT_TOKEN',
              label: 'the slack bot token',
              found: { mark: 'set', vault: 'aws.params' },
            },
          ],
        },
      ],
    },
    says: ['slack=sandpine', 'PHONE_SLACK_BOT_TOKEN: set, on aws.params'],
  },
  {
    description:
      '[case3] a grove whose proven workspace sits on a locked vault',
    given: {
      grove: 'bert-laptop',
      reaches: [
        {
          reach: 'phone://slack=sandpine',
          keys: [
            {
              key: 'PHONE_SLACK_BOT_TOKEN',
              label: 'the slack bot token',
              found: { mark: 'locked' },
            },
          ],
        },
      ],
    },
    says: ['PHONE_SLACK_BOT_TOKEN: locked'],
  },
];

describe('asPhoneAuthGetAllOutput', () => {
  CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the output is rendered', () => {
        const output = asPhoneAuthGetAllOutput(thisCase.given);

        then('it says each line the human acts on', () => {
          thisCase.says.forEach((line) => expect(output).toContain(line));
        });

        then('it matches the snapshot', () => {
          expect(output).toMatchSnapshot();
        });
      });
    }),
  );
});
