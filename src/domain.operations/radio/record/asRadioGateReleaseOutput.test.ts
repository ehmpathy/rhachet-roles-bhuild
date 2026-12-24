import { given, then, when } from 'test-fns';

import { RadioChannel } from '@src/domain.objects/RadioChannel';
import { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';
import { RadioTaskRecordStatus } from '@src/domain.objects/RadioTaskRecordStatus';
import { RadioTaskRepo } from '@src/domain.objects/RadioTaskRepo';

import { asRadioGateReleaseOutput } from './asRadioGateReleaseOutput';

const genRecord = (input: {
  key: string;
  title: string;
  repo: RadioTaskRepo;
  reason: string;
  auth?: string;
}): RadioTaskRecord =>
  new RadioTaskRecord({
    key: input.key,
    kind: 'create',
    repo: input.repo,
    via: RadioChannel.GH_ISSUES,
    auth: input.auth ?? null,
    idem: null,
    title: input.title,
    description: 'details',
    exid: null,
    status: null,
    recordStatus: RadioTaskRecordStatus.QUEUED,
    reason: input.reason,
    heldSeq: 1,
    deliveredExid: null,
  });

const recordAtGate = genRecord({
  key: '6d680f1e7a1204c1',
  title: 'fix(husky): stage the lockfile check before lint',
  repo: new RadioTaskRepo({
    owner: 'ehmpathy',
    name: 'declapract-typescript-ehmpathy',
  }),
  reason: 'radio.uses:blocked — global',
});

const recordSetAside = genRecord({
  key: '98caa36a47a037c0',
  title: 'fix(keyrack): unlock reads the org from the slug',
  repo: new RadioTaskRepo({ owner: 'ehmpathy', name: 'rhachet' }),
  reason: 'upstream:auth',
});

describe('asRadioGateReleaseOutput', () => {
  given('[case1] no task is queued', () => {
    when('[t0] the verdict renders', () => {
      const verdict = asRadioGateReleaseOutput({ queued: [] });

      then('it passes, and says naught is undelivered', () => {
        expect(verdict.isBlocked).toEqual(false);
        expect(verdict.stdout).toEqual(
          '🦫 radio queue drained: naught undelivered',
        );
        expect(verdict.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case2] one task is queued, behind a shut gate', () => {
    when('[t0] the verdict renders', () => {
      const verdict = asRadioGateReleaseOutput({
        queued: [
          { record: recordAtGate, lift: 'rhx radio.uses --global allow' },
        ],
      });

      then(
        'it refuses, names the task, its cause, its lift, and the fixes',
        () => {
          expect(verdict.isBlocked).toEqual(true);
          expect(verdict.stdout).toContain(
            'release blocked: 1 radio task undelivered',
          );
          expect(verdict.stdout).toContain(
            '6d680f1e7a1204c1 fix(husky): stage the lockfile check before lint → ehmpathy/declapract-typescript-ehmpathy',
          );
          expect(verdict.stdout).toContain(
            'waits: held at gate (radio.uses:blocked — global)',
          );
          expect(verdict.stdout).toContain(
            'lift it (human): rhx radio.uses --global allow',
          );
          expect(verdict.stdout).toContain('rhx radio.task.queue drain');
          expect(verdict.stdout).toMatchSnapshot();
        },
      );
    });
  });

  given('[case3] two tasks are queued, for two causes', () => {
    when('[t0] the verdict renders', () => {
      const verdict = asRadioGateReleaseOutput({
        queued: [
          { record: recordAtGate, lift: 'rhx radio.uses --global allow' },
          { record: recordSetAside, lift: null },
        ],
      });

      then(
        'each task names its own cause, under one count and one fix list',
        () => {
          expect(verdict.isBlocked).toEqual(true);
          expect(verdict.stdout).toContain(
            'release blocked: 2 radio tasks undelivered',
          );
          expect(verdict.stdout).toContain(
            'waits: held at gate (radio.uses:blocked — global)',
          );
          expect(verdict.stdout).toContain('waits: set aside (upstream:auth)');
          expect(
            verdict.stdout.match(/fix, pick one per record/g),
          ).toHaveLength(1);
          expect(verdict.stdout).toMatchSnapshot();
        },
      );
    });
  });

  given('[case4] two tasks queued on one rate-limit halt', () => {
    when('[t0] the verdict renders', () => {
      const verdict = asRadioGateReleaseOutput({
        queued: [
          {
            record: genRecord({
              key: 'a1a1a1a1a1a1a1a1',
              title: 'fix(husky): stage the lockfile check before lint',
              repo: new RadioTaskRepo({ owner: 'ehmpathy', name: 'rhachet' }),
              reason: 'upstream:rate-limit',
            }),
            lift: null,
          },
          {
            record: genRecord({
              key: 'b2b2b2b2b2b2b2b2',
              title: 'fix(keyrack): unlock reads the org from the slug',
              repo: new RadioTaskRepo({ owner: 'ehmpathy', name: 'rhachet' }),
              reason: 'upstream:rate-limit',
            }),
            lift: null,
          },
        ],
      });

      then('the first waits halted; the second waits behind the halt', () => {
        expect(verdict.isBlocked).toEqual(true);
        expect(verdict.stdout).toContain('waits: halted (upstream:rate-limit)');
        expect(verdict.stdout).toContain(
          'waits: behind the halt (upstream:rate-limit): unsent, still in line',
        );
        expect(verdict.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case5] a task queued behind an earlier update to its issue', () => {
    when('[t0] the verdict renders', () => {
      const verdict = asRadioGateReleaseOutput({
        queued: [
          {
            record: genRecord({
              key: 'a1a1a1a1a1a1a1a1',
              title: 'fix(keyrack): unlock reads the org from the slug',
              repo: new RadioTaskRepo({ owner: 'ehmpathy', name: 'rhachet' }),
              reason: 'upstream:access',
            }),
            lift: null,
          },
          {
            record: genRecord({
              key: 'b2b2b2b2b2b2b2b2',
              title: 'fix(keyrack): unlock reads the org from the slug, v2',
              repo: new RadioTaskRepo({ owner: 'ehmpathy', name: 'rhachet' }),
              reason: 'behind:a1a1a1a1a1a1a1a1 (same issue #599)',
            }),
            lift: null,
          },
        ],
      });

      then('the second waits behind the first, and points to its fix', () => {
        expect(verdict.isBlocked).toEqual(true);
        expect(verdict.stdout).toContain('waits: set aside (upstream:access)');
        expect(verdict.stdout).toContain(
          'waits: behind a1a1a1a1a1a1a1a1 (same issue #599)',
        );
        expect(verdict.stdout).toContain('fix a1a1a1a1a1a1a1a1 above');
        expect(verdict.stdout).toMatchSnapshot();
      });
    });
  });

  given(
    '[case6] a task queued behind an update that has since left the queue',
    () => {
      when('[t0] the verdict renders', () => {
        const verdict = asRadioGateReleaseOutput({
          queued: [
            {
              record: genRecord({
                key: 'b2b2b2b2b2b2b2b2',
                title: 'fix(keyrack): unlock reads the org from the slug, v2',
                repo: new RadioTaskRepo({ owner: 'ehmpathy', name: 'rhachet' }),
                reason: 'behind:a1a1a1a1a1a1a1a1 (same issue #599)',
              }),
              lift: null,
            },
          ],
        });

        then(
          'the wait is stale: it says not reached, and that a drain re-checks it',
          () => {
            expect(verdict.isBlocked).toEqual(true);
            expect(verdict.stdout).toContain('waits: not reached (was behind');
            expect(verdict.stdout).toContain('re-checked on next drain');
            expect(verdict.stdout).toMatchSnapshot();
          },
        );
      });
    },
  );

  given('[case7] a task already on as-human that the auth refused', () => {
    when('[t0] the verdict renders', () => {
      const verdict = asRadioGateReleaseOutput({
        queued: [
          {
            record: genRecord({
              key: 'c3c3c3c3c3c3c3c3',
              title: 'fix(keyrack): unlock reads the org from the slug',
              repo: new RadioTaskRepo({ owner: 'ehmpathy', name: 'rhachet' }),
              reason: 'upstream:auth',
              auth: 'as-human',
            }),
            lift: null,
          },
        ],
      });

      then(
        'the record names its own fix, the gh login, not a repeat of the amend that failed',
        () => {
          expect(verdict.isBlocked).toEqual(true);
          expect(verdict.stdout).toContain(
            'check the gh login on this host: gh auth status',
          );
          expect(verdict.stdout).toMatchSnapshot();
        },
      );
    });
  });

  given('[case8] a fresh task at a gate that is open', () => {
    when('[t0] the verdict renders, with no lift to name', () => {
      const verdict = asRadioGateReleaseOutput({
        queued: [
          {
            record: genRecord({
              key: 'd4d4d4d4d4d4d4d4',
              title: 'wetsuit sizes',
              repo: new RadioTaskRepo({
                owner: 'sandpine',
                name: 'svc-rentals',
              }),
              reason: '',
            }),
            lift: null,
          },
        ],
      });

      then('it blocks, and asks no human for a lift that is not owed', () => {
        expect(verdict.isBlocked).toEqual(true);
        expect(verdict.stdout).toContain('wetsuit sizes');
        expect(verdict.stdout).not.toContain('lift it (human)');
        expect(verdict.stdout).toMatchSnapshot();
      });
    });
  });
});
