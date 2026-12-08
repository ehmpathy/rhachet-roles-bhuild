import { BadRequestError, MalfunctionError } from 'helpful-errors';
import { asIsoTimeStamp } from 'iso-time';
import { getError, given, then, when } from 'test-fns';

import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import { getOnePhoneStallCause } from './getOnePhoneStallCause';
import type { PhoneDaemonContext } from './PhoneDaemonContext';

const TREE_DIR = '/git/sandpine/_worktrees/svc-lessons.beav.feat-book-a-lesson';
const INSTALL = {
  version: '1.54.2',
  installedAt: asIsoTimeStamp('2026-11-29T09:00:00.000Z'),
};
const FOREMAN: PhoneTreeClone = {
  serial: '4c1e8b27-9a0f-4d2e-8b31-6f7a0c5d2e19',
  slug: 'foreman',
  reachState: 'LIVE',
  spawnedAt: asIsoTimeStamp('2026-11-28T09:00:00.000Z'),
};

/**
 * .what = a daemon context whose roster read answers as the case says; each log line is kept
 * .note = a fake injected via the context, never a mock: the roster is the boundary under test
 */
const asContext = (input: {
  roster: () => Promise<PhoneTreeClone[]>;
  log: string[];
  install?: () => Promise<typeof INSTALL | null>;
}): PhoneDaemonContext => ({
  gitRoot: '/git',
  forestDir: '/git/.git.forest',
  groveSelf: 'bert-laptop',
  sdkGrove: {
    call: async () => {
      throw new MalfunctionError('this grove must not be called');
    },
  },
  sdkClone: {
    getAllClones: input.roster,
    say: async () => {
      throw new MalfunctionError('no say in a cause read');
    },
    getOneInstall: input.install ?? (async () => INSTALL),
  },
  // .note = deliberate mutation: the test reads the lines the read logged
  log: (line) => input.log.push(line),
});

describe('getOnePhoneStallCause', () => {
  given('[case1] a modal, which no host age explains', () => {
    when('[t0] its cause is read', () => {
      then('it names no cause, and reads no roster', async () => {
        // .note = deliberate mutation: counts the roster reads the fake answers
        const reads: string[] = [];
        const cause = await getOnePhoneStallCause(
          {
            withheld: 'modal-holds-focus',
            treeDir: TREE_DIR,
            clone: 'foreman',
          },
          asContext({
            roster: async () => {
              reads.push('roster');
              return [FOREMAN];
            },
            log: [],
          }),
        );
        expect(cause).toEqual(null);
        expect(reads).toEqual([]);
      });
    });
  });

  given('[case2] a dirty box on a seat spawned before its install', () => {
    when('[t0] its cause is read', () => {
      then('it names a stale host, with the version', async () => {
        const cause = await getOnePhoneStallCause(
          {
            withheld: 'input-region-dirty',
            treeDir: TREE_DIR,
            clone: 'foreman',
          },
          asContext({ roster: async () => [FOREMAN], log: [] }),
        );
        expect(cause).toEqual({ kind: 'stale', version: '1.54.2' });
      });
    });
  });

  given('[case3] a dirty box whose roster read fails (vision §4)', () => {
    when('[t0] its cause is read', () => {
      then(
        'it names the cause unread, and logs why the roster failed',
        async () => {
          const log: string[] = [];
          const cause = await getOnePhoneStallCause(
            {
              withheld: 'input-region-dirty',
              treeDir: TREE_DIR,
              clone: 'foreman',
            },
            asContext({
              roster: async () => {
                throw new MalfunctionError('rhachet clone list exited 1');
              },
              log,
            }),
          );
          expect(cause).toEqual({
            kind: 'unread',
            why: 'rhachet clone list failed',
          });
          expect(log).toHaveLength(1);
          expect(log[0]).toContain('stall cause unread');
          expect(log[0]).toContain('rhachet clone list exited 1');
        },
      );
    });
  });

  given(
    '[case4] a dirty box whose roster read throws aught but a malfunction',
    () => {
      when('[t0] its cause is read', () => {
        then('it halts loud, never reads it as unread', async () => {
          const error = await getError(
            getOnePhoneStallCause(
              {
                withheld: 'input-region-dirty',
                treeDir: TREE_DIR,
                clone: 'foreman',
              },
              asContext({
                roster: async () => {
                  throw new BadRequestError('a defect upstream');
                },
                log: [],
              }),
            ),
          );
          expect(error).toBeInstanceOf(BadRequestError);
        });
      });
    },
  );

  given('[case5] a dirty box whose install read fails', () => {
    when('[t0] its cause is read', () => {
      then(
        'it names the cause unread, and logs why the install failed; it never throws, so the clock survives',
        async () => {
          const log: string[] = [];
          const cause = await getOnePhoneStallCause(
            {
              withheld: 'input-region-dirty',
              treeDir: TREE_DIR,
              clone: 'foreman',
            },
            asContext({
              roster: async () => [FOREMAN],
              install: async () => {
                throw new MalfunctionError(
                  "could not read the tree's rhachet install",
                );
              },
              log,
            }),
          );
          expect(cause).toEqual({
            kind: 'unread',
            why: "the seat tree's rhachet install read failed",
          });
          expect(log).toHaveLength(1);
          expect(log[0]).toContain("could not read the tree's rhachet install");
        },
      );
    });
  });
});
