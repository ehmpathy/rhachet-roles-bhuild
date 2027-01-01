import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneReasonSpooled } from './asPhoneReasonSpooled';
import { asPhoneTextSpoolGrove } from './asPhoneTextSpoolGrove';

const TO = 'phone://grove=pop-os/tree=notebook/clone=director';

const TEST_CASES: {
  description: string;
  given: Pick<PhoneTextRecord, 'way' | 'status' | 'reason' | 'to'>;
  expect: { grove: string | null };
}[] = [
  {
    description: 'a QUEUED out text that awaits the pull of its grove',
    given: {
      way: 'out',
      status: 'QUEUED',
      reason: 'spooled for pop-os',
      to: TO,
    },
    expect: { grove: 'pop-os' },
  },
  {
    description: 'a QUEUED out text queued for another reason',
    given: {
      way: 'out',
      status: 'QUEUED',
      reason: 'the receiver is at a modal',
      to: TO,
    },
    expect: { grove: null },
  },
  {
    description: 'a pull reason that names another grove than its address',
    given: {
      way: 'out',
      status: 'QUEUED',
      reason: 'spooled for bert-laptop',
      to: TO,
    },
    expect: { grove: null },
  },
  {
    description: 'an in copy',
    given: {
      way: 'in',
      status: 'QUEUED',
      reason: 'spooled for pop-os',
      to: TO,
    },
    expect: { grove: null },
  },
  {
    description: 'a text that is no longer QUEUED',
    given: {
      way: 'out',
      status: 'DELIVERED',
      reason: 'spooled for pop-os',
      to: TO,
    },
    expect: { grove: null },
  },
  {
    description: 'an address with no grove segment',
    given: {
      way: 'out',
      status: 'QUEUED',
      reason: 'spooled for pop-os',
      to: 'phone://tree=notebook/clone=director',
    },
    expect: { grove: null },
  },
  {
    description: 'a text with no reason',
    given: { way: 'out', status: 'QUEUED', reason: null, to: TO },
    expect: { grove: null },
  },
];

describe('asPhoneTextSpoolGrove', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(asPhoneTextSpoolGrove({ record: thisCase.given })).toEqual(
        thisCase.expect.grove,
      );
    }),
  );
});

describe('asPhoneReasonSpooled', () => {
  test('names the grove whose pull is awaited', () => {
    expect(asPhoneReasonSpooled({ grove: 'pop-os' })).toEqual(
      'spooled for pop-os',
    );
  });
});
