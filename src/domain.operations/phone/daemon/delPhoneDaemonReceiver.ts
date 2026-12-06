import { daoPhoneDaemonReceivers } from '@src/access/daos/daoPhoneDaemonReceivers';

/**
 * .what = removes one receiver from the registry of the grove daemon; idempotent
 * .why = a revoked root runs no receiver; the daemon stops it on its next pass
 */
export const delPhoneDaemonReceiver = async (input: {
  daemonDir: string;
  receiver: { adapter: string; reach: string };
}): Promise<void> => {
  await daoPhoneDaemonReceivers.del(input);
};
