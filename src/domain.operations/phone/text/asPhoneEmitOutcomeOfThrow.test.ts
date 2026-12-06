import { ConstraintError } from 'helpful-errors';
import { given, then, when } from 'test-fns';

import { asPhoneEmitOutcomeOfThrow } from './asPhoneEmitOutcomeOfThrow';

describe('asPhoneEmitOutcomeOfThrow', () => {
  given('[case1] each kind of throw', () => {
    const refusal = new ConstraintError('the text has a secret\n└─ cut it');
    const errno = Object.assign(new Error('socket hang up'), {
      code: 'ECONNRESET',
    });
    const defect = new TypeError('cannot read the answer');
    const cases = [
      {
        name: 'a refusal settles REFUSED, never FAULTED, and is rethrown',
        error: refusal,
        fate: 'REFUSED',
        defect: refusal,
      },
      {
        name: 'an errno settles FAULTED, maybe landed, and ends there',
        error: errno,
        fate: 'FAULTED',
        defect: null,
      },
      {
        name: 'a defect settles FAULTED, maybe landed, and is rethrown',
        error: defect,
        fate: 'FAULTED',
        defect,
      },
    ];
    when('[t0] the throw is cast to an outcome', () => {
      cases.forEach((one) =>
        then(one.name, () => {
          const result = asPhoneEmitOutcomeOfThrow({ error: one.error });
          expect(result.outcome.fate).toEqual(one.fate);
          expect(result.defect).toBe(one.defect);
          if (result.outcome.fate === 'FAULTED')
            expect(result.outcome.mayHaveLanded).toEqual(true);
        }),
      );
    });
  });

  given('[case2] a refusal', () => {
    when('[t0] the refusal is cast to an outcome', () => {
      then('its reason names the headline only', () => {
        const result = asPhoneEmitOutcomeOfThrow({
          error: new ConstraintError('the text has a secret\n└─ cut it'),
        });
        expect(result.outcome).toMatchObject({
          reason:
            'the send was refused before a byte left: the text has a secret',
        });
      });
    });
  });
});
