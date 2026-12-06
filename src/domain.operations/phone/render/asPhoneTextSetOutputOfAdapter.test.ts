import { given, then, when } from 'test-fns';

import { genPhoneContextOfAdaptersUnused } from '@src/.test/utils/genPhoneContextOfAdaptersUnused';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextSetExitCode } from './asPhoneTextSetExitCode';
import { asPhoneTextSetOutput } from './asPhoneTextSetOutput';

const genEntry = (input: {
  to: string;
  status: PhoneTextRecord['status'];
  reason: string | null;
  exid: string | null;
}) => ({
  path: '/tmp/text.0001.out.json',
  record: new PhoneTextRecord({
    uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
    way: 'out',
    group: null,
    re: null,
    from: 'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic',
    to: input.to,
    what: 'the book-a-lesson pr is ready',
    status: input.status,
    reason: input.reason,
    exid: input.exid,
  }),
});

const TEST_CASES = [
  {
    description: 'a dm slack took',
    entry: genEntry({
      to: 'phone://slack=sandpine/member=bert',
      status: 'DELIVERED',
      reason: null,
      exid: '1764446400.000001',
    }),
    exitCode: 0,
    header: '💧 phone.text set',
    contains: [
      'status: DELIVERED → slack dm to bert',
      'a reply in its thread lands in this pane; answer it with --re 7f3e9a02',
      'the listener that hears it: rhx phone.daemon get',
    ],
    omits: ['carry them in your report'],
  },
  {
    description: 'a channel post slack took',
    entry: genEntry({
      to: 'phone://slack=sandpine/channel=releases',
      status: 'DELIVERED',
      reason: null,
      exid: '1764446400.000002',
    }),
    exitCode: 0,
    header: '💧 phone.text set',
    contains: ['status: DELIVERED → slack post in #releases'],
    omits: ['a reply in its thread', 'carry them in your report'],
  },
  {
    description: 'a channel post slack turned away',
    entry: genEntry({
      to: 'phone://slack=sandpine/channel=releases',
      status: 'REFUSED',
      reason:
        'slack said not_in_channel; fix: invite the app to #releases: /invite @<app>, then send again',
      exid: null,
    }),
    exitCode: 2,
    header:
      '✋ ConstraintError: the text to phone://slack=sandpine/channel=releases was REFUSED',
    contains: [
      'note: the far end does not have these words; carry them in your report',
    ],
    omits: ['a reply in its thread'],
  },
  {
    description: 'a dm that timed out',
    entry: genEntry({
      to: 'phone://slack=sandpine/member=bert',
      status: 'FAULTED',
      reason:
        'slack did not answer in 10 s; it may have it. read the dm before a resend',
      exid: null,
    }),
    exitCode: 1,
    header:
      '💥 MalfunctionError: the text to phone://slack=sandpine/member=bert FAULTED',
    contains: [
      'note: the far end may not have these words; carry them in your report',
    ],
    omits: ['a reply in its thread'],
  },
] as const;

describe('asPhoneTextSetOutput, for a text into slack', () => {
  given('[case1] a text settled in the call', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        const output = asPhoneTextSetOutput(
          {
            entries: [thisCase.entry],
            daemon: 'NONE',
            duplicates: 0,
            group: null,
          },
          genPhoneContextOfAdaptersUnused(),
        );

        then(
          'it names the far end in its own words, and never waits on a daemon',
          () => {
            expect(output).toContain('slack');
            expect(output).not.toContain("receiver's daemon");
            expect(output).toMatchSnapshot();
          },
        );

        then(
          'a dm says where its reply lands; a failed fate says to carry the words',
          () => {
            thisCase.contains.forEach((line) => expect(output).toContain(line));
            thisCase.omits.forEach((line) =>
              expect(output).not.toContain(line),
            );
          },
        );

        then(
          'a failed fate leads with its qualified error header, as every phone refusal does',
          () => {
            expect(output.split('\n')[2]).toEqual(thisCase.header);
          },
        );

        then('the exit code reads its fate', () => {
          expect(asPhoneTextSetExitCode({ entries: [thisCase.entry] })).toEqual(
            thisCase.exitCode,
          );
        });
      }),
    );
  });
});
