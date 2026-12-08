import { given, then, when } from 'test-fns';

import type { RhachetCloneSayRaw } from '@src/access/sdks/sdkRhachetClone';

import { asPhoneSayRecord } from './asPhoneSayRecord';

const TEST_CASES: {
  description: string;
  given: { raw: RhachetCloneSayRaw };
  expect: ReturnType<typeof asPhoneSayRecord>;
}[] = [
  {
    description: '[case1] a clean exit with a verdict on stdout',
    given: {
      raw: {
        exitCode: 0,
        stdout: JSON.stringify({ verdict: 'released', reason: 'rise-seen' }),
        stderr: '',
      },
    },
    expect: {
      isExitClean: true,
      isReadable: true,
      verdict: 'released',
      reason: 'rise-seen',
      message: null,
      reachState: null,
      reachCause: null,
    },
  },
  {
    description: '[case2] a clean exit whose json sits below an info line',
    given: {
      raw: {
        exitCode: 0,
        stdout: `🪨 run solid skill\n${JSON.stringify({ verdict: 'enqueued' })}`,
        stderr: '',
      },
    },
    expect: {
      isExitClean: true,
      isReadable: true,
      verdict: 'enqueued',
      reason: null,
      message: null,
      reachState: null,
      reachCause: null,
    },
  },
  {
    description:
      '[case7] a clean exit whose stdout carries no json: unreadable, no verdict',
    given: { raw: { exitCode: 0, stdout: '', stderr: '' } },
    expect: {
      isExitClean: true,
      isReadable: false,
      verdict: null,
      reason: null,
      message: null,
      reachState: null,
      reachCause: null,
    },
  },
  {
    description: '[case3] a failed exit: the verdict rides the error metadata',
    given: {
      raw: {
        exitCode: 1,
        stdout: '',
        stderr: JSON.stringify({
          message: 'absent',
          metadata: { verdict: 'absent', reason: 'no-rise-observed' },
        }),
      },
    },
    expect: {
      isExitClean: false,
      isReadable: true,
      verdict: 'absent',
      reason: 'no-rise-observed',
      message: 'absent',
      reachState: null,
      reachCause: null,
    },
  },
  {
    description:
      '[case4] a failed exit: reach on the error wins over reach in the metadata',
    given: {
      raw: {
        exitCode: 2,
        stdout: '',
        stderr: JSON.stringify({
          message: 'unreachable',
          reachState: 'DEAD',
          metadata: { reachState: 'DEAF', reachCause: 'pane-closed' },
        }),
      },
    },
    expect: {
      isExitClean: false,
      isReadable: true,
      verdict: null,
      reason: null,
      message: 'unreachable',
      reachState: 'DEAD',
      reachCause: 'pane-closed',
    },
  },
  {
    description: '[case5] a failed exit whose stderr is not json',
    given: { raw: { exitCode: 1, stdout: '', stderr: 'segfault' } },
    expect: {
      isExitClean: false,
      isReadable: false,
      verdict: null,
      reason: null,
      message: null,
      reachState: null,
      reachCause: null,
    },
  },
  {
    description:
      '[case6] a metadata that is an array, and a verdict that is not a string, read as absent',
    given: {
      raw: {
        exitCode: 1,
        stdout: '',
        stderr: JSON.stringify({ message: 42, metadata: ['absent'] }),
      },
    },
    expect: {
      isExitClean: false,
      isReadable: true,
      verdict: null,
      reason: null,
      message: null,
      reachState: null,
      reachCause: null,
    },
  },
];

describe('asPhoneSayRecord', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the raw say is read', () => {
        then('each field is read from the channel that carries it', () => {
          expect(asPhoneSayRecord(thisCase.given)).toEqual(thisCase.expect);
        });
      });
    }),
  );
});
