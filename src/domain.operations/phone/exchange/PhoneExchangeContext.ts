import type {
  PhoneTether,
  PhoneTetherLine,
} from '@src/access/sdks/sdkPhoneGrove';

import type { PhoneDaemonContext } from '../daemon/PhoneDaemonContext';

/**
 * .what = the context the exchange runs in: the daemon context, plus the tether to a grove and the
 *         one read of the forest
 * .why = the tether is the exchange's alone; no other phone verb opens one. the forest is read only
 *        via the supervisor's list skill (i013)
 */
export type PhoneExchangeContext = PhoneDaemonContext & {
  sdkTether: {
    open: (input: {
      grove: string;
      laptop: string;
      heartbeatMs: number;
      scanMs: number;
      onLine: (line: PhoneTetherLine) => void;
    }) => Promise<PhoneTether>;
  };
  sdkGroveList: {
    getAll: (input: {
      forestDir: string;
    }) => Promise<{ groves: string[]; unreadable: string[] } | null>;
  };

  /**
   * finds a tree's live daemon, or starts one, so a text the exchange kept into its inbox is said
   */
  sdkTreeDaemon: {
    gen: (input: { treeDir: string }) => Promise<unknown>;
  };
};
