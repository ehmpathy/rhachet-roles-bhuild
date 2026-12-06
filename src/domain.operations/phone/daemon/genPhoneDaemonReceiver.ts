import { daoPhoneDaemonReceivers } from '@src/access/daos/daoPhoneDaemonReceivers';

/**
 * .what = registers one receiver for the grove daemon to run; idempotent
 * .why = a proven root is a receiver the grove daemon runs; an adapter with no inbound leg is
 *        skipped there
 */
export const genPhoneDaemonReceiver = async (input: {
  daemonDir: string;
  receiver: { adapter: string; reach: string };
}): Promise<void> => {
  await daoPhoneDaemonReceivers.findsert(input);
};
