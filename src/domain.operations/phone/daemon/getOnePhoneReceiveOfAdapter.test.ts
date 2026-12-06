import { MalfunctionError } from 'helpful-errors';
import { given, then, when } from 'test-fns';

import { genSdkSlackLookupUnused } from '@src/.test/utils/genSdkSlackLookupUnused';
import { genSdkSlackReplyUnused } from '@src/.test/utils/genSdkSlackReplyUnused';

import { phoneAdapterGrove } from '../adapters/grove/phoneAdapterGrove';
import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import { genPhoneAdapterSlack } from '../adapters/slack/genPhoneAdapterSlack';
import { getOnePhoneReceiveOfAdapter } from './getOnePhoneReceiveOfAdapter';

// a slack adapter whose sdk is never called: the lookup reads the adapter, never slack
const slack = genPhoneAdapterSlack({
  sdk: {
    authTest: async () => {
      throw new MalfunctionError('the lookup must not call slack');
    },
    postMessage: async () => {
      throw new MalfunctionError('the lookup must not call slack');
    },
    ...genSdkSlackReplyUnused(),
    ...genSdkSlackLookupUnused(),
  },
});
const reefDeaf: PhoneAdapter = { ...slack, name: 'reef', receive: null };
const adapters = { grove: phoneAdapterGrove, slack, reef: reefDeaf };

describe('getOnePhoneReceiveOfAdapter', () => {
  given('[case1] a name the registry does not know', () => {
    when('[t0] its receive is looked up', () => {
      then('it names none', () => {
        expect(
          getOnePhoneReceiveOfAdapter({ name: 'coral', adapters }),
        ).toBeNull();
      });
    });
  });

  given('[case2] the grove entry', () => {
    when('[t0] its receive is looked up', () => {
      then('it names none: the grove has its own daemon path', () => {
        expect(
          getOnePhoneReceiveOfAdapter({ name: 'grove', adapters }),
        ).toBeNull();
      });
    });
  });

  given('[case3] an app adapter with a receive', () => {
    when('[t0] its receive is looked up', () => {
      then('it names that receive', () => {
        expect(getOnePhoneReceiveOfAdapter({ name: 'slack', adapters })).toBe(
          slack.receive,
        );
        expect(slack.receive).not.toBeNull();
      });
    });
  });

  given('[case4] an app adapter with no inbound leg', () => {
    when('[t0] its receive is looked up', () => {
      then('it names none', () => {
        expect(
          getOnePhoneReceiveOfAdapter({ name: 'reef', adapters }),
        ).toBeNull();
      });
    });
  });
});
