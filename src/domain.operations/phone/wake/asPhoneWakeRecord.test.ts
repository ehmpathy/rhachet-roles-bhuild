import { given, then, when } from 'test-fns';

import { asPhoneTextSaid } from '../render/asPhoneTextSaid';
import { asPhoneWakeOfRecord } from './asPhoneWakeOfRecord';
import { asPhoneWakeRecord } from './asPhoneWakeRecord';
import { asPhoneWakeSaid } from './asPhoneWakeSaid';

const POST = {
  slug: 'swell-alert',
  saidAt: 'said-at-key',
  author: 'bert | the front desk',
};

describe('asPhoneWakeRecord', () => {
  given('[case1] a post for a seat', () => {
    when('[t0] the wake is cast', () => {
      const record = asPhoneWakeRecord({
        uuid: '7f3e9a02-0000-4000-8000-000000000000',
        grove: 'bert-laptop',
        tree: 'svc-lessons.beav.feat-book-a-lesson',
        seat: 'director',
        post: POST,
      });
      then(
        'it is a QUEUED in-copy from the board, in the seat own tree',
        () => {
          expect(record.uuid).toEqual('7f3e9a02-0000-4000-8000-000000000000');
          expect(record.way).toEqual('in');
          expect(record.status).toEqual('QUEUED');
          expect(record.from).toEqual(
            'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=bulletin',
          );
          expect(record.to).toEqual(
            'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=director',
          );
        },
      );
      then('it reads back as the same post, author pipes kept', () => {
        expect(asPhoneWakeOfRecord({ record })).toEqual(POST);
      });
      then('the daemon says one line that names the post and the read', () => {
        expect(asPhoneTextSaid({ record })).toEqual(
          asPhoneWakeSaid({ post: POST }),
        );
        expect(asPhoneTextSaid({ record })).toContain('swell-alert');
        expect(asPhoneTextSaid({ record })).toContain('it shows above');
        expect(asPhoneTextSaid({ record })).toContain(
          'if not, read it with `rhx bulletin get` (absent there = retired)',
        );
      });
    });
  });

  given('[case2] a text that is no wake', () => {
    when('[t0] a peer text from a seat named in its words', () => {
      then('it is not read as a wake', () => {
        expect(
          asPhoneWakeOfRecord({
            record: {
              from: 'phone://grove=g/tree=t/clone=mechanic',
              what: 'bulletin.wake|x|y|z',
            },
          }),
        ).toEqual(null);
      });
    });
    when('[t1] a text from the board clone with other words', () => {
      then('it is not read as a wake', () => {
        expect(
          asPhoneWakeOfRecord({
            record: {
              from: 'phone://grove=g/tree=t/clone=bulletin',
              what: 'hello',
            },
          }),
        ).toEqual(null);
      });
    });
  });
});
