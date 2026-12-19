import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { genSdkPhoneGrove } from '@src/access/sdks/sdkPhoneGrove';
import type { RhachetCloneSayRaw } from '@src/access/sdks/sdkRhachetClone';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneContext } from '../PhoneContext';
import type { PhoneDaemonContext } from './PhoneDaemonContext';
import { setPhoneDeliveriesOfTree } from './setPhoneDeliveriesOfTree';
import { type PhonePullAcks, setPhonePullsOfTree } from './setPhonePullsOfTree';

const LAPTOP = 'pop-os';
const GROVE_A = 'grove-sandpine-v20260901';
const GROVE_B = 'grove-sandpine-v20261119';
const TREE = 'notebook.direction.sandpine-ktlo';
const TREE_CREW = 'svc-lessons.beav.feat-book-a-lesson';
const SERIAL_DIRECTOR = '4c1e8b27-9a0f-4d2e-8b31-6f7a0c5d2e19';

type GroveCall = Parameters<PhoneContext['sdkGrove']['call']>[0];

/**
 * .what = a laptop tree with one seat, a forest that names two groves, a spool per grove, and a
 *         stub ssh that runs the pull's remote shell against that grove's spool
 * .why = the pull is plain shell over ssh; a stub ssh runs it here, so the spool, the acks, and
 *        the `.puller` marker are real files, with no second machine. grove B may be down
 */
const genScene = async (input: { slug: string; isGroveBDown: boolean }) => {
  const root = genTempDir({ slug: input.slug });

  // the laptop tree, where the director seat sits
  const gitRoot = join(root, 'git');
  const treeDir = join(gitRoot, 'sandpine', '_worktrees', TREE);
  await fs.mkdir(treeDir, { recursive: true });
  await fs.writeFile(join(treeDir, '.git'), 'gitdir: elsewhere\n');

  // the forest: both groves, each by its own alias
  const forestDir = join(root, 'forest');
  await fs.mkdir(join(forestDir, 'groves'), { recursive: true });
  for (const [grove, alias] of [
    [GROVE_A, 'alias-a'],
    [GROVE_B, 'alias-b'],
  ] as const)
    await fs.writeFile(
      join(forestDir, 'groves', `${grove}.json`),
      JSON.stringify({ name: grove, sshAlias: alias }),
    );

  // one spool per grove, as each grove keeps its own
  const spoolOf = {
    [GROVE_A]: join(root, 'spool-a'),
    [GROVE_B]: join(root, 'spool-b'),
  };

  // the stub ssh: skip the options, pick the grove's spool by alias, run the last arg
  const sshBin = join(root, 'ssh');
  await fs.writeFile(
    sshBin,
    [
      '#!/usr/bin/env bash',
      'while [ "$1" = "-o" ]; do shift 2; done',
      'alias="$1"; shift',
      'case "$alias" in',
      `  alias-a) export PHONE_SPOOL_DIR='${spoolOf[GROVE_A]}' ;;`,
      input.isGroveBDown
        ? `  alias-b) echo "ssh: connect to host ${GROVE_B} port 22: Connection timed out" >&2; exit 255 ;;`
        : `  alias-b) export PHONE_SPOOL_DIR='${spoolOf[GROVE_B]}' ;;`,
      'esac',
      'exec bash -c "$1"',
      '',
    ].join('\n'),
  );
  await fs.chmod(sshBin, 0o755);

  // the grove link: the real pull; the mirror leg is recorded, since it pushes to a far inbox
  const calls: GroveCall[] = [];
  const said: string[] = [];
  const logs: string[] = [];
  const sdkGroveReal = genSdkPhoneGrove({ sshBin, forestDir });
  const context: PhoneDaemonContext = {
    gitRoot,
    forestDir,
    spoolDir: join(root, 'spool-laptop'),
    groveSelf: LAPTOP,
    sdkClone: {
      getAllClones: async () => [
        { serial: SERIAL_DIRECTOR, slug: 'director', reachState: 'LIVE' },
      ],
      say: async (call): Promise<RhachetCloneSayRaw> => {
        said.push(call.what);
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            delivered: true,
            verdict: 'released',
            serial: SERIAL_DIRECTOR,
          }),
          stderr: '',
        };
      },
    },
    sdkGrove: {
      pull: sdkGroveReal.pull,
      call: async (call) => {
        calls.push(call);
        return { outcome: 'SET' };
      },
    },
    log: (line) => logs.push(line),
  };
  return { treeDir, spoolOf, context, calls, said, logs };
};

