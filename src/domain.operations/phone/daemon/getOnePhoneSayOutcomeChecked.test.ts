import { MalfunctionError } from 'helpful-errors';
import { asIsoTimeStamp, type IsoTimeStamp } from 'iso-time';
import { given, then, useThen, when } from 'test-fns';

import type {
  RhachetCloneSayRaw,
  RhachetCloneStoryTurn,
} from '@src/access/sdks/sdkRhachetClone';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneContext } from '../PhoneContext';
import { asPhoneTextSaid } from '../render/asPhoneTextSaid';
import {
  getOnePhoneSayOutcomeChecked,
  PHONE_REASON_TAIL_BUNDLE_STALE,
  PHONE_REASON_TAIL_NOT_IN_STORY,
  PHONE_REASON_TAIL_STORY_UNLINKED,
} from './getOnePhoneSayOutcomeChecked';

const FOREMAN =
  'phone://grove=grove-sandpine-v20260901/tree=svc-lessons.beav.feat-book-a-lesson/clone=foreman';
const MECHANIC =
  'phone://grove=grove-sandpine-v20260901/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic';
const TREE_DIR = '/tmp/svc-lessons.beav.feat-book-a-lesson';

const SAID_SINCE = asIsoTimeStamp('2026-11-29T09:00:00.000Z');
const AT_AFTER = asIsoTimeStamp('2026-11-29T09:00:03.000Z');
const SPAWNED_EARLY = asIsoTimeStamp('2026-11-22T10:00:00.000Z');
const BUNDLE_LATE = asIsoTimeStamp('2026-11-28T10:00:00.000Z');

const RECORD = new PhoneTextRecord({
  uuid: '07a6b127-3c1d-4e2f-9a8b-5d6e7f809a1b',
  way: 'in',
  group: null,
  re: null,
  from: FOREMAN,
  to: MECHANIC,
  what: 'the lesson-reminder copy is in; next, wire the sms send',
  status: 'QUEUED',
  reason: null,
});

/**
 * .what = the stderr json rhachet writes for a failed say
 */
const asSayFailed = (input: {
  verdict: string;
  reason: string;
}): RhachetCloneSayRaw => ({
  exitCode: input.verdict === 'withheld' ? 2 : 1,
  stdout: '',
  stderr: JSON.stringify({
    class:
      input.verdict === 'withheld' ? 'ConstraintError' : 'MalfunctionError',
    message: input.verdict,
    hint: null,
    reachState: null,
    reachCause: null,
    metadata: { verdict: input.verdict, reason: input.reason },
  }),
});

/**
 * .what = a fake clone sdk that counts each read, so a test can prove a read was or was not spent
 */
const genFakeSdkClone = (input: {
  story: RhachetCloneStoryTurn[] | Error;
  bundleWrittenAt: IsoTimeStamp | null | Error;
}) => {
  // .note = deliberate mutation: the fake counts each read and collects each log line, so a
  //         test can prove which reads a verdict spent
  const reads: { story: number; bundle: number } = { story: 0, bundle: 0 };
  const logs: string[] = [];
  const log = (line: string): void => {
    logs.push(line);
  };
  const sdkClone: PhoneContext['sdkClone'] = {
    getAllClones: async () => [],
    say: async () => ({ exitCode: 0, stdout: '{}', stderr: '' }),
    getAllStoryTurns: async () => {
      reads.story += 1;
      if (input.story instanceof Error) throw input.story;
      return input.story;
    },
    getOneBundleWrittenAt: async () => {
      reads.bundle += 1;
      if (input.bundleWrittenAt instanceof Error) throw input.bundleWrittenAt;
      return input.bundleWrittenAt;
    },
  };
  return { sdkClone, reads, log, logs };
};

const STORY_WITH_TEXT: RhachetCloneStoryTurn[] = [
  { direction: 'in', text: asPhoneTextSaid({ record: RECORD }), at: AT_AFTER },
];
const STORY_SANS_TEXT: RhachetCloneStoryTurn[] = [
  { direction: 'in', text: 'an earlier ask', at: AT_AFTER },
];

