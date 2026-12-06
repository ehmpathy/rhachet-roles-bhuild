import { given, then, when } from 'test-fns';

import { asPhoneSlackFrame } from './asPhoneSlackFrame';

describe('asPhoneSlackFrame', () => {
  given('[case1] a hello and a disconnect', () => {
    when('[t0] each is cast', () => {
      then('the type is read, and no event rides', () => {
        expect(asPhoneSlackFrame({ raw: '{"type":"hello"}' })).toEqual({
          type: 'hello',
          envelopeId: null,
          event: null,
        });
        expect(
          asPhoneSlackFrame({
            raw: '{"type":"disconnect","reason":"refresh"}',
          }),
        ).toMatchObject({ type: 'disconnect' });
      });
    });
  });

  given('[case2] an events_api frame of a dm thread reply', () => {
    when('[t0] it is cast', () => {
      then('the envelope id and the event fields are read', () => {
        const frame = asPhoneSlackFrame({
          raw: JSON.stringify({
            type: 'events_api',
            envelope_id: 'env-1',
            payload: {
              event: {
                type: 'message',
                channel: 'D0FAKEBERT1',
                channel_type: 'im',
                user: 'U0FAKEBERT1',
                text: 'nice',
                ts: '1764460900.000200',
                thread_ts: '1764460800.000100',
              },
            },
          }),
        });
        expect(frame).toEqual({
          type: 'events_api',
          envelopeId: 'env-1',
          event: {
            channel: 'D0FAKEBERT1',
            channelType: 'im',
            user: 'U0FAKEBERT1',
            text: 'nice',
            ts: '1764460900.000200',
            threadTs: '1764460800.000100',
            isSkippable: false,
          },
        });
      });
    });
  });

  given('[case3] events that are skippable', () => {
    when('[t0] a bot or a subtype is present', () => {
      then('the event is marked skippable', () => {
        const asRaw = (extra: Record<string, unknown>) =>
          JSON.stringify({
            type: 'events_api',
            envelope_id: 'env-2',
            payload: {
              event: {
                type: 'message',
                channel: 'D0FAKEBERT1',
                text: 'x',
                ts: '1.1',
                ...extra,
              },
            },
          });
        expect(
          asPhoneSlackFrame({ raw: asRaw({ bot_id: 'B0FAKE' }) })?.event
            ?.isSkippable,
        ).toEqual(true);
        expect(
          asPhoneSlackFrame({ raw: asRaw({ subtype: 'message_changed' }) })
            ?.event?.isSkippable,
        ).toEqual(true);
      });
    });
  });

  given('[case4] a frame that is not what we read', () => {
    when('[t0] it is no json, an array, or an event of another type', () => {
      then('no throw: null, or a frame with no event', () => {
        expect(asPhoneSlackFrame({ raw: 'not json' })).toBeNull();
        expect(asPhoneSlackFrame({ raw: '[1]' })).toBeNull();
        expect(asPhoneSlackFrame({ raw: '{"nope":1}' })).toBeNull();
        expect(
          asPhoneSlackFrame({
            raw: '{"type":"events_api","envelope_id":"e","payload":{"event":{"type":"reaction_added"}}}',
          }),
        ).toEqual({ type: 'events_api', envelopeId: 'e', event: null });
      });
    });
  });
});
