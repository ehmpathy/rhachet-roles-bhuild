import { given, then, when } from 'test-fns';

import { asPhoneInboundTextOfSlackEvent } from './asPhoneInboundTextOfSlackEvent';

describe('asPhoneInboundTextOfSlackEvent', () => {
  given('[case1] a dm reply from bert, with slack-escaped markup', () => {
    when('[t0] it is cast', () => {
      const got = asPhoneInboundTextOfSlackEvent({
        event: {
          user: 'U0FAKE0001',
          text: 'six surfers &amp; two boards &lt;3',
          ts: '1764460900.000200',
        },
        reach: 'phone://slack=sandpine',
        thread: {
          exid: '1764460800.000100',
          home: {
            grove: 'bert-laptop',
            tree: 'svc-lessons',
            clone: 'mechanic',
          },
        },
      });

      then(
        'it names the adapter, reach, thread, home, writer, and its own id',
        () => {
          expect(got).toMatchObject({
            adapter: 'slack',
            reach: 'phone://slack=sandpine',
            thread: { exid: '1764460800.000100' },
            home: {
              grove: 'bert-laptop',
              tree: 'svc-lessons',
              clone: 'mechanic',
            },
            writer: { exid: 'U0FAKE0001' },
            exid: '1764460900.000200',
          });
        },
      );

      then('the body is the words the human typed, unescaped', () => {
        expect(got.what).toEqual('six surfers & two boards <3');
      });
    });
  });
});
