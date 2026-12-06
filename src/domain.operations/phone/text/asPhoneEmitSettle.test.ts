import { given, then, when } from 'test-fns';

import type { PhoneEmitOutcome } from '@src/domain.objects/phone/PhoneEmitOutcome';

import { asPhoneEmitSettle } from './asPhoneEmitSettle';

describe('asPhoneEmitSettle', () => {
  given('[case1] each outcome', () => {
    const cases: {
      name: string;
      outcome: PhoneEmitOutcome;
      expected: unknown;
    }[] = [
      {
        name: 'DELIVERED carries its far-end id',
        outcome: { fate: 'DELIVERED', exid: '1.2' },
        expected: { status: 'DELIVERED', reason: null, exid: '1.2' },
      },
      {
        name: 'REFUSED carries its fix inside the reason',
        outcome: {
          fate: 'REFUSED',
          reason: 'no such channel',
          fix: 'ask bert',
          isIdWrong: false,
        },
        expected: {
          status: 'REFUSED',
          reason: 'no such channel; fix: ask bert',
          exid: null,
        },
      },
      {
        name: 'FAULTED carries its reason',
        outcome: { fate: 'FAULTED', reason: 'timed out', mayHaveLanded: true },
        expected: { status: 'FAULTED', reason: 'timed out', exid: null },
      },
    ];
    when('[t0] the outcome is settled', () => {
      cases.forEach((one) =>
        then(one.name, () => {
          expect(asPhoneEmitSettle({ outcome: one.outcome })).toEqual(
            one.expected,
          );
        }),
      );
    });
  });
});
