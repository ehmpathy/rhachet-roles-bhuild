import { asIsoTimeStamp } from 'iso-time';
import { given, then, when } from 'test-fns';

import type { RhachetCloneStoryTurn } from '@src/access/sdks/sdkRhachetClone';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextSaid } from '../render/asPhoneTextSaid';
import { isPhoneTextInStory } from './isPhoneTextInStory';

const FOREMAN =
  'phone://grove=grove-sandpine-v20260901/tree=svc-lessons.beav.feat-book-a-lesson/clone=foreman';
const MECHANIC =
  'phone://grove=grove-sandpine-v20260901/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic';

const SAID_SINCE = asIsoTimeStamp('2026-11-29T09:00:00.000Z');
const AT_AFTER = asIsoTimeStamp('2026-11-29T09:00:03.000Z');
const AT_BEFORE = asIsoTimeStamp('2026-11-29T08:40:00.000Z');

/**
 * .what = one `in` text, as the receiver tree's daemon says it
 */
const RECORD = new PhoneTextRecord({
  uuid: '07a6b127-3c1d-4e2f-9a8b-5d6e7f809a1b',
  way: 'in',
  group: null,
  re: null,
  from: FOREMAN,
  to: MECHANIC,
  what: 'the lesson-reminder copy is in; next, wire the sms send:\n- read src/domain.operations/lesson/setLessonReminder.ts\n- reuse sdkTwilio.sendSms, never a raw fetch',
  status: 'QUEUED',
  reason: null,
});

/**
 * .what = the turn the receiver records once the said text lands
 */
const SAID_TEXT = asPhoneTextSaid({ record: RECORD });

const turn = (input: {
  direction: 'in' | 'out';
  text: string;
  at: RhachetCloneStoryTurn['at'];
}): RhachetCloneStoryTurn => input;

const TEST_CASES: {
  description: string;
  given: { story: RhachetCloneStoryTurn[] };
  expect: boolean;
}[] = [
  {
    description: 'the said text is a user turn since the say began → found',
    given: {
      story: [
        turn({ direction: 'out', text: 'on it', at: AT_BEFORE }),
        turn({ direction: 'in', text: SAID_TEXT, at: AT_AFTER }),
      ],
    },
    expect: true,
  },
  {
    description: 'a turn stamped exactly at the say start → found',
    given: {
      story: [turn({ direction: 'in', text: SAID_TEXT, at: SAID_SINCE })],
    },
    expect: true,
  },
  {
    description: 'an empty story → not found',
    given: { story: [] },
    expect: false,
  },
  {
    description: 'the header only in a reply the receiver wrote → not found',
    given: {
      story: [
        turn({
          direction: 'out',
          text: `you sent:\n${SAID_TEXT}`,
          at: AT_AFTER,
        }),
      ],
    },
    expect: false,
  },
  {
    description:
      'the header on a user turn from before the say began (an alias reused) → not found',
    given: {
      story: [turn({ direction: 'in', text: SAID_TEXT, at: AT_BEFORE })],
    },
    expect: false,
  },
  {
    description: 'a user turn with no stamp → not found, never a guess',
    given: { story: [turn({ direction: 'in', text: SAID_TEXT, at: null })] },
    expect: false,
  },
  {
    description:
      'a reply to this text, whose header carries a re tail → not found',
    given: {
      story: [
        turn({
          direction: 'in',
          text: `🦫🔔 text 9d41e7c0 from ${FOREMAN} (re 07a6b127)\nsee above`,
          at: AT_AFTER,
        }),
      ],
    },
    expect: false,
  },
  {
    description:
      'a later user turn that quotes the header below its own first line (a forward) → not found',
    given: {
      story: [
        turn({
          direction: 'in',
          text: `🦫🔔 text 9d41e7c0 from ${MECHANIC}\nfwd:\n${SAID_TEXT}`,
          at: AT_AFTER,
        }),
      ],
    },
    expect: false,
  },
  {
    description:
      'the same alias from another sender → not found (the address narrows it)',
    given: {
      story: [
        turn({
          direction: 'in',
          text: SAID_TEXT.split(FOREMAN).join(MECHANIC),
          at: AT_AFTER,
        }),
      ],
    },
    expect: false,
  },
];

describe('isPhoneTextInStory', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] the story is read for the text', () => {
        then('it answers whether the text landed', () => {
          expect(
            isPhoneTextInStory({
              story: thisCase.given.story,
              record: RECORD,
              saidSince: SAID_SINCE,
            }),
          ).toEqual(thisCase.expect);
        });
      });
    }),
  );

  given(
    '[case10] a text whose header carries a tail: a group text, and a reply',
    () => {
      const RECORD_GROUP = new PhoneTextRecord({
        ...RECORD,
        uuid: '5be2d410-8a1c-4f3e-b2d9-0e6a7c4f1b38',
        group: 'c0ffee12-3456-4789-8abc-def012345678',
      });
      const RECORD_REPLY = new PhoneTextRecord({
        ...RECORD,
        uuid: '9d41e7c0-2b3a-4c5d-8e6f-7a8b9c0d1e2f',
        re: '07a6b127-3c1d-4e2f-9a8b-5d6e7f809a1b',
      });

      [
        {
          description: 'a group text',
          record: RECORD_GROUP,
          tail: 'to group:',
        },
        { description: 'a reply', record: RECORD_REPLY, tail: '(re 07a6b127)' },
      ].forEach((thisCase, index) =>
        when(`[t${index}] ${thisCase.description} lands as a user turn`, () => {
          const said = asPhoneTextSaid({ record: thisCase.record });

          then('its header carries the tail', () => {
            expect(said.split('\n')[0]).toContain(thisCase.tail);
          });

          then('the story read finds it by its whole header', () => {
            expect(
              isPhoneTextInStory({
                story: [turn({ direction: 'in', text: said, at: AT_AFTER })],
                record: thisCase.record,
                saidSince: SAID_SINCE,
              }),
            ).toEqual(true);
          });

          then('the plain text of the same sender is not found by it', () => {
            expect(
              isPhoneTextInStory({
                story: [
                  turn({ direction: 'in', text: SAID_TEXT, at: AT_AFTER }),
                ],
                record: thisCase.record,
                saidSince: SAID_SINCE,
              }),
            ).toEqual(false);
          });
        }),
      );
    },
  );

  given('[case11] the said text the receiver pane is given', () => {
    when('[t0] its first line alone is the turn', () => {
      then('it is the exact header the story read looks for', () => {
        // the needle and the said text must never drift: a story read that looks for a line the
        // said text no longer opens with would read every delivered text as FAULTED
        expect(
          isPhoneTextInStory({
            story: [
              turn({
                direction: 'in',
                text: SAID_TEXT.split('\n')[0]!,
                at: AT_AFTER,
              }),
            ],
            record: RECORD,
            saidSince: SAID_SINCE,
          }),
        ).toEqual(true);
      });
    });
  });
});