const TEST_CASES: {
  description: string;
  given: {
    raw: RhachetCloneSayRaw;
    story: RhachetCloneStoryTurn[] | Error;
    spawnedAt: IsoTimeStamp | null;
    bundleWrittenAt: IsoTimeStamp | null | Error;
  };
  expect: {
    outcome: { status: string; reason: string | null };
    reads: { story: number; bundle: number };
    logs: string[];
  };
}[] = [
  {
    description:
      '[case1] absent, and the story contains the text → DELIVERED, confirmed by transcript',
    given: {
      raw: asSayFailed({ verdict: 'absent', reason: 'no-rise-observed' }),
      story: STORY_WITH_TEXT,
      spawnedAt: null,
      bundleWrittenAt: null,
    },
    expect: {
      outcome: {
        status: 'DELIVERED',
        reason: 'confirmed by transcript (say read no rise)',
      },
      reads: { story: 1, bundle: 0 },
      logs: [],
    },
  },
  {
    description:
      '[case2] absent, and the story lacks the text → FAULTED, with the not-in-transcript tail',
    given: {
      raw: asSayFailed({ verdict: 'absent', reason: 'no-rise-observed' }),
      story: STORY_SANS_TEXT,
      spawnedAt: null,
      bundleWrittenAt: null,
    },
    expect: {
      outcome: {
        status: 'FAULTED',
        reason: `absent: no-rise-observed${PHONE_REASON_TAIL_NOT_IN_STORY}`,
      },
      reads: { story: 1, bundle: 0 },
      logs: [],
    },
  },
  {
    description:
      '[case13] absent, and the story has no turns (a resumed seat: no transcript linked) → FAULTED, the read proves naught',
    given: {
      raw: asSayFailed({ verdict: 'absent', reason: 'no-rise-observed' }),
      story: [],
      spawnedAt: null,
      bundleWrittenAt: null,
    },
    expect: {
      outcome: {
        status: 'FAULTED',
        reason: `absent: no-rise-observed${PHONE_REASON_TAIL_STORY_UNLINKED}`,
      },
      reads: { story: 1, bundle: 0 },
      logs: [],
    },
  },
  {
    description:
      '[case14] unreadable, and the story has no turns → FAULTED, the read proves naught, never "not in the transcript"',
    given: {
      raw: asSayFailed({ verdict: 'unreadable', reason: 'screen-unparsed' }),
      story: [],
      spawnedAt: null,
      bundleWrittenAt: null,
    },
    expect: {
      outcome: {
        status: 'FAULTED',
        reason: `unreadable: screen-unparsed${PHONE_REASON_TAIL_STORY_UNLINKED}`,
      },
      reads: { story: 1, bundle: 0 },
      logs: [],
    },
  },
  {
    description:
      '[case3] unreadable, and the story contains the text → DELIVERED, confirmed by transcript',
    given: {
      raw: asSayFailed({ verdict: 'unreadable', reason: 'screen-unparsed' }),
      story: STORY_WITH_TEXT,
      spawnedAt: null,
      bundleWrittenAt: null,
    },
    expect: {
      outcome: {
        status: 'DELIVERED',
        reason: 'confirmed by transcript (say read an unreadable screen)',
      },
      reads: { story: 1, bundle: 0 },
      logs: [],
    },
  },
  {
    description:
      '[case4] absent, and the story read fails → FAULTED, the read named, no not-in-transcript tail',
    given: {
      raw: asSayFailed({ verdict: 'absent', reason: 'no-rise-observed' }),
      // the shape the real sdk throws: its metadata rides the message
      story: new MalfunctionError('rhachet clone get exit 1', {
        treeDir: TREE_DIR,
        clone: 'mechanic',
        stderr: '✋ ConstraintError: no clone answers to @:mechanic',
      }),
      spawnedAt: null,
      bundleWrittenAt: null,
    },
    expect: {
      outcome: {
        status: 'FAULTED',
        reason:
          'absent: no-rise-observed; receiver transcript unreadable (rhachet clone get exit 1)',
      },
      reads: { story: 1, bundle: 0 },
      logs: [],
    },
  },
  {
    description:
      '[case12] unreadable, and the story read fails → FAULTED, the read named, never a guess',
    given: {
      raw: asSayFailed({ verdict: 'unreadable', reason: 'screen-unparsed' }),
      story: new MalfunctionError('rhachet clone get exit 1', {
        treeDir: TREE_DIR,
        clone: 'mechanic',
        stderr: '✋ ConstraintError: no clone answers to @:mechanic',
      }),
      spawnedAt: null,
      bundleWrittenAt: null,
    },
    expect: {
      outcome: {
        status: 'FAULTED',
        reason:
          'unreadable: screen-unparsed; receiver transcript unreadable (rhachet clone get exit 1)',
      },
      reads: { story: 1, bundle: 0 },
      logs: [],
    },
  },
  {
    description:
      '[case5] buffered → FAULTED as today; the story is never read, even when it contains the text',
    given: {
      raw: asSayFailed({ verdict: 'buffered', reason: 'still-in-input-box' }),
      story: STORY_WITH_TEXT,
      spawnedAt: null,
      bundleWrittenAt: null,
    },
    expect: {
      outcome: { status: 'FAULTED', reason: 'buffered: still-in-input-box' },
      reads: { story: 0, bundle: 0 },
      logs: [],
    },
  },
  {
    description:
      '[case6] withheld at an unread screen, on a clone older than its bundle → QUEUED, the stale clause named',
    given: {
      raw: asSayFailed({ verdict: 'withheld', reason: 'focus-unrecognized' }),
      story: [],
      spawnedAt: SPAWNED_EARLY,
      bundleWrittenAt: BUNDLE_LATE,
    },
    expect: {
      outcome: {
        status: 'QUEUED',
        reason: `peer not at its prompt (mid-turn, or an unrecognized screen)${PHONE_REASON_TAIL_BUNDLE_STALE}`,
      },
      reads: { story: 0, bundle: 1 },
      logs: [],
    },
  },
  {
    description:
      '[case7] withheld at an unread screen, on a clone newer than its bundle → QUEUED, no clause',
    given: {
      raw: asSayFailed({ verdict: 'withheld', reason: 'focus-unrecognized' }),
      story: [],
      spawnedAt: BUNDLE_LATE,
      bundleWrittenAt: SPAWNED_EARLY,
    },
    expect: {
      outcome: {
        status: 'QUEUED',
        reason: 'peer not at its prompt (mid-turn, or an unrecognized screen)',
      },
      reads: { story: 0, bundle: 1 },
      logs: [],
    },
  },
  {
    description:
      '[case8] withheld at an unread screen, clone age unknown → QUEUED, no clause, never a guess',
    given: {
      raw: asSayFailed({ verdict: 'withheld', reason: 'focus-unrecognized' }),
      story: [],
      spawnedAt: null,
      bundleWrittenAt: BUNDLE_LATE,
    },
    expect: {
      outcome: {
        status: 'QUEUED',
        reason: 'peer not at its prompt (mid-turn, or an unrecognized screen)',
      },
      reads: { story: 0, bundle: 1 },
      logs: [],
    },
  },
  {
    description:
      '[case9] withheld at a modal → QUEUED as today; no bundle read is spent',
    given: {
      raw: asSayFailed({ verdict: 'withheld', reason: 'modal-holds-focus' }),
      story: [],
      spawnedAt: SPAWNED_EARLY,
      bundleWrittenAt: BUNDLE_LATE,
    },
    expect: {
      outcome: { status: 'QUEUED', reason: 'peer at a modal' },
      reads: { story: 0, bundle: 0 },
      logs: [],
    },
  },
  {
    description:
      '[case11] withheld at an unread screen, and the bundle read fails → QUEUED, no clause, the cause logged',
    given: {
      raw: asSayFailed({ verdict: 'withheld', reason: 'focus-unrecognized' }),
      story: [],
      spawnedAt: SPAWNED_EARLY,
      // the shape the real sdk throws for an fs fault past "not there"
      bundleWrittenAt: new MalfunctionError(
        'rhachet bundle could not be read (EIO)',
        { code: 'EIO' },
      ),
    },
    expect: {
      outcome: {
        status: 'QUEUED',
        reason: 'peer not at its prompt (mid-turn, or an unrecognized screen)',
      },
      reads: { story: 0, bundle: 1 },
      logs: [
        'text 07a6b127-3c1d-4e2f-9a8b-5d6e7f809a1b: bundle age unread, stale clause dropped (rhachet bundle could not be read (EIO))',
      ],
    },
  },
];

