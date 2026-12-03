/**
 * .what = clamps `collaborator.peer.check`, the collaborator's onBoot notice for an
 *         absent goal store
 *
 * .why  = the collaborator's track-every-ask cue makes an ask held only in context
 *         a blocker, and names bhrain/achiever's goal store as its home. a
 *         collaborator booted with no store must learn so at boot. the shared check
 *         is clamped in full by `pioneer.peer.check`; this suite proves the
 *         collaborator's wrapper names its role and its hook names its peer
 *
 * .how  = hermetic: the real skill in a temp repo dir (rule.require.hermetic-tests)
 */
import { spawnSync } from 'child_process';
import { mkdirSync } from 'fs';
import { join } from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

import { asPeerCheckHook } from '../../.shared/asPeerCheckHook';
import { getPeerDefaultsOfWrapper } from '../../.test/getPeerDefaultsOfWrapper';
import { tempDirs } from '../../.test/tempDirs';
import {
  PEERS_OF_COLLABORATOR,
  ROLE_COLLABORATOR,
} from '../getCollaboratorRole';

const PATH_CHECK = join(__dirname, 'collaborator.peer.check.sh');

/** the args rhachet hands the skill: its dispatch triple, then the peers */
const ARGS_OF_HOOK = [
  '--repo',
  'bhuild',
  '--role',
  'collaborator',
  '--skill',
  'collaborator.peer.check',
  ...PEERS_OF_COLLABORATOR.flatMap((peer) => ['--peer', peer]),
];

/**
 * .what = run the check from a temp repo root
 * .why  = `via: 'boot'` passes the args the onBoot hook does; `via: 'hand'`
 *         passes only `extra`, as a human who types `rhx collaborator.peer.check`
 */
const runCheck = (input: {
  cwd: string;
  via: 'boot' | 'hand';
  extra: string[];
}): { status: number | null; stdout: string; stderr: string } => {
  const result = spawnSync(
    'bash',
    [PATH_CHECK, ...(input.via === 'boot' ? ARGS_OF_HOOK : []), ...input.extra],
    { cwd: input.cwd, encoding: 'utf8' },
  );
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  };
};

describe('collaborator.peer.check', () => {
  afterAll(() => {
    tempDirs.delAll();
  });

  given('[case1] the collaborator role that wires the check onBoot', () => {
    when('[t0] its onBoot hook is read', () => {
      then('the declared peer is the goal store', () => {
        expect(PEERS_OF_COLLABORATOR).toEqual(['bhrain/achiever']);
      });

      then('the hook is the peer check built from that declaration', () => {
        expect(ROLE_COLLABORATOR.hooks?.onBrain?.onBoot).toEqual([
          asPeerCheckHook({
            role: 'collaborator',
            peers: PEERS_OF_COLLABORATOR,
          }),
        ]);
        expect(
          asPeerCheckHook({
            role: 'collaborator',
            peers: PEERS_OF_COLLABORATOR,
          }),
        ).toMatchInlineSnapshot(`
          {
            "command": "./node_modules/.bin/rhachet run --repo bhuild --role collaborator --skill collaborator.peer.check --peer bhrain/achiever",
            "timeout": "PT10S",
          }
        `);
      });

      then('the wrapper defaults to the same declared peers', () => {
        expect(getPeerDefaultsOfWrapper({ path: PATH_CHECK })).toEqual([
          ...PEERS_OF_COLLABORATOR,
        ]);
      });
    });
  });

  given('[case2] a repo where bhrain/achiever is not linked', () => {
    when('[t0] the check runs at boot', () => {
      const run = useBeforeAll(async () =>
        runCheck({
          cwd: tempDirs.genOne({ slug: 'collaborator-peer-absent' }),
          via: 'boot',
          extra: [],
        }),
      );

      then('it exits 0 and names the store and the fix', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain(
          '🟡 collaborator composes bhrain/achiever',
        );
        expect(run.stdout).toContain('rhx init --roles +achiever');
        expect(run.stdout).toContain(
          'rhx enroll claude --roles +collaborator,+achiever',
        );
        expect(run.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case3] a repo where bhrain/achiever is linked', () => {
    when('[t0] the check runs at boot', () => {
      const run = useBeforeAll(async () => {
        const repo = tempDirs.genOne({ slug: 'collaborator-peer-linked' });
        mkdirSync(join(repo, '.agent', 'repo=bhrain', 'role=achiever'), {
          recursive: true,
        });
        return runCheck({ cwd: repo, via: 'boot', extra: [] });
      });

      then('the check itself says naught', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toEqual('');
        expect(run.stderr).toEqual('');
      });
    });
  });

  given('[case4] a human who runs the check by hand, with no args', () => {
    when(
      '[t0] `rhx collaborator.peer.check` runs bare, achiever not linked',
      () => {
        const run = useBeforeAll(async () =>
          runCheck({
            cwd: tempDirs.genOne({ slug: 'collaborator-peer-bare' }),
            via: 'hand',
            extra: [],
          }),
        );

        then('it checks the collaborator own peers, never refuses', () => {
          expect(run.status).toEqual(0);
          expect(run.stderr).toEqual('');
          expect(run.stdout).toContain(
            '🟡 collaborator composes bhrain/achiever',
          );
        });
      },
    );

    when('[t1] `rhx collaborator.peer.check --help` runs', () => {
      const run = useBeforeAll(async () =>
        runCheck({
          cwd: tempDirs.genOne({ slug: 'collaborator-peer-help' }),
          via: 'hand',
          extra: ['--help'],
        }),
      );

      then(
        'its example and default name the collaborator peer, not another role',
        () => {
          expect(run.status).toEqual(0);
          expect(run.stdout).toContain('e.g. bhrain/achiever');
          expect(run.stdout).toContain(
            "default: the role's own declared peers (bhrain/achiever)",
          );
          expect(run.stdout).not.toContain('navigator');
          expect(run.stdout).toMatchSnapshot();
        },
      );
    });
  });
});
