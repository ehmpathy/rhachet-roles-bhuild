import { daoPhoneDaemonReceivers } from '@src/access/daos/daoPhoneDaemonReceivers';

/**
 * .what = every receiver the grove daemon runs, with the paths of any file that did not parse
 * .why = the roots a grove has proven are the receivers its daemon runs; one read names them
 */
export const getAllPhoneDaemonReceivers = async (input: {
  daemonDir: string;
}): Promise<{
  receivers: { adapter: string; reach: string }[];
  unreadable: string[];
}> => daoPhoneDaemonReceivers.getAll(input);
