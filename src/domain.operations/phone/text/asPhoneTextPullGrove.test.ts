import { asPhoneReasonAwaitsPull } from './asPhoneReasonAwaitsPull';
import { asPhoneTextPullGrove } from './asPhoneTextPullGrove';

const TO = 'phone://grove=pop-os/tree=notebook/clone=director';

const TEST_CASES = [
  {
    description: 'a QUEUED out text that awaits the pull of its grove',
    given: {
      way: 'out',
      status: 'QUEUED',
      reason: 'awaits pull from pop-os',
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
      reason: 'awaits pull from bert-laptop',
      to: TO,
    },
    expect: { grove: null },
  },
  {
    description: 'an in copy',
    given: {
      way: 'in',
      status: 'QUEUED',
      reason: 'awaits pull from pop-os',
      to: TO,
    },
    expect: { grove: null },
  },
  {
    description: 'a text that is no longer QUEUED',
    given: {
      way: 'out',
      status: 'DELIVERED',
      reason: 'awaits pull from pop-os',
      to: TO,
    },
    expect: { grove: null },
  },
  {
    description: 'an address with no grove segment',
    given: {
      way: 'out',
      status: 'QUEUED',
      reason: 'awaits pull from pop-os',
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

describe('asPhoneTextPullGrove', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(asPhoneTextPullGrove({ record: thisCase.given })).toEqual(
        thisCase.expect.grove,
      );
    }),
  );
});

describe('asPhoneReasonAwaitsPull', () => {
  test('names the grove whose pull is awaited', () => {
    expect(asPhoneReasonAwaitsPull({ grove: 'pop-os' })).toEqual(
      'awaits pull from pop-os',
    );
  });
});
