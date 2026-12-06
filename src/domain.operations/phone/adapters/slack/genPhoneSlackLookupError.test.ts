import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { given, then, useThen, when } from 'test-fns';

import { genPhoneSlackLookupError } from './genPhoneSlackLookupError';

const BASE = {
  kind: 'members' as const,
  reach: 'phone://slack=sandpine',
  workspace: 'sandpine',
};

const TEST_CASES: {
  description: string;
  given: Parameters<typeof genPhoneSlackLookupError>[0];
  expect: {
    class: typeof ConstraintError | typeof MalfunctionError;
    contains: string;
  };
}[] = [
  {
    description: '[case1] missing_scope on members',
    given: { ...BASE, outcome: { kind: 'NOT_OK', error: 'missing_scope' } },
    expect: {
      class: ConstraintError,
      contains:
        'add users:read under oauth & permissions, then reinstall the app',
    },
  },
  {
    description: '[case2] missing_scope on channels',
    given: {
      ...BASE,
      kind: 'channels',
      outcome: { kind: 'NOT_OK', error: 'missing_scope' },
    },
    expect: { class: ConstraintError, contains: 'add channels:read' },
  },
  {
    description: '[case3] invalid_auth names the set command',
    given: { ...BASE, outcome: { kind: 'NOT_OK', error: 'invalid_auth' } },
    expect: {
      class: ConstraintError,
      contains:
        'rhx phone.auth set --reach phone://slack=sandpine --key PHONE_SLACK_BOT_TOKEN',
    },
  },
  {
    description: '[case4] a rate limit word of the body is a fault',
    given: { ...BASE, outcome: { kind: 'NOT_OK', error: 'ratelimited' } },
    expect: { class: MalfunctionError, contains: 'wait 30 s, then rerun' },
  },
  {
    description: '[case5] a 429',
    given: { ...BASE, outcome: { kind: 'LIMITED', retryAfterS: 12 } },
    expect: { class: MalfunctionError, contains: 'wait 12 s, then rerun' },
  },
  {
    description: '[case6] a slack that is out of reach',
    given: {
      ...BASE,
      outcome: { kind: 'UNREACHABLE', reason: 'network: ECONNREFUSED' },
    },
    expect: {
      class: MalfunctionError,
      contains: 'safe to rerun once slack answers',
    },
  },
  {
    description: '[case7] a slack that never answers',
    given: { ...BASE, outcome: { kind: 'TIMEOUT' } },
    expect: {
      class: MalfunctionError,
      contains: 'no answer from slack in 10 s',
    },
  },
  {
    description: '[case8] an http fault',
    given: { ...BASE, outcome: { kind: 'HTTP', status: 502 } },
    expect: { class: MalfunctionError, contains: 'slack answered http 502' },
  },
];

describe('genPhoneSlackLookupError', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the error is built', () => {
        const result = useThen('it builds', () => ({
          error: genPhoneSlackLookupError(thisCase.given),
        }));

        then('it is the class that names who fixes it', () => {
          expect(result.error).toBeInstanceOf(thisCase.expect.class);
        });

        then('it names the fix or the rerun', () => {
          expect(result.error.message).toContain(thisCase.expect.contains);
        });

        then('it matches the snapshot', () => {
          expect(result.error.message).toMatchSnapshot();
        });
      });
    }),
  );
});
