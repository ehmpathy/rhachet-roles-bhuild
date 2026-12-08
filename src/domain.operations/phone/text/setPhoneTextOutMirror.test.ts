import { given, then, useThen, when } from 'test-fns';

import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { setPhoneTextOutMirror } from './setPhoneTextOutMirror';

const TREE = 'svc-lessons.beav.feat-book-a-lesson';

describe('setPhoneTextOutMirror', () => {
  given('[case1] a stalled in copy whose sender sits on another grove', () => {
    when('[t0] its mark is mirrored', () => {
      const result = useThen('the grove set carries the mark', async () => {
        const calls: unknown[] = [];
        const log: string[] = [];
        const record = new PhoneTextRecord({
          uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'in',
          group: null,
          re: null,
          from: 'phone://grove=bert-laptop/tree=notebook/clone=director',
          to: `phone://grove=grove-sandpine-v20260901/tree=${TREE}/clone=foreman`,
          what: 'text me when green',
          status: 'QUEUED',
          reason: 'withheld 10m+: peer input box reads as typed text',
          stalled: true,
        });
        await setPhoneTextOutMirror(
          { record, treeDir: `/tmp/sandpine/_worktrees/${TREE}` },
          {
            gitRoot: '/tmp/sandpine',
            groveSelf: 'grove-sandpine-v20260901',
            // .note = deliberate mutation: the test reads each grove call made
            sdkGrove: {
              call: async (call) => {
                calls.push(call);
                return { stdout: '', stderr: '', exitCode: 0 };
              },
            },
            log: (line) => log.push(line),
          },
        );
        return { calls, log };
      });

      then('one grove set is made, to the sender grove and seat', () => {
        expect(result.calls).toHaveLength(1);
        expect(result.calls[0]).toMatchObject({
          grove: 'bert-laptop',
          tree: 'notebook',
          verb: 'set',
        });
      });

      then('its payload carries the stall mark and reason', () => {
        expect(result.calls[0]).toMatchObject({
          payload: {
            clone: 'director',
            status: 'QUEUED',
            reason: 'withheld 10m+: peer input box reads as typed text',
            stalled: true,
          },
        });
        expect(result.log).toEqual([]);
      });
    });
  });
});
