import { basename } from 'path';

import { asPhoneReasonOfError } from '../phone/daemon/asPhoneReasonOfError';
import { isPhoneDeliveryFault } from '../phone/daemon/isPhoneDeliveryFault';

/**
 * .what = finds or starts the phone daemon of each tree a post dropped a wake into
 * .why = the daemon says each wake once its seat is idle; a tree with no live daemon would leave
 *        its wakes unsaid until some other text woke one
 *
 * .note = a daemon that does not confirm its start, or a known fault on start, is one line in
 *         `faults`, never thrown: the post has already landed. a fault of any unknown shape is a
 *         defect, and halts loud
 */
export const genBulletinWakeDaemons = async (
  input: { treeDirs: string[] },
  context: {
    genPhoneDaemon: (input: {
      treeDir: string;
    }) => Promise<{ outcome: 'FOUND' | 'STARTED' | 'UNCONFIRMED' }>;
  },
): Promise<{ faults: string[] }> => {
  // .note = deliberate mutation: a local accumulator, one line per tree whose daemon did not start
  const faults: string[] = [];
  for (const treeDir of input.treeDirs) {
    // the line names the tree as a human knows it, by its worktree name, never its absolute path
    const seats = `the seats of ${basename(treeDir)}`;
    try {
      const { outcome } = await context.genPhoneDaemon({ treeDir });
      if (outcome === 'UNCONFIRMED')
        faults.push(`${seats}: the phone daemon did not start`);
    } catch (error) {
      const caught = { error };
      if (!isPhoneDeliveryFault(caught)) throw error;
      faults.push(
        `${seats}: the phone daemon did not start (${asPhoneReasonOfError(caught)})`,
      );
    }
  }
  return { faults };
};
