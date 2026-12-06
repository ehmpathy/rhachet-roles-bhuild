import { MalfunctionError } from 'helpful-errors';
import { given, then, useThen, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';
import { genPhoneKeyrackFake } from '@src/.test/utils/genPhoneKeyrackFake';

import { PHONE_SLACK_KEYS } from '../adapters/slack/PHONE_SLACK_KEYS';
import { asPhoneTargetOfAdapterFromInput } from '../address/asPhoneTargetOfAdapterFromInput';
import { getAllPhoneCredentialsOfSend } from '../text/getAllPhoneCredentialsOfSend';
import { asPhoneAuthReachOfRoot } from './asPhoneAuthReachOfRoot';
import { getAllPhoneCredentialsOfAddress } from './getAllPhoneCredentialsOfAddress';

const BERT = 'phone://slack=sandpine/member=bert';

// fakes of the real shapes, never live values
const TOKEN = 'fake-slack-bot-token-test';
const MEMBER_ID = 'U0FAKE0001';

describe('getAllPhoneCredentialsOfAddress', () => {
  given('[case1] keys set where the grant sets them', () => {
    when('[t0] the grant sets the root key and the contact key', () => {
      const result = useThen(
        'the send finds each by the same reach',
        async () => {
          const base = genPhoneContextOfAdaptersUnused();
          const adapter = base.adapters.slack;
          if (adapter?.kind !== 'app')
            throw new MalfunctionError('slack must be an app adapter');
          const address = asPhoneTargetOfAdapterFromInput(
            { raw: BERT },
            base,
          ).address;
          // the grant names the root's reach through the one builder, and the contact's by canonical
          const keyrack = genPhoneKeyrackFake({
            keys: [
              {
                key: PHONE_SLACK_KEYS.token,
                reach: asPhoneAuthReachOfRoot({
                  adapter: adapter.name,
                  root: address.root,
                }),
                secret: TOKEN,
                vault: 'os.secure',
              },
              {
                key: PHONE_SLACK_KEYS.member,
                reach: address.canonical,
                secret: MEMBER_ID,
                vault: 'os.secure',
              },
            ],
          });
          const context = { ...base, keyrackGet: keyrack.keyrackGet };
          const assembled = await getAllPhoneCredentialsOfAddress(
            { adapter, address },
            context,
          );
          const sent = await getAllPhoneCredentialsOfSend(
            { adapter, address, clone: 'mechanic' },
            context,
          );
          return { assembled, sent };
        },
      );

      then('every key is found, and the credentials carry each secret', () => {
        expect(result.assembled.keysOfAuth.every((one) => one.found)).toEqual(
          true,
        );
        expect(
          result.assembled.keysOfContact.every((one) => one.found),
        ).toEqual(true);
        expect(result.assembled.credentials.map((one) => one.secret)).toEqual([
          TOKEN,
          MEMBER_ID,
        ]);
      });

      then(
        'the app token is never asked: a reach with only the bot token still sends',
        () => {
          expect(
            Array.from(result.assembled.keysOfAuth, (one) => one.key),
          ).not.toContain(PHONE_SLACK_KEYS.app);
        },
      );

      then('the send reads the same credentials the grant read', () => {
        expect(result.sent.credentials).toEqual(result.assembled.credentials);
      });
    });
  });
});