/**
 * .what = a text a crew on a grove spooled for a seat on the laptop
 */
const genRecord = (input: {
  uuid: string;
  grove: string;
  to: string;
  what: string;
}) =>
  new PhoneTextRecord({
    uuid: input.uuid,
    way: 'in',
    group: null,
    re: null,
    from: `phone://grove=${input.grove}/tree=${TREE_CREW}/clone=mechanic`,
    to: `phone://grove=${LAPTOP}/tree=${TREE}/clone=${input.to}`,
    what: input.what,
    status: 'QUEUED',
    reason: null,
  });

const spool = async (input: {
  spoolDir: string;
  record: PhoneTextRecord;
}): Promise<string> =>
  (
    await daoPhoneSpool.gen({
      spoolDir: input.spoolDir,
      grove: LAPTOP,
      tree: TREE,
      record: input.record,
    })
  ).path;

const getSpooled = (input: { spoolDir: string }): Promise<string[]> =>
  fs
    .readdir(join(input.spoolDir, `grove=${LAPTOP}`, `tree=${TREE}`))
    // the tree's marker sits beside its entries; only the entries are the spool
    .then((names) => names.filter((name) => name.endsWith('.json')))
    .catch((error: NodeJS.ErrnoException): string[] => {
      // only an absent dir reads as an empty spool; any other fs fault fails the test loud
      if (error.code !== 'ENOENT') throw error;
      return [];
    });

const UUID_1 = '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77';
const UUID_2 = '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d';
const UUID_3 = '9c8b7a6d-5e4f-4321-8abc-def012345678';

