import { asPhonePullLogLine } from './asPhonePullLogLine';
import { asPhoneSpoolEntryHint } from './asPhoneSpoolEntryHint';

describe('asPhonePullLogLine', () => {
  test('every offered entry taken', () => {
    const line = asPhonePullLogLine({
      grove: 'grove-sandpine',
      offered: 3,
      taken: 3,
    });
    expect(line).toEqual('pull from grove-sandpine: 3 taken');
    expect(line).toMatchSnapshot();
  });

  test('some entries left in place', () => {
    const line = asPhonePullLogLine({
      grove: 'grove-sandpine',
      offered: 3,
      taken: 1,
    });
    expect(line).toEqual(
      'pull from grove-sandpine: 1 taken, 2 unreadable left in place',
    );
    expect(line).toMatchSnapshot();
  });
});

describe('asPhoneSpoolEntryHint', () => {
  test('names the spool path of an entry', () => {
    const hint = asPhoneSpoolEntryHint({
      puller: 'bert-laptop',
      tree: 'svc-lessons.beav.feat-book-a-lesson',
      uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
    });
    expect(hint).toEqual(
      'phone.spool/grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77.json',
    );
    expect(hint).toMatchSnapshot();
  });
});
