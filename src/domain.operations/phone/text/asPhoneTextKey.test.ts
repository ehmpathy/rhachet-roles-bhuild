import { given, then, when } from 'test-fns';

import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextKey } from './asPhoneTextKey';

describe('asPhoneTextKey', () => {
  given('[case1] a text and its in copy', () => {
    when('[t0] each is keyed', () => {
      then(
        'the key is the way and the full uuid, so the two never share it',
        () => {
          const record = new PhoneTextRecord({
            uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
            way: 'out',
            group: null,
            re: null,
            from: 'phone://grove=bert-laptop/tree=notebook/clone=director',
            to: 'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic',
            what: 'wax the longboards before the lesson',
            status: 'QUEUED',
            reason: null,
          });
          const copy = new PhoneTextRecord({ ...record, way: 'in' });
          expect(asPhoneTextKey({ record })).toEqual(
            'out 7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          );
          expect(asPhoneTextKey({ record: copy })).not.toEqual(
            asPhoneTextKey({ record }),
          );
        },
      );
    });
  });
});
