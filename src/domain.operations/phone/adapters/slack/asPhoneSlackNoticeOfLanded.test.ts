import { given, then, when } from 'test-fns';

import { asPhoneSlackNoticeOfLanded } from './asPhoneSlackNoticeOfLanded';
import {
  asPhoneSlackNoticeOfHeard,
  PHONE_SLACK_NOTICE_OF_UNROUTED,
} from './setPhoneSlackNotice';

const SEAT =
  'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic';
const FRESH = { threadTs: null, ts: '1764460900.000100' };
const REPLY = { threadTs: '1764460800.000100', ts: '1764460900.000100' };

const TEST_CASES = [
  {
    description: 'a channel line a seat took',
    given: { event: { channelType: 'channel', ...REPLY }, seat: SEAT },
    expect: null,
  },
  {
    description: 'a channel line no seat took',
    given: { event: { channelType: 'channel', ...FRESH }, seat: null },
    expect: null,
  },
  {
    description: 'a dm line no seat took',
    given: { event: { channelType: 'im', ...REPLY }, seat: null },
    expect: PHONE_SLACK_NOTICE_OF_UNROUTED,
  },
  {
    description: 'a fresh dm line a seat took',
    given: { event: { channelType: 'im', ...FRESH }, seat: SEAT },
    expect: asPhoneSlackNoticeOfHeard({ seat: SEAT }),
  },
  {
    description: 'a dm thread reply a seat took',
    given: { event: { channelType: 'im', ...REPLY }, seat: SEAT },
    expect: null,
  },
  {
    description: "a thread's own first line, which names itself, a seat took",
    given: {
      event: {
        channelType: 'im',
        threadTs: FRESH.ts,
        ts: FRESH.ts,
      },
      seat: SEAT,
    },
    expect: asPhoneSlackNoticeOfHeard({ seat: SEAT }),
  },
];

describe('asPhoneSlackNoticeOfLanded', () => {
  given('[case1] each line a human may write, and its fate', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the notice matches', () => {
          const got = asPhoneSlackNoticeOfLanded({
            event: thisCase.given.event,
            landed: { seat: thisCase.given.seat },
          });
          expect(got).toEqual(thisCase.expect);
        });
      }),
    );
  });
});
