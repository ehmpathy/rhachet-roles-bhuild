import { asPhoneSlackSeatOfSignOff } from './asPhoneSlackSeatOfSignOff';

const SEAT = {
  grove: 'bert-laptop',
  tree: 'svc-lessons.beav.feat-book-a-lesson',
  clone: 'mechanic',
};
const SIGN_OFF = `— phone://grove=${SEAT.grove}/tree=${SEAT.tree}/clone=${SEAT.clone}`;

const CASES: {
  description: string;
  given: { text: string };
  expect: { seat: typeof SEAT | null };
}[] = [
  {
    description: 'a post with its sign-off names its seat',
    given: { text: `pr #42 is ready for review\n${SIGN_OFF}` },
    expect: { seat: SEAT },
  },
  {
    description: 'a post of many lines names its seat from the last line',
    given: { text: `line one\nline two\n\n${SIGN_OFF}` },
    expect: { seat: SEAT },
  },
  {
    description: 'a sign-off slack wrapped as a link still names its seat',
    given: {
      text: `pr #42\n— <phone://grove=${SEAT.grove}/tree=${SEAT.tree}/clone=${SEAT.clone}>`,
    },
    expect: { seat: SEAT },
  },
  {
    description: 'a post with no sign-off names no seat',
    given: { text: 'heard by mechanic, in tree svc-lessons' },
    expect: { seat: null },
  },
  {
    description: 'an address in the body, not the last line, names no seat',
    given: { text: `${SIGN_OFF}\nand then more words` },
    expect: { seat: null },
  },
  {
    description: 'a sign-off whose value climbs a path names no seat',
    given: { text: 'hi\n— phone://grove=../etc/tree=x/clone=y' },
    expect: { seat: null },
  },
];

describe('asPhoneSlackSeatOfSignOff', () => {
  CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      const seat = asPhoneSlackSeatOfSignOff(thisCase.given);
      expect(seat ? { ...seat } : null).toEqual(thisCase.expect.seat);
    }),
  );
});
