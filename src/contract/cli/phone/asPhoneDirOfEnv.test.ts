import { ConstraintError } from 'helpful-errors';
import { getError, given, then, when } from 'test-fns';

import { asPhoneDirOfEnv } from './asPhoneDirOfEnv';

describe('asPhoneDirOfEnv', () => {
  given('[case1] an absolute PHONE_SPOOL_DIR', () => {
    when('[t0] it is read', () => {
      then('it is the value', () => {
        expect(
          asPhoneDirOfEnv({
            env: { PHONE_SPOOL_DIR: '/home/bert/phone.spool' },
            key: 'PHONE_SPOOL_DIR',
          }),
        ).toEqual('/home/bert/phone.spool');
      });
    });
  });

  given('[case2] an unset or empty PHONE_EXCHANGE_DIR', () => {
    when('[t0] it is read', () => {
      then('it is null, so the caller takes its default', () => {
        expect(
          asPhoneDirOfEnv({ env: {}, key: 'PHONE_EXCHANGE_DIR' }),
        ).toBeNull();
        expect(
          asPhoneDirOfEnv({
            env: { PHONE_EXCHANGE_DIR: '' },
            key: 'PHONE_EXCHANGE_DIR',
          }),
        ).toBeNull();
      });
    });
  });

  given('[case3] a relative PHONE_EXCHANGE_DIR', () => {
    when('[t0] it is read', () => {
      then(
        'it is refused, the var named, so no lock lands in a worktree',
        async () => {
          const error = await getError(async () =>
            asPhoneDirOfEnv({
              env: { PHONE_EXCHANGE_DIR: 'phone.exchange' },
              key: 'PHONE_EXCHANGE_DIR',
            }),
          );
          expect(error).toBeInstanceOf(ConstraintError);
          expect(error.message).toContain(
            'PHONE_EXCHANGE_DIR must be an absolute path',
          );
        },
      );
    });
  });
});
