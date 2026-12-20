import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneDaemonContext } from '../daemon/PhoneDaemonContext';
import type { PhoneContext } from '../PhoneContext';
import type { PhoneExchangeContext } from './PhoneExchangeContext';
import { setPhoneSpoolEntryIntoInbox } from './setPhoneSpoolEntryIntoInbox';

const LAPTOP = 'pop-os';
const GROVE = 'grove-sandpine-v20260901';
const TREE = 'notebook.direction.sandpine-ktlo';
const TREE_CREW = 'svc-lessons.beav.feat-book-a-lesson';
const SERIAL_DIRECTOR = '4c1e8b27-9a0f-4d2e-8b31-6f7a0c5d2e19';
const UUID = '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77';

type GroveCall = Parameters<PhoneContext['sdkGrove']['call']>[0];

/**
 * .what = a laptop tree with one director seat, and a grove link that records each mirror
 * .why = the seam writes real inbox files; only the leg to the far grove is recorded
 */
const genScene = async (input: { slug: string }) => {
  const root = genTempDir({ slug: input.slug });
  const gitRoot = join(root, 'git');
  const treeDir = join(gitRoot, 'sandpine', '_worktrees', TREE);
  await fs.mkdir(treeDir, { recursive: true });
  await fs.writeFile(join(treeDir, '.git'), 'gitdir: elsewhere\n');

  const calls: GroveCall[] = [];
  const wakes: string[] = [];
  const logs: string[] = [];
  const context: PhoneDaemonContext &
    Pick<PhoneExchangeContext, 'sdkTreeDaemon'> = {
    gitRoot,
    forestDir: join(root, 'forest'),
    spoolDir: join(root, 'spool-laptop'),
    groveSelf: LAPTOP,
    sdkClone: {
      getAllClones: async () => [
        { serial: SERIAL_DIRECTOR, slug: 'director', reachState: 'LIVE' },
      ],
      say: async () => ({ exitCode: 0, stdout: '{}', stderr: '' }),
    },
    sdkGrove: {
      call: async (call) => {
        calls.push(call);
        return { outcome: 'SET' };
      },
    },
    sdkTreeDaemon: {
      gen: async ({ treeDir: treeDirWoken }) => wakes.push(treeDirWoken),
    },
    log: (line) => logs.push(line),
  };
  return { root, treeDir, context, calls, wakes, logs };
};

/**
 * .what = the exact bytes of one spool entry, as the grove's own writer wrote them
 */
const genEntryJson = async (input: {
  root: string;
  tree: string;
  to: string;
}): Promise<string> => {
  const { path } = await daoPhoneSpool.gen({
    spoolDir: join(input.root, 'spool-grove'),
    grove: LAPTOP,
    tree: input.tree,
    record: new PhoneTextRecord({
      uuid: UUID,
      way: 'in',
      group: null,
      re: null,
      from: `phone://grove=${GROVE}/tree=${TREE_CREW}/clone=mechanic`,
      to: `phone://grove=${LAPTOP}/tree=${input.tree}/clone=${input.to}`,
      what: 'pr is green',
      status: 'QUEUED',
      reason: null,
    }),
  });
  return (await fs.readFile(path, 'utf8')).trim();
};

