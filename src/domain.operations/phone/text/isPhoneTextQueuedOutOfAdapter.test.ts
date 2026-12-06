import { given, then, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { isPhoneTextQueuedOutOfAdapter } from './isPhoneTextQueuedOutOfAdapter';

const genEntry = (input: {
  way: PhoneTextRecord['way'];
  status: PhoneTextRecord['status'];
  to: string;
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
    status: input.status,
    reason: null,
    exid: null,
  }),
});

const TEST_CASES = [
  {
    description:
      'a queued out text to a slack address is queued out of adapter',
    given: {
      entry: genEntry({
        way: 'out',
        status: 'QUEUED',
        to: 'phone://slack=sandpine/member=bert',
      }),
    },
    expect: { output: true },
  },
  {
    description: 'a delivered out text to slack is settled, so not queued',
    given: {
      entry: genEntry({
        way: 'out',
        status: 'DELIVERED',
        to: 'phone://slack=sandpine/member=bert',
      }),
    },
    expect: { output: false },
  },
  {
    description: 'a queued out text to a grove address is not of an adapter',
    given: {
      entry: genEntry({
        way: 'out',
        status: 'QUEUED',
        to: 'phone://grove=bert-laptop/tree=main/clone=two',
      }),
    },
    expect: { output: false },
  },
  {
    description: 'a queued in text is not an out copy',
    given: {
      entry: genEntry({
        way: 'in',
        status: 'QUEUED',
        to: 'phone://slack=sandpine/member=bert',
      }),
    },
    expect: { output: false },
  },
];

describe('isPhoneTextQueuedOutOfAdapter', () => {
  given('[case1] each mailbox entry', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the verdict matches', () => {
          expect(isPhoneTextQueuedOutOfAdapter(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      }),
    );
  });
});
