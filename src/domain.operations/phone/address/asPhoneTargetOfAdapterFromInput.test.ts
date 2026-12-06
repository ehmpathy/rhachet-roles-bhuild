import { getError, given, then, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';

import { asPhoneTargetOfAdapterFromInput } from './asPhoneTargetOfAdapterFromInput';

const context = genPhoneContextOfAdaptersUnused();

describe('asPhoneTargetOfAdapterFromInput', () => {
  given('[case1] a slack member address', () => {
    when('[t0] the target is read', () => {
      then('it yields the slack adapter and its canonical address', () => {
        const raw = 'phone://slack=sandpine/member=bert';
        const target = asPhoneTargetOfAdapterFromInput({ raw }, context);
        expect(target.adapter.name).toEqual('slack');
        expect(target.address.canonical).toEqual(raw);
      });
    });
  });

  given('[case2] an unknown first key', () => {
    when('[t0] the target is read', () => {
      then('it throws', () => {
        const error = getError(() =>
          asPhoneTargetOfAdapterFromInput(
            { raw: 'phone://carrier=sandpine/member=bert' },
            context,
          ),
        );
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toContain('carrier');
      });
    });
  });
});