describe('setPhonePullsOfTree', () => {
  given(
    '[case1] a crew on a grove spooled a text for the laptop director (E1, E12)',
    () => {
      when('[t0] the laptop daemon pulls, then says, then pulls again', () => {
        const result = useThen('the text crosses and is acked', async () => {
          const scene = await genScene({
            slug: 'phone-pull-c1',
            isGroveBDown: false,
          });
          await spool({
            spoolDir: scene.spoolOf[GROVE_A],
            record: genRecord({
              uuid: UUID_1,
              grove: GROVE_A,
              to: 'director',
              what: 'pr is green',
            }),
          });
          const pull1 = await setPhonePullsOfTree(
            { treeDir: scene.treeDir, treeSelf: TREE, acks: {} },
            scene.context,
          );
          const inbox = await getAllPhoneMailboxEntries({
            treeDir: scene.treeDir,
            clone: 'director',
          });
          const spooledAfterPull1 = await getSpooled({
            spoolDir: scene.spoolOf[GROVE_A],
          });
          await setPhoneDeliveriesOfTree(
            {
              treeDir: scene.treeDir,
              treeSelf: TREE,
              state: { isStopped: false },
            },
            scene.context,
          );
          await setPhonePullsOfTree(
            { treeDir: scene.treeDir, treeSelf: TREE, acks: pull1.acks },
            scene.context,
          );
          const spooledAfterPull2 = await getSpooled({
            spoolDir: scene.spoolOf[GROVE_A],
          });
          const isPullerMarkedOnB = await daoPhoneSpool.isPullerKnown({
            spoolDir: scene.spoolOf[GROVE_B],
            grove: LAPTOP,
          });
          return {
            ...scene,
            pull1,
            inbox,
            spooledAfterPull1,
            spooledAfterPull2,
            isPullerMarkedOnB,
          };
        });

        then('the in copy lands in the director seat, QUEUED', () => {
          expect(result.inbox).toHaveLength(1);
          expect(result.inbox[0]!.record.uuid).toEqual(UUID_1);
          expect(result.inbox[0]!.record.status).toEqual('QUEUED');
        });

        then('the entry stays on the grove until the next pull acks it', () => {
          expect(result.pull1.acks[GROVE_A]).toEqual([UUID_1]);
          expect(result.spooledAfterPull1).toEqual([`${UUID_1}.json`]);
          expect(result.spooledAfterPull2).toEqual([]);
        });

        then(
          'the daemon says it into the seat, and mirrors DELIVERED to the sender',
          () => {
            expect(result.said.join('\n')).toContain('pr is green');
            const mirror = result.calls.find((call) => call.verb === 'set');
            expect(mirror?.grove).toEqual(GROVE_A);
            expect(mirror?.payload).toMatchObject({
              uuid: UUID_1,
              status: 'DELIVERED',
            });
          },
        );

        then(
          'each grove it pulls is marked, so a send there spools from now on',
          () => {
            expect(result.isPullerMarkedOnB).toBe(true);
          },
        );
      });
    },
  );

  given(
    '[case2] an ack is lost, so the same entry is offered twice (E5)',
    () => {
      when('[t0] two pulls run with no ack between them', () => {
        const result = useThen('both pulls take the entry', async () => {
          const scene = await genScene({
            slug: 'phone-pull-c2',
            isGroveBDown: false,
          });
          await spool({
            spoolDir: scene.spoolOf[GROVE_A],
            record: genRecord({
              uuid: UUID_1,
              grove: GROVE_A,
              to: 'director',
              what: 'once only',
            }),
          });
          const acksNone: PhonePullAcks = {};
          await setPhonePullsOfTree(
            { treeDir: scene.treeDir, treeSelf: TREE, acks: acksNone },
            scene.context,
          );
          await setPhonePullsOfTree(
            { treeDir: scene.treeDir, treeSelf: TREE, acks: acksNone },
            scene.context,
          );
          await setPhoneDeliveriesOfTree(
            {
              treeDir: scene.treeDir,
              treeSelf: TREE,
              state: { isStopped: false },
            },
            scene.context,
          );
          const inbox = await getAllPhoneMailboxEntries({
            treeDir: scene.treeDir,
            clone: 'director',
          });
          return { ...scene, inbox };
        });

        then('the seat has one copy, and hears it once', () => {
          expect(result.inbox).toHaveLength(1);
          expect(
            result.said.filter((what) => what.includes('once only')),
          ).toHaveLength(1);
        });
      });
    },
  );

  given(
    '[case3] a crew texts a seat no clone on the laptop answers to (E6)',
    () => {
      when('[t0] the laptop daemon pulls', () => {
        const result = useThen('the seat is refused', async () => {
          const scene = await genScene({
            slug: 'phone-pull-c3',
            isGroveBDown: false,
          });
          await spool({
            spoolDir: scene.spoolOf[GROVE_A],
            record: genRecord({
              uuid: UUID_1,
              grove: GROVE_A,
              to: 'ghost',
              what: 'anyone?',
            }),
          });
          const pulled = await setPhonePullsOfTree(
            { treeDir: scene.treeDir, treeSelf: TREE, acks: {} },
            scene.context,
          );
          const inbox = await getAllPhoneMailboxEntries({
            treeDir: scene.treeDir,
            clone: 'ghost',
          });
          return { ...scene, pulled, inbox };
        });

        then('no copy is written on the laptop', () => {
          expect(result.inbox).toEqual([]);
        });

        then(
          "the refusal mirrors back to the sender's copy, and the entry is acked",
          () => {
            const mirror = result.calls.find((call) => call.verb === 'set');
            expect(mirror?.grove).toEqual(GROVE_A);
            expect(mirror?.tree).toEqual(TREE_CREW);
            expect(mirror?.payload).toMatchObject({
              uuid: UUID_1,
              status: 'REFUSED',
              reason: `no clone answers to @:ghost in ${TREE}`,
            });
            expect(result.pulled.acks[GROVE_A]).toEqual([UUID_1]);
          },
        );
      });
    },
  );

  given(
    '[case4] grove B does not answer ssh, and grove A has a text (E13, C5)',
    () => {
      when('[t0] the laptop daemon pulls', () => {
        const result = useThen('grove A is still pulled', async () => {
          const scene = await genScene({
            slug: 'phone-pull-c4',
            isGroveBDown: true,
          });
          await spool({
            spoolDir: scene.spoolOf[GROVE_A],
            record: genRecord({
              uuid: UUID_1,
              grove: GROVE_A,
              to: 'director',
              what: 'need a call',
            }),
          });
          const pulled = await setPhonePullsOfTree(
            {
              treeDir: scene.treeDir,
              treeSelf: TREE,
              acks: { [GROVE_B]: [UUID_3] },
            },
            scene.context,
          );
          const inbox = await getAllPhoneMailboxEntries({
            treeDir: scene.treeDir,
            clone: 'director',
          });
          return { ...scene, pulled, inbox };
        });

        then('the text from grove A lands', () => {
          expect(result.inbox).toHaveLength(1);
          expect(result.inbox[0]!.record.uuid).toEqual(UUID_1);
        });

        then(
          'one log line names grove B, the ssh failure, and its cure',
          () => {
            const line = result.logs.find((one) => one.includes(GROVE_B));
            expect(line).toContain('Connection timed out');
            expect(line).toContain(`rhx git.grove.wake ${GROVE_B}`);
          },
        );

        then("grove B's unsent acks ride the next pull", () => {
          expect(result.pulled.acks[GROVE_B]).toEqual([UUID_3]);
        });
      });
    },
  );

  given('[case5] one of three spooled entries is torn (E14, C6)', () => {
    when('[t0] the laptop daemon pulls', () => {
      const result = useThen('the whole ones are taken', async () => {
        const scene = await genScene({
          slug: 'phone-pull-c5',
          isGroveBDown: false,
        });
        await spool({
          spoolDir: scene.spoolOf[GROVE_A],
          record: genRecord({
            uuid: UUID_1,
            grove: GROVE_A,
            to: 'director',
            what: 'first',
          }),
        });
        const pathTorn = await spool({
          spoolDir: scene.spoolOf[GROVE_A],
          record: genRecord({
            uuid: UUID_2,
            grove: GROVE_A,
            to: 'director',
            what: 'second',
          }),
        });
        await fs.writeFile(pathTorn, '{"v":1,"record":{"uuid":"1a2b');
        await spool({
          spoolDir: scene.spoolOf[GROVE_A],
          record: genRecord({
            uuid: UUID_3,
            grove: GROVE_A,
            to: 'director',
            what: 'third',
          }),
        });
        const pulled = await setPhonePullsOfTree(
          { treeDir: scene.treeDir, treeSelf: TREE, acks: {} },
          scene.context,
        );
        const inbox = await getAllPhoneMailboxEntries({
          treeDir: scene.treeDir,
          clone: 'director',
        });
        return { ...scene, pulled, inbox };
      });

      then('the two whole texts land; the torn one does not', () => {
        expect(
          result.inbox.flatMap((entry) => [entry.record.uuid]).sort(),
        ).toEqual([UUID_1, UUID_3].sort());
      });

      then('the torn entry is never acked, so it stays on the grove', () => {
        expect(result.pulled.acks[GROVE_A]?.sort()).toEqual(
          [UUID_1, UUID_3].sort(),
        );
      });

      then('the log names the torn entry and its cure', () => {
        const line = result.logs.find((one) => one.includes(UUID_2));
        expect(line).toContain('phone spool entry is not json');
        expect(line).toContain(`remove it on ${GROVE_A}`);
      });

      then(
        'one summary line counts what the pull of grove A took and left',
        () => {
          expect(result.logs).toContain(
            `pull from ${GROVE_A}: 2 taken, 1 unreadable left in place`,
          );
        },
      );

      then('a grove whose pull found no entries logs no summary', () => {
        expect(
          result.logs.some((one) => one.startsWith(`pull from ${GROVE_B}:`)),
        ).toBe(false);
      });
    });
  });
});
