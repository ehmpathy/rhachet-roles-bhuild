import { asPhoneSpoolEntryHint } from './asPhoneSpoolEntryHint';

describe('asPhoneSpoolEntryHint', () => {
  test('names the entry under the grove spool, by puller and tree', () => {
    expect(
      asPhoneSpoolEntryHint({
        puller: 'pop-os',
        tree: 'notebook',
        uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
      }),
    ).toEqual(
      'phone.spool/grove=pop-os/tree=notebook/7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05.json',
    );
  });
});