describe('setPhoneSpoolEntryIntoInbox', () => {
  given('[case1] a grove offers a text for the laptop director (E1)', () => {
    when('[t0] the entry is offered twice, as after a lost ack (E5)', () => {
      const result = useThen('each offer is kept', async () => {
        const scene = await genScene({ slug: 'phone-seam-c1' });
        const json = await genEntryJson({
          root: scene.root,
          tree: TREE,
          to: 'director',
        });
        const offer = { grove: GROVE, tree: TREE, uuid: UUID, json };
        const answer1 = await setPhoneSpoolEntryIntoInbox(offer, scene.context);
        const answer2 = await setPhoneSpoolEntryIntoInbox(offer, scene.context);
        const inbox = await getAllPhoneMailboxEntries({
          treeDir: scene.treeDir,
          clone: 'director',
        });
        return {
          answer1,
          answer2,
          inbox,
          calls: scene.calls,
          wakes: scene.wakes,
          treeDir: scene.treeDir,
        };
      });

      then('both answers are kept', () => {
        expect(result.answer1).toEqual({ answer: 'kept', reason: null });
        expect(result.answer2).toEqual({ answer: 'kept', reason: null });
      });

      then('the inbox has the text once, queued', () => {
        expect(result.inbox).toHaveLength(1);
        expect(result.inbox[0]?.record).toMatchObject({
          uuid: UUID,
          way: 'in',
          status: 'QUEUED',
        });
      });

      then('no mirror is sent', () => {
        expect(result.calls).toEqual([]);
      });

      then("each kept offer wakes the director tree's daemon", () => {
        expect(result.wakes).toEqual([result.treeDir, result.treeDir]);
      });
    });
  });

  given(
    '[case2] a grove offers a text for a tree this laptop lacks (C3)',
    () => {
      when('[t0] the entry is offered', () => {
        const result = useThen('it is refused', async () => {
          const scene = await genScene({ slug: 'phone-seam-c2' });
          const json = await genEntryJson({
            root: scene.root,
            tree: 'notebook.absent',
            to: 'director',
          });
          const answer = await setPhoneSpoolEntryIntoInbox(
            { grove: GROVE, tree: 'notebook.absent', uuid: UUID, json },
            scene.context,
          );
          return { answer, calls: scene.calls, wakes: scene.wakes };
        });

        then('the answer names the absent tree', () => {
          expect(result.answer).toEqual({
            answer: 'refused',
            reason: `no tree notebook.absent on ${LAPTOP}`,
          });
        });

        then('the refusal mirrors to the sender on its grove', () => {
          expect(result.calls).toHaveLength(1);
          expect(result.calls[0]).toMatchObject({
            grove: GROVE,
            tree: TREE_CREW,
            verb: 'set',
            payload: {
              clone: 'mechanic',
              uuid: UUID,
              status: 'REFUSED',
              reason: `no tree notebook.absent on ${LAPTOP}`,
            },
          });
        });

        then('no tree daemon is woken', () => {
          expect(result.wakes).toEqual([]);
        });
      });
    },
  );

  given('[case3] a grove offers a text for a seat this tree lacks (C3)', () => {
    when('[t0] the entry is offered', () => {
      const result = useThen('it is refused', async () => {
        const scene = await genScene({ slug: 'phone-seam-c3' });
        const json = await genEntryJson({
          root: scene.root,
          tree: TREE,
          to: 'ghost',
        });
        const answer = await setPhoneSpoolEntryIntoInbox(
          { grove: GROVE, tree: TREE, uuid: UUID, json },
          scene.context,
        );
        const inbox = await getAllPhoneMailboxEntries({
          treeDir: scene.treeDir,
          clone: 'ghost',
        });
        return { answer, inbox, calls: scene.calls, wakes: scene.wakes };
      });

      then('the answer names the absent seat', () => {
        expect(result.answer).toEqual({
          answer: 'refused',
          reason: `no clone answers to @:ghost in ${TREE}`,
        });
      });

      then('no inbox entry is written', () => {
        expect(result.inbox).toEqual([]);
      });

      then('the refusal mirrors to the sender', () => {
        expect(result.calls).toHaveLength(1);
        expect(result.calls[0]?.payload).toMatchObject({ status: 'REFUSED' });
      });

      then('no tree daemon is woken', () => {
        expect(result.wakes).toEqual([]);
      });
    });
  });

  given(
    '[case4] a grove offers an entry this laptop can not parse (C6)',
    () => {
      when('[t0] the entry is offered', () => {
        const result = useThen('it is named, not answered', async () => {
          const scene = await genScene({ slug: 'phone-seam-c4' });
          const answer = await setPhoneSpoolEntryIntoInbox(
            { grove: GROVE, tree: TREE, uuid: UUID, json: '{"v":99}' },
            scene.context,
          );
          return { answer, logs: scene.logs, calls: scene.calls };
        });

        then('no answer is returned, so no ack is sent', () => {
          expect(result.answer).toBeNull();
        });

        then('the log names the grove, the cause, and the cure', () => {
          expect(result.logs).toHaveLength(1);
          expect(result.logs[0]).toContain(GROVE);
          expect(result.logs[0]).toContain('unknown shape');
          expect(result.logs[0]).toContain(`remove it on ${GROVE}`);
        });

        then('no mirror is sent', () => {
          expect(result.calls).toEqual([]);
        });
      });
    },
  );
});
