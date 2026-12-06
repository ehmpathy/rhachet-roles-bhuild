import { getError, given, then, when } from 'test-fns';

import { asPhoneForCloneName } from './asPhoneForCloneName';

describe('asPhoneForCloneName', () => {
  given('[case1] no --for', () => {
    when('[t0] the name is cast', () => {
      then('the name is null', () => {
        expect(asPhoneForCloneName({ raw: undefined })).toEqual(null);
      });
    });
  });

  given('[case2] a value with the prefix', () => {
    when('[t0] the name is cast', () => {
      then('the name after @: is returned', () => {
        expect(asPhoneForCloneName({ raw: '@:mechanic' })).toEqual('mechanic');
      });
    });
  });

  given('[case3] a value without the prefix', () => {
    when('[t0] the name is cast', () => {
      then('it is refused, with the form named', async () => {
        const error = await getError(async () =>
          asPhoneForCloneName({ raw: 'mechanic' }),
        );
        expect(error.message).toContain('is not @:<clone>');
        expect(error.message).toContain('--for @:mechanic');
      });
    });
  });

  given('[case4] a bare prefix or a bare flag', () => {
    when('[t0] the name is cast', () => {
      then('each is refused', async () => {
        expect(
          (await getError(async () => asPhoneForCloneName({ raw: '@:' })))
            .message,
        ).toContain('is not @:<clone>');
        expect(
          (await getError(async () => asPhoneForCloneName({ raw: true })))
            .message,
        ).toContain('is not @:<clone>');
      });
    });
  });
});
