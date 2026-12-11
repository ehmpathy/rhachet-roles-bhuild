import { given, then, useThen, when } from 'test-fns';

import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextFailNotice } from './asPhoneTextFailNotice';

const FOREMAN =
  'phone://grove=grove-sandpine-v20260901/tree=svc-lessons.beav.feat-book-a-lesson/clone=foreman';
const MECHANIC =
  'phone://grove=grove-sandpine-v20260901/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic';

/**
 * .what = one `out` copy, settled as the sender's daemon would settle it
 */
const genRecord = (input: {
  status: 'FAULTED' | 'REFUSED';
  reason: string;
}): PhoneTextRecord =>
  new PhoneTextRecord({
    uuid: '3c9e01aa-5b2d-4c1e-8f7a-6b5c4d3e2f10',
    way: 'out',
    group: null,
    re: null,
    from: FOREMAN,
    to: MECHANIC,
    what: 'the lesson-reminder copy is in',
    status: input.status,
    reason: input.reason,
  });

const TEST_CASES: {
  description: string;
  given: Parameters<typeof genRecord>[0];
  expect: { next: string };
}[] = [
  {
    description:
      '[case1] FAULTED, and the receiver transcript was read and lacks it: still hedged, since a receiver mid-turn may write the turn later',
    given: {
      status: 'FAULTED',
      reason:
        'absent: no-rise-observed; not in the receiver transcript when read',
    },
    expect: {
      next: 'next: rhx phone.text get, then decide: resend, or let it rest (a resend may say it twice)',
    },
  },
  {
    description: '[case2] FAULTED, and the receiver transcript was unreadable',
    given: {
      status: 'FAULTED',
      reason:
        'absent: no-rise-observed; receiver transcript unreadable (rhachet clone get exit 1)',
    },
    expect: {
      next: 'next: rhx phone.text get, then decide: resend, or let it rest (a resend may say it twice)',
    },
  },
  {
    description: '[case3] FAULTED with no story read (buffered)',
    given: { status: 'FAULTED', reason: 'buffered: still-in-input-box' },
    expect: {
      next: 'next: rhx phone.text get, then decide: resend, or let it rest (a resend may say it twice)',
    },
  },
  {
    description: '[case4] REFUSED',
    given: {
      status: 'REFUSED',
      reason: `${MECHANIC} is no longer a contact of ${FOREMAN}`,
    },
    expect: {
      next: 'next: rhx phone.contacts get, then text a peer that answers',
    },
  },
];

describe('asPhoneTextFailNotice', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the notice is rendered for the sender', () => {
        const rendered = useThen('it renders', () => ({
          output: asPhoneTextFailNotice({ record: genRecord(thisCase.given) }),
        }));

        then('it names the next move the settle allows', () => {
          expect(rendered.output).toContain(thisCase.expect.next);
        });

        then('it names the reason as settled', () => {
          expect(rendered.output).toContain(`reason: ${thisCase.given.reason}`);
        });

        then('it matches the snapshot', () => {
          expect(rendered.output).toMatchSnapshot();
        });
      });
    }),
  );
});
