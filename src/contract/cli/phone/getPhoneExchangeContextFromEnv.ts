import { join } from 'path';

import { sdkGroveList } from '@src/access/sdks/sdkGroveList';
import { genSdkPhoneGrove } from '@src/access/sdks/sdkPhoneGrove';
import { genPhoneDaemon } from '@src/domain.operations/phone/daemon/genPhoneDaemon';
import type { PhoneExchangeContext } from '@src/domain.operations/phone/exchange/PhoneExchangeContext';

import { asPhoneDirOfEnv } from './asPhoneDirOfEnv';
import { getPhoneContextFromEnv } from './getPhoneContextFromEnv';
import { getPhoneDaemonProgram } from './getPhoneDaemonProgram';

/**
 * .what = the exchange's context, built from the env, plus the dir its lock and log live in
 * .why = each outside dependency is named once, at the contract layer: the tether over ssh, the
 *        forest read via the supervisor's list skill (i013), and the wake of a tree's daemon
 *
 * .note = env overrides, each optional, beside those `getPhoneContextFromEnv` reads:
 *         - PHONE_EXCHANGE_DIR: the exchange's lock and log; default `phone.exchange` beside the
 *           spool
 * .note = the roster is read `live`: the exchange lives for days and must see a seat come and go
 */
export const getPhoneExchangeContextFromEnv = (input: {
  env: NodeJS.ProcessEnv;
  log: (line: string) => void;
}): { context: PhoneExchangeContext; exchangeDir: string } => {
  const base = getPhoneContextFromEnv({ env: input.env, roster: 'live' });
  const sdkGrove = genSdkPhoneGrove({
    sshBin: input.env.PHONE_SSH_BIN || null,
    forestDir: base.forestDir,
  });
  const exchangeDir =
    asPhoneDirOfEnv({ env: input.env, key: 'PHONE_EXCHANGE_DIR' }) ??
    join(base.spoolDir, '..', 'phone.exchange');
  const context: PhoneExchangeContext = {
    ...base,
    log: input.log,
    sdkTether: { open: sdkGrove.tether },
    sdkGroveList,
    sdkTreeDaemon: {
      gen: ({ treeDir }) =>
        genPhoneDaemon({ treeDir, spawn: getPhoneDaemonProgram() }),
    },
  };
  return { context, exchangeDir };
};
