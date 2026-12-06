import { daoPhoneDaemonRegistry } from '@src/access/daos/daoPhoneDaemonRegistry';

/**
 * .what = every tree an inbound reply may answer: the say roll and the replies roll, once each
 * .why = a tree drops off the say roll after its quiet span, yet a human may answer its text an
 *        hour later; the replies roll never drops for quiet, so the union finds the seat
 */
export const getAllPhoneTreesOfReplySearch = async (input: {
  daemonDir: string;
}): Promise<string[]> => {
  const [ofSay, ofReplies] = await Promise.all([
    daoPhoneDaemonRegistry.getAll(input),
    daoPhoneDaemonRegistry.getAllOfReplies(input),
  ]);
  return [...new Set([...ofSay, ...ofReplies])].sort();
};
