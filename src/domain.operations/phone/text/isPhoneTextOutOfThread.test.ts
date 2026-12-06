import { given, then, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { isPhoneTextOutOfThread } from './isPhoneTextOutOfThread';

const genEntry = (input: {
  way: PhoneTextRecord['way'];
  to: string;
  exid: string | null;
}): PhoneMailboxEntry => ({
  path: '/tmp/sandpine/0001.json',
  record: new PhoneTextRecord({
    uuid: 'uuid-bert-1',
    way: input.way,
    group: null,
    re: null,
    from: 'phone://grove=bert-laptop/tree=main/clone=one',
    to: input.to,
    what: 'hello bert',
    status: 'DELIVERED',
    reason: null,
    exid: input.exid,
  }),
});

const TEST_CASES = [
  {
    description: 'an out text to slack with the same exid is in the thread',
    given: {
      entry: genEntry({
        way: 'out',
        to: 'phone://slack=sandpine/member=bert',
        exid: '1700000000.000100',
      }),
      exid: '1700000000.000100',
      reach: 'phone://slack=sandpine',
    },
    expect: { output: true },
  },
  {
    description: 'a mismatched exid is not in the thread',
    given: {
      entry: genEntry({
        way: 'out',
        to: 'phone://slack=sandpine/member=bert',
        exid: '1700000000.000100',
      }),
      exid: '1700000000.000999',
      reach: 'phone://slack=sandpine',
    },
    expect: { output: false },
  },
  {
    description: 'an in text is not in the thread, only the out copy claims it',
    given: {
      entry: genEntry({
        way: 'in',
        to: 'phone://slack=sandpine/member=bert',
        exid: '1700000000.000100',
      }),
      exid: '1700000000.000100',
      reach: 'phone://slack=sandpine',
    },
    expect: { output: false },
  },
  {
    description: 'an out text to another adapter prefix is not in the thread',
    given: {
      entry: genEntry({
        way: 'out',
        to: 'phone://grove=bert-laptop/tree=main/clone=two',
        exid: '1700000000.000100',
      }),
      exid: '1700000000.000100',
      reach: 'phone://slack=sandpine',
    },
    expect: { output: false },
  },
  {
    description:
      'an out text to another workspace with the same exid is not in the thread',
    given: {
      entry: genEntry({
        way: 'out',
        to: 'phone://slack=tidepool/member=mina',
        exid: '1700000000.000100',
      }),
      exid: '1700000000.000100',
      reach: 'phone://slack=sandpine',
    },
    expect: { output: false },
  },
];

describe('isPhoneTextOutOfThread', () => {
  given('[case1] each mailbox entry against an exid', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the verdict matches', () => {
          expect(isPhoneTextOutOfThread(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      }),
    );
  });
});
