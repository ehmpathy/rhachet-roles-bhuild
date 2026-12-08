import { getOnePhoneDaemon } from './getOnePhoneDaemon';

/**
 * .what = whether this tree's phone daemon is live: LIVE or DOWN
 * .why = a told block at stop and `phone.text get` each name a down daemon with its cure, since
 *        the next text waits on it too; both read it here, so the two never disagree
 * .note = `lock.state` is the daemon dao's own field name
 */
export const getOnePhoneDaemonLiveness = async (input: {
  treeDir: string;
}): Promise<'LIVE' | 'DOWN'> => {
  const { lock } = await getOnePhoneDaemon({ treeDir: input.treeDir });
  return lock?.state === 'LIVE' ? 'LIVE' : 'DOWN';
};