describe('getOnePhoneSayOutcomeChecked', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the say outcome is checked', () => {
        const result = useThen('it settles', async () => {
          const fake = genFakeSdkClone({
            story: thisCase.given.story,
            bundleWrittenAt: thisCase.given.bundleWrittenAt,
          });
          const outcome = await getOnePhoneSayOutcomeChecked(
            {
              raw: thisCase.given.raw,
              record: RECORD,
              treeDir: TREE_DIR,
              clone: 'mechanic',
              spawnedAt: thisCase.given.spawnedAt,
              saidSince: SAID_SINCE,
            },
            { sdkClone: fake.sdkClone, log: fake.log },
          );
          return { outcome, reads: fake.reads, logs: fake.logs };
        });

        then('the text gets the status and reason named', () => {
          expect(result.outcome).toEqual(thisCase.expect.outcome);
        });

        then('only the reads the verdict calls for are spent', () => {
          expect(result.reads).toEqual(thisCase.expect.reads);
        });

        then(
          'a dropped clause is logged with its cause; naught else is',
          () => {
            expect(result.logs).toEqual(thisCase.expect.logs);
          },
        );
      });
    }),
  );

  given('[case10] absent, and the story read throws a non-malfunction', () => {
    when('[t0] the say outcome is checked', () => {
      then('the error is not hidden: it rethrows', async () => {
        const sdkClone: PhoneContext['sdkClone'] = {
          ...genFakeSdkClone({ story: [], bundleWrittenAt: null }).sdkClone,
          getAllStoryTurns: async () => {
            throw new TypeError('a defect in the read');
          },
        };
        await expect(
          getOnePhoneSayOutcomeChecked(
            {
              raw: asSayFailed({
                verdict: 'absent',
                reason: 'no-rise-observed',
              }),
              record: RECORD,
              treeDir: TREE_DIR,
              clone: 'mechanic',
              spawnedAt: null,
              saidSince: SAID_SINCE,
            },
            { sdkClone, log: () => undefined },
          ),
        ).rejects.toThrow('a defect in the read');
      });
    });
  });

  given(
    '[case12] withheld at an unread screen, and the bundle read throws a defect',
    () => {
      when('[t0] the say outcome is checked', () => {
        then('the error is not hidden: it rethrows', async () => {
          const fake = genFakeSdkClone({
            story: [],
            bundleWrittenAt: new TypeError('a defect in the bundle read'),
          });
          await expect(
            getOnePhoneSayOutcomeChecked(
              {
                raw: asSayFailed({
                  verdict: 'withheld',
                  reason: 'focus-unrecognized',
                }),
                record: RECORD,
                treeDir: TREE_DIR,
                clone: 'mechanic',
                spawnedAt: SPAWNED_EARLY,
                saidSince: SAID_SINCE,
              },
              { sdkClone: fake.sdkClone, log: fake.log },
            ),
          ).rejects.toThrow('a defect in the bundle read');
        });
      });
    },
  );
});
