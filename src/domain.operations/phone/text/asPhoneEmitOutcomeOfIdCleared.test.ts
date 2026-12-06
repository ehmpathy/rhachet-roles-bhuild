import { given, then, when } from 'test-fns';

import type { PhoneEmitOutcome } from '@src/domain.objects/phone/PhoneEmitOutcome';

import { asPhoneEmitOutcomeOfIdCleared } from './asPhoneEmitOutcomeOfIdCleared';

const RERUN =
  'rhx phone.contacts set --address phone://slack=sandpine/member=bert --for @:mechanic';

const CASES_UNCHANGED: { description: string; outcome: PhoneEmitOutcome }[] = [
  {
    description: '[case1] a DELIVERED post',
    outcome: { fate: 'DELIVERED', exid: '1764461000.000100' },
  },
  {
    description: '[case2] a FAULTED post',
    outcome: {
      fate: 'FAULTED',
      reason: 'slack unreachable',
      mayHaveLanded: false,
    },
  },
  {
    description: '[case3] a post REFUSED for a cause other than the id',
    outcome: {
      fate: 'REFUSED',
      reason: 'the member is deactivated',
      fix: 'rhx phone.contacts del --address phone://slack=sandpine/member=bert --for @:<clone>',
      isIdWrong: false,
    },
  },
];

describe('asPhoneEmitOutcomeOfIdCleared', () => {
  CASES_UNCHANGED.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the outcome is read for a cleared id', () => {
        then('the id is not wrong, and the outcome passes as it came', () => {
          expect(
            asPhoneEmitOutcomeOfIdCleared({
              outcome: thisCase.outcome,
              rerun: RERUN,
            }),
          ).toEqual({ isIdWrong: false, outcome: thisCase.outcome });
        });
      });
    }),
  );

  given(
    '[case4] a post REFUSED because slack knows no member by the id',
    () => {
      const outcome: PhoneEmitOutcome = {
        fate: 'REFUSED',
        reason: 'slack knows no member by that id',
        fix: 'check the member id',
        isIdWrong: true,
      };

      when('[t0] the outcome is read for a cleared id', () => {
        const result = asPhoneEmitOutcomeOfIdCleared({ outcome, rerun: RERUN });

        then('the id is wrong', () => {
          expect(result.isIdWrong).toEqual(true);
        });

        then(
          'the fix keeps its first words, then names the rerun that asks again',
          () => {
            expect(result.outcome).toEqual({
              ...outcome,
              fix: `check the member id; the id was cleared, so a human runs, from his own terminal in this tree, which asks for it again: ${RERUN}`,
            });
          },
        );
      });
    },
  );
});
