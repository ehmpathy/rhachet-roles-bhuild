import { getError, given, then, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';

import { getOnePhoneAdapter } from './getOnePhoneAdapter';

const context = genPhoneContextOfAdaptersUnused();

describe('getOnePhoneAdapter', () => {
  given('[case1] a known name', () => {
    when('[t0] the adapter is read', () => {
      then('it returns its adapter', () => {
        const adapter = getOnePhoneAdapter(
          {
            name: 'slack',
            raw: 'phone://slack=sandpine/member=bert',
          },
          context,
        );
        expect(adapter.name).toEqual('slack');
      });
    });
  });

  given('[case2] the grove name', () => {
    when('[t0] the adapter is read', () => {
      then('it is a base adapter, with no emit to call', () => {
        const adapter = getOnePhoneAdapter(
          { name: 'grove', raw: 'phone://grove=x' },
          context,
        );
        expect(adapter.kind).toEqual('grove');
        expect('emit' in adapter).toEqual(false);
      });
    });
  });

  given('[case3] an unknown name', () => {
    when('[t0] the adapter is read', () => {
      then('it throws and lists the apps the phone reaches', () => {
        const error = getError(() =>
          getOnePhoneAdapter(
            {
              name: 'carrier',
              raw: 'phone://carrier=sandpine/member=bert',
            },
            context,
          ),
        );
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toContain('slack=');
      });
    });
  });
});
