import { promises as fs } from 'fs';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { now, subDuration } from 'iso-time';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { daoPhoneContacts } from '@src/access/daos/daoPhoneContacts';
import { daoPhoneContactsUses } from '@src/access/daos/daoPhoneContactsUses';
import { daoPhoneGroup } from '@src/access/daos/daoPhoneGroup';
import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { getOnePhoneCacheDir } from '@src/access/daos/getOnePhoneCacheDir';
import type { RhachetCloneSayRaw } from '@src/access/sdks/sdkRhachetClone';
import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import { PhoneTextReceipt } from '@src/domain.objects/phone/PhoneTextReceipt';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import { setPhoneDeliveriesOfTree } from '../daemon/setPhoneDeliveriesOfTree';
import type { PhoneContext } from '../PhoneContext';
import { getOnePhoneReach } from '../peer/getOnePhoneReach';
import { isPhoneRefusal } from '../render/isPhoneRefusal';
import { delPhoneText } from './delPhoneText';
import { getOnePhoneTextByRef } from './getOnePhoneTextByRef';
import { setPhoneText } from './setPhoneText';
import { setPhoneTextsToldAtStop } from './setPhoneTextsToldAtStop';

const GROVE = 'bert-laptop';
const GROVE_REMOTE = 'grove-sandpine-v20260901';
const TREE_DIRECTOR = 'notebook';
const TREE_CREW = 'svc-lessons.beav.feat-book-a-lesson';
const TREE_SCOUT = 'svc-lessons.beav.feat-ratings';
const SERIAL_DIRECTOR = '0d1e2c3f-0000-4000-8000-00000000d1e2';
const SERIAL_MECHANIC = '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14';
const SERIAL_FOREMAN = '4c1e8b27-9a0f-4d2e-8b31-6f7a0c5d2e19';
const SERIAL_SCOUT = '5b9d3e71-6c2a-4f08-a1d4-9e3c7b2f6a10';
const DIRECTOR = `phone://grove=${GROVE}/tree=${TREE_DIRECTOR}/clone=director`;
const MECHANIC = `phone://grove=${GROVE}/tree=${TREE_CREW}/clone=mechanic`;
const FOREMAN = `phone://grove=${GROVE}/tree=${TREE_CREW}/clone=foreman`;
const SCOUT = `phone://grove=${GROVE}/tree=${TREE_SCOUT}/clone=scout`;
const DIRECTOR_REMOTE = `phone://grove=${GROVE_REMOTE}/tree=notebook/clone=director`;

/**
 * .what = a fake rhachet clone boundary: a roster per tree, and a say that records each call
 * .why = the logic under test is admission, records, and the status map; a fake (not a mock)
 *        stands in for rhachet, which the acceptance suite drives for real
 *
 * .fake = the `rhx clone list` / `rhx clone say` boundary (sdkRhachetClone) alone; trees, mailboxes,
 *         contacts, and the daemon tick are all real
 * .why  = a live say needs two live clones, and rhachet refuses an enroll past its depth budget
 *         from inside a clone; a live clone is also a paid brain session per run (F19)
 * .real = sdkRhachetClone.integration.test.ts drives real rhachet; the live two-clone delivery is
 *         the byhand playtest
 */
const genFakeSdkClone = (input: {
  rosters: Record<string, PhoneTreeClone[]>;
  sayAs: (call: { treeDir: string; clone: string }) => RhachetCloneSayRaw;
}) => {
  const said: { treeDir: string; clone: string; what: string }[] = [];
  return {
    said,
    sdkClone: {
      getAllClones: async (call: { treeDir: string }) =>
        input.rosters[call.treeDir] ?? [],
      say: async (call: { treeDir: string; clone: string; what: string }) => {
        said.push(call);
        return input.sayAs(call);
      },
    },
  };
};

/**
 * .what = a temp git root with two trees: the director's notebook and a crew tree
 */
const genScene = async (input: { slug: string }) => {
  const gitRoot = genTempDir({ slug: input.slug });
  const treeDirector = join(gitRoot, 'sandpine', TREE_DIRECTOR);
  const treeCrew = join(gitRoot, 'sandpine', '_worktrees', TREE_CREW);
  const treeScout = join(gitRoot, 'sandpine', '_worktrees', TREE_SCOUT);
  for (const dir of [treeDirector, treeCrew, treeScout]) {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(join(dir, '.git'), 'gitdir: elsewhere\n');
  }
  const director = new PhoneSelf({
    serial: SERIAL_DIRECTOR,
    treeDir: treeDirector,
    address: new PhoneAddress({
      grove: GROVE,
      tree: TREE_DIRECTOR,
      clone: 'director',
    }),
  });
  const mechanic = new PhoneSelf({
    serial: SERIAL_MECHANIC,
    treeDir: treeCrew,
    address: new PhoneAddress({
      grove: GROVE,
      tree: TREE_CREW,
      clone: 'mechanic',
    }),
  });
  const foreman = new PhoneSelf({
    serial: SERIAL_FOREMAN,
    treeDir: treeCrew,
    address: new PhoneAddress({
      grove: GROVE,
      tree: TREE_CREW,
      clone: 'foreman',
    }),
  });
  const scout = new PhoneSelf({
    serial: SERIAL_SCOUT,
    treeDir: treeScout,
    address: new PhoneAddress({
      grove: GROVE,
      tree: TREE_SCOUT,
      clone: 'scout',
    }),
  });
  const rosters: Record<string, PhoneTreeClone[]> = {
    [treeDirector]: [
      { serial: SERIAL_DIRECTOR, slug: 'director', reachState: 'LIVE' },
    ],
    [treeCrew]: [
      { serial: SERIAL_MECHANIC, slug: 'mechanic', reachState: 'LIVE' },
      { serial: SERIAL_FOREMAN, slug: 'foreman', reachState: 'LIVE' },
    ],
    [treeScout]: [{ serial: SERIAL_SCOUT, slug: 'scout', reachState: 'LIVE' }],
  };
  return {
    gitRoot,
    treeDirector,
    treeCrew,
    treeScout,
    director,
    mechanic,
    foreman,
    scout,
    rosters,
  };
};

const SERIAL_OF_SLUG: Record<string, string> = {
  director: SERIAL_DIRECTOR,
  mechanic: SERIAL_MECHANIC,
  foreman: SERIAL_FOREMAN,
  scout: SERIAL_SCOUT,
};

/**
 * .what = the raw result rhachet gives for a say the peer took at once
 */
const sayReleased = (call: { clone: string }): RhachetCloneSayRaw => ({
  exitCode: 0,
  stdout: JSON.stringify({
    delivered: true,
    verdict: 'released',
    serial: SERIAL_OF_SLUG[call.clone] ?? null,
  }),
  stderr: '',
});

type GroveCall = Parameters<PhoneContext['sdkGrove']['call']>[0];

/**
 * .what = a fake grove connection that records each call and answers by a rule
 * .why = a second grove is not available to a test; the connection is the one boundary faked, and
 *        the acceptance suite drives the real one over a stand-in ssh
 */
const genFakeSdkGrove = (input: {
  answerOf: (call: GroveCall) => Record<string, unknown>;
}) => {
  const calls: GroveCall[] = [];
  return {
    calls,
    sdkGrove: {
      call: async (call: GroveCall) => {
        calls.push(call);
        return input.answerOf(call);
      },
    },
  };
};

/**
 * .what = the answer a healthy peer grove gives: a text is QUEUED, a group is SET
 */
const answerOfGroveHealthy = (call: GroveCall): Record<string, unknown> => {
  const payload: Record<string, unknown> = { ...call.payload };
  return payload.kind === 'group' ? { outcome: 'SET' } : { outcome: 'QUEUED' };
};

/**
 * .what = a grove connection that must not be used: a send that stays on this grove calls none
 */
const genSdkGroveUnused = (): PhoneContext['sdkGrove'] => ({
  call: async () => {
    throw new MalfunctionError('this grove must not be called');
  },
});

/**
 * .what = a phone context over the scene, with a fake clone sdk that records each say
 */
const asContext = (input: {
  gitRoot: string;
  sdkClone: PhoneContext['sdkClone'];
  sdkGrove?: PhoneContext['sdkGrove'];
}): PhoneContext & { log: (line: string) => void } => ({
  gitRoot: input.gitRoot,
  forestDir: join(input.gitRoot, '.git.forest'),
  spoolDir: join(input.gitRoot, '.phone.spool'),
  groveSelf: GROVE,
  sdkClone: input.sdkClone,
  sdkGrove: input.sdkGrove ?? genSdkGroveUnused(),
  log: () => undefined,
});

/**
 * .what = one daemon tick over one tree of the scene
 */
const tick = (input: {
  treeDir: string;
  treeSelf: string;
  context: PhoneContext & { log: (line: string) => void };
  isStopped?: boolean;
}) =>
  setPhoneDeliveriesOfTree(
    {
      treeDir: input.treeDir,
      treeSelf: input.treeSelf,
      state: { isStopped: input.isStopped ?? false },
    },
    input.context,
  );

/**
 * .what = the dir one seat's mailbox lives in
 */
const getDirOfSeat = (input: { treeDir: string; clone: string }): string =>
  join(
    getOnePhoneCacheDir({ treeDir: input.treeDir }),
    'skill=phone.text',
    `clone=${input.clone}`,
  );

/**
 * .what = the names of the claim files a seat's mailbox holds
 */
const getClaimsOfSeat = async (input: {
  treeDir: string;
  clone: string;
}): Promise<string[]> =>
  (await fs.readdir(getDirOfSeat(input))).filter((name) =>
    name.endsWith('.claim'),
  );

/**
 * .what = the `in` copy of one text in one seat's mailbox; fails loud where it is absent
 */
const getInCopy = async (input: {
  treeDir: string;
  clone: string;
  uuid: string;
}) => {
  const found = await daoPhoneMailbox.getOneByUuid({ ...input, way: 'in' });
  if (!found)
    throw new MalfunctionError('no in copy of the text in this seat', input);
  return found;
};

describe('setPhoneText', () => {
  given('[case1] a director with the crew mechanic as a contact', () => {
    when(
      '[t0] the director texts the mechanic, the daemon ticks, the mechanic replies',
      () => {
        const result = useThen(
          'the text and its reply land in both mailboxes',
          async () => {
            const scene = await genScene({ slug: 'phone-text-case1' });
            const fake = genFakeSdkClone({
              rosters: scene.rosters,
              sayAs: sayReleased,
            });
            const context = asContext({
              gitRoot: scene.gitRoot,
              sdkClone: fake.sdkClone,
            });
            await daoPhoneContacts.set({
              treeDir: scene.treeDirector,
              clone: 'director',
              addresses: [MECHANIC],
            });

            // the director sends; the mechanic's tree holds the text at once, QUEUED
            const sent = await setPhoneText(
              {
                into: [`phone://grove=local/tree=${TREE_CREW}/clone=mechanic`],
                what: 'where is book-a-lesson?\nblocked on aught?',
                re: null,
                self: scene.director,
              },
              context,
            );
            const mechanicBeforeTick = await getAllPhoneMailboxEntries({
              treeDir: scene.treeCrew,
              clone: 'mechanic',
            });

            // the receiver's tree ticks, and says the text into its own pane
            const tallyOut = await tick({
              treeDir: scene.treeCrew,
              treeSelf: TREE_CREW,
              context,
            });

            // the mechanic replies to the sender of an inbound text, with no contact of its own
            const alias = sent.entries[0]!.record.uuid.slice(0, 8);
            const reply = await setPhoneText(
              {
                into: [DIRECTOR],
                what: 'green; pr up within the hour.',
                re: alias,
                self: scene.mechanic,
              },
              context,
            );
            const tallyBack = await tick({
              treeDir: scene.treeDirector,
              treeSelf: TREE_DIRECTOR,
              context,
            });

            return {
              sent: sent.entries,
              reply: reply.entries,
              treeDirsToWake: sent.treeDirsToWake,
              treeCrew: scene.treeCrew,
              mechanicBeforeTick,
              tallyOut,
              tallyBack,
              said: fake.said,
              director: await getAllPhoneMailboxEntries({
                treeDir: scene.treeDirector,
                clone: 'director',
              }),
              mechanic: await getAllPhoneMailboxEntries({
                treeDir: scene.treeCrew,
                clone: 'mechanic',
              }),
            };
          },
        );

        then(
          'the text is written QUEUED, to the canonical address, local cast',
          () => {
            expect(result.sent[0]!.record.status).toEqual('QUEUED');
            expect(result.sent[0]!.record.to).toEqual(MECHANIC);
            expect(result.sent[0]!.record.from).toEqual(DIRECTOR);
          },
        );

        then(
          'the receiver already holds the text in, QUEUED, and the send names its tree to wake',
          () => {
            expect(
              result.mechanicBeforeTick.map((entry) => [
                entry.record.way,
                entry.record.status,
              ]),
            ).toEqual([['in', 'QUEUED']]);
            expect(result.treeDirsToWake).toEqual([result.treeCrew]);
          },
        );

        then(
          'the receiver tree daemon said it into the mechanic, inside the crew tree',
          () => {
            expect(result.tallyOut).toEqual({ said: 1, waited: 0, settled: 0 });
            expect(result.said[0]!.clone).toEqual('mechanic');
            expect(result.said[0]!.treeDir).toContain(TREE_CREW);
          },
        );

        then('the reply is said by the director tree daemon', () => {
          expect(result.tallyBack).toEqual({ said: 1, waited: 0, settled: 0 });
          expect(result.said[1]!.clone).toEqual('director');
          expect(result.said[1]!.treeDir).toContain(TREE_DIRECTOR);
        });

        then(
          'the said message is signed and carries the exact reply command',
          () => {
            // the uuid is minted fresh each run; pin its alias so the snapshot holds
            const alias = result.sent[0]!.record.uuid.slice(0, 8);
            expect(
              result.said[0]!.what.split(alias).join('7f3e9a02'),
            ).toMatchSnapshot();
          },
        );

        then(
          'the director holds the text out and the reply in, both DELIVERED: the settle is mirrored onto the out copy',
          () => {
            expect(
              result.director.map((entry) => [
                entry.record.way,
                entry.record.status,
              ]),
            ).toEqual([
              ['out', 'DELIVERED'],
              ['in', 'DELIVERED'],
            ]);
          },
        );

        then(
          'the mechanic holds the text in and the reply out, one uuid per text',
          () => {
            expect(result.mechanic.map((entry) => entry.record.uuid)).toEqual([
              result.sent[0]!.record.uuid,
              result.reply[0]!.record.uuid,
            ]);
            expect(
              result.mechanic.map((entry) => [
                entry.record.way,
                entry.record.status,
              ]),
            ).toEqual([
              ['in', 'DELIVERED'],
              ['out', 'DELIVERED'],
            ]);
          },
        );

        then('the reply links the text it answers by full uuid', () => {
          expect(result.reply[0]!.record.re).toEqual(
            result.sent[0]!.record.uuid,
          );
        });
      },
    );
  });

  given('[case2] a mechanic with no contacts', () => {
    when('[t0] it texts its foreman, in its own tree', () => {
      const result = useThen('the text is admitted', async () => {
        const scene = await genScene({ slug: 'phone-text-case2' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        return setPhoneText(
          {
            into: ['@:foreman'],
            what: 'judgment call on dedupe',
            re: null,
            self: scene.mechanic,
          },
          context,
        );
      });

      then('the text is QUEUED to the foreman', () => {
        expect(result.entries[0]!.record.to).toEqual(
          `phone://grove=${GROVE}/tree=${TREE_CREW}/clone=foreman`,
        );
      });
    });

    when('[t1] it texts the director, unknown to it', () => {
      const result = useThen('the send is refused', async () => {
        const scene = await genScene({ slug: 'phone-text-case2-t1' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        const error = await getError(
          setPhoneText(
            { into: [DIRECTOR], what: 'hi', re: null, self: scene.mechanic },
            context,
          ),
        );
        const mailbox = await getAllPhoneMailboxEntries({
          treeDir: scene.treeCrew,
          clone: 'mechanic',
        });
        return { message: error.message, mailbox };
      });

      then('the refusal lists who it may reach and how to grant', () => {
        expect(result.message).toMatchSnapshot();
      });

      then('no record is written', () => {
        expect(result.mailbox).toEqual([]);
      });
    });

    when('[t2] it texts a group where one peer is unknown', () => {
      const result = useThen('the whole group is refused', async () => {
        const scene = await genScene({ slug: 'phone-text-case2-t2' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        const error = await getError(
          setPhoneText(
            {
              into: ['@:foreman', DIRECTOR],
              what: 'hi',
              re: null,
              self: scene.mechanic,
            },
            context,
          ),
        );
        const mailbox = await getAllPhoneMailboxEntries({
          treeDir: scene.treeCrew,
          clone: 'mechanic',
        });
        return { message: error.message, mailbox };
      });

      then('no record is written: all or none', () => {
        expect(result.message).toContain('is not a contact');
        expect(result.mailbox).toEqual([]);
      });
    });

    when('[t3] it texts itself', () => {
      const result = useThen('the send is refused', async () => {
        const scene = await genScene({ slug: 'phone-text-case2-t3' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        const error = await getError(
          setPhoneText(
            {
              into: ['@:mechanic'],
              what: 'hi',
              re: null,
              self: scene.mechanic,
            },
            context,
          ),
        );
        return { message: error.message };
      });

      then('the refusal names its own number', () => {
        expect(result.message).toContain('is this clone');
        expect(result.message).toMatchSnapshot();
      });
    });

    /**
     * .what = the refusal one send earns, and whether the mailbox stayed empty
     */
    const genRefusalOfSend = async (input: {
      slug: string;
      into: string[];
      what: string;
      groves: string[];
    }) => {
      const scene = await genScene({ slug: input.slug });
      const forestDir = join(scene.gitRoot, '.git.forest');
      await fs.mkdir(join(forestDir, 'groves'), { recursive: true });
      for (const grove of input.groves)
        await fs.writeFile(join(forestDir, 'groves', `${grove}.json`), '{}');
      const fake = genFakeSdkClone({
        rosters: scene.rosters,
        sayAs: sayReleased,
      });
      const error = await getError(
        setPhoneText(
          {
            into: input.into,
            what: input.what,
            re: null,
            self: scene.mechanic,
          },
          asContext({ gitRoot: scene.gitRoot, sdkClone: fake.sdkClone }),
        ),
      );
      const mailbox = await getAllPhoneMailboxEntries({
        treeDir: scene.treeCrew,
        clone: 'mechanic',
      });
      return { message: error.message, mailbox };
    };

    when('[t4] it names no peer', () => {
      const result = useThen('the send is refused', () =>
        genRefusalOfSend({
          slug: 'phone-text-case2-t4',
          into: [],
          what: 'hi',
          groves: [],
        }),
      );

      then('the refusal says a text must name a peer, and how', () => {
        expect(result.message).toContain('a text must name a peer');
        expect(result.message).toMatchSnapshot();
        expect(result.mailbox).toEqual([]);
      });
    });

    when('[t5] it carries no words', () => {
      const result = useThen('the send is refused', () =>
        genRefusalOfSend({
          slug: 'phone-text-case2-t5',
          into: ['@:foreman'],
          what: '  \n ',
          groves: [],
        }),
      );

      then('the refusal says a text must carry words, and how', () => {
        expect(result.message).toContain('a text must carry words');
        expect(result.message).toMatchSnapshot();
        expect(result.mailbox).toEqual([]);
      });
    });

    /**
     * .what = one send from the mechanic to a peer on another known grove, through a fake grove
     */
    const genSendAcrossGrove = async (input: {
      slug: string;
      isContact: boolean;
      answerOf: (call: GroveCall) => Record<string, unknown>;
    }) => {
      const scene = await genScene({ slug: input.slug });
      const forestDir = join(scene.gitRoot, '.git.forest');
      await fs.mkdir(join(forestDir, 'groves'), { recursive: true });
      await fs.writeFile(
        join(forestDir, 'groves', `${GROVE_REMOTE}.json`),
        '{}',
      );
      if (input.isContact)
        await daoPhoneContacts.set({
          treeDir: scene.treeCrew,
          clone: 'mechanic',
          addresses: [DIRECTOR_REMOTE],
        });
      const fake = genFakeSdkClone({
        rosters: scene.rosters,
        sayAs: sayReleased,
      });
      const grove = genFakeSdkGrove({ answerOf: input.answerOf });
      const context = asContext({
        gitRoot: scene.gitRoot,
        sdkClone: fake.sdkClone,
        sdkGrove: grove.sdkGrove,
      });
      const outcome = await setPhoneText(
        {
          into: [DIRECTOR_REMOTE],
          what: 'hi from afar',
          re: null,
          self: scene.mechanic,
        },
        context,
      ).then(
        (sent) => ({ sent, error: null }),
        (error: Error) => ({ sent: null, error }),
      );
      const mailbox = await getAllPhoneMailboxEntries({
        treeDir: scene.treeCrew,
        clone: 'mechanic',
      });
      return { ...outcome, mailbox, calls: grove.calls };
    };

    when('[t6] it texts a contact on another known grove', () => {
      const result = useThen('the text is admitted and put there', () =>
        genSendAcrossGrove({
          slug: 'phone-text-case2-t6',
          isContact: true,
          answerOf: answerOfGroveHealthy,
        }),
      );

      then('the grove inbox is written with the in copy', () => {
        expect(result.error).toBeNull();
        expect(result.calls).toHaveLength(1);
        expect(result.calls[0]).toMatchObject({
          grove: GROVE_REMOTE,
          tree: 'notebook',
          verb: 'put',
          payload: {
            kind: 'text',
            grove: GROVE_REMOTE,
            record: {
              way: 'in',
              status: 'QUEUED',
              from: MECHANIC,
              to: DIRECTOR_REMOTE,
              what: 'hi from afar',
            },
          },
        });
      });

      then('the out copy waits QUEUED, and no tree here is woke', () => {
        expect(result.mailbox.map((entry) => entry.record.status)).toEqual([
          'QUEUED',
        ]);
        expect(result.sent?.treeDirsToWake).toEqual([]);
      });
    });

    when('[t6b] the peer grove refuses the text', () => {
      const result = useThen('the out copy settles REFUSED at once', () =>
        genSendAcrossGrove({
          slug: 'phone-text-case2-t6b',
          isContact: true,
          answerOf: () => ({
            outcome: 'REFUSED',
            reason: 'no clone answers to @:director in this tree',
          }),
        }),
      );

      then('the out copy reads REFUSED with the reason of the grove', () => {
        expect(result.error).toBeNull();
        expect(result.mailbox[0]!.record.status).toEqual('REFUSED');
        expect(result.mailbox[0]!.record.reason).toEqual(
          'no clone answers to @:director in this tree',
        );
      });
    });

    when('[t6c] the peer grove has no such tree', () => {
      const result = useThen('the out copy settles REFUSED at once', () =>
        genSendAcrossGrove({
          slug: 'phone-text-case2-t6c',
          isContact: true,
          answerOf: () => ({ outcome: 'NO_TREE' }),
        }),
      );

      then('the out copy names the tree and the grove', () => {
        expect(result.mailbox[0]!.record.status).toEqual('REFUSED');
        expect(result.mailbox[0]!.record.reason).toEqual(
          `no tree notebook on ${GROVE_REMOTE}`,
        );
      });
    });

    when('[t6d] the grove connection fails', () => {
      const result = useThen('the out copy settles FAULTED at once', () =>
        genSendAcrossGrove({
          slug: 'phone-text-case2-t6d',
          isContact: true,
          answerOf: () => {
            throw new MalfunctionError('the grove connection gave no answer');
          },
        }),
      );

      then('the out copy reads FAULTED with the fault named', () => {
        expect(result.error).toBeNull();
        expect(result.mailbox[0]!.record.status).toEqual('FAULTED');
        expect(result.mailbox[0]!.record.reason).toContain(
          'the grove connection gave no answer',
        );
      });
    });

    when('[t6f] the peer tree on the far grove has no phone inbox', () => {
      const result = useThen('the out copy settles REFUSED at once', () =>
        genSendAcrossGrove({
          slug: 'phone-text-case2-t6f',
          isContact: true,
          answerOf: () => {
            throw new ConstraintError(
              `notebook on ${GROVE_REMOTE} has no phone inbox (rhachet-roles-bhuild 0.24.0); upgrade it there: rhx set.package.upgrade rhachet-roles-bhuild`,
            );
          },
        }),
      );

      then(
        'the out copy reads REFUSED, never FAULTED, with the upgrade named',
        () => {
          expect(result.error).toBeNull();
          expect(result.mailbox[0]!.record.status).toEqual('REFUSED');
          expect(result.mailbox[0]!.record.reason).toEqual(
            `notebook on ${GROVE_REMOTE} has no phone inbox (rhachet-roles-bhuild 0.24.0); upgrade it there: rhx set.package.upgrade rhachet-roles-bhuild`,
          );
        },
      );
    });

    when('[t6e] the peer on another known grove is not a contact', () => {
      const result = useThen('the send is refused, with no grove call', () =>
        genSendAcrossGrove({
          slug: 'phone-text-case2-t6e',
          isContact: false,
          answerOf: answerOfGroveHealthy,
        }),
      );

      then('the refusal says it is not a contact; no record is written', () => {
        expect(result.error?.message).toContain('is not a contact');
        expect(result.calls).toEqual([]);
        expect(result.mailbox).toEqual([]);
      });
    });

    when('[t7] it texts a peer on an unknown grove', () => {
      const result = useThen('the send is refused', () =>
        genRefusalOfSend({
          slug: 'phone-text-case2-t7',
          into: ['phone://grove=nowhere/tree=notebook/clone=director'],
          what: 'hi',
          groves: [],
        }),
      );

      then(
        'the refusal names the grove, and both cures: an exchange there, or a registry entry here',
        () => {
          expect(result.message).toContain('no grove nowhere is known');
          expect(result.message).toContain(
            "nowhere is not in this grove's registry, and has never reached this grove",
          );
          expect(result.message).toContain(
            'nowhere takes no ssh (a laptop): its exchange reads from each grove its forest names, so on nowhere',
          );
          expect(result.message).toContain(
            'start or reconcile its exchange: rhx phone.daemon set',
          );
          expect(result.message).toContain('rhx git.grove.wake nowhere');
          expect(result.message).toMatchSnapshot();
          expect(result.mailbox).toEqual([]);
        },
      );
    });

    /**
     * .what = one send from the mechanic to a seat on a grove this grove can not reach, whose
     *         tether may have reached here; then, if asked, a withdraw of it
     */
    const genSendToPuller = async (input: {
      slug: string;
      isPuller: boolean;
      withdraw:
        | 'none'
        | 'before-pull'
        | 'after-read'
        | 'after-other-tree-pull'
        | 'after-pull'
        | 'after-take'
        | 'after-take-at-modal'
        | 'after-take-unreadable'
        | 'after-refuse';
    }) => {
      const scene = await genScene({ slug: input.slug });
      const context = asContext({
        gitRoot: scene.gitRoot,
        sdkClone: genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        }).sdkClone,
      });
      if (input.isPuller) {
        await fs.mkdir(join(context.spoolDir, `grove=${GROVE_REMOTE}`), {
          recursive: true,
        });
        await fs.writeFile(
          join(context.spoolDir, `grove=${GROVE_REMOTE}`, '.puller'),
          '',
        );
      }
      await daoPhoneContacts.set({
        treeDir: scene.treeCrew,
        clone: 'mechanic',
        addresses: [DIRECTOR_REMOTE],
      });
      const outcome = await setPhoneText(
        {
          into: [DIRECTOR_REMOTE],
          what: 'pr is green',
          re: null,
          self: scene.mechanic,
        },
        context,
      ).then(
        (sent) => ({ sent, error: null }),
        (error: Error) => ({ sent: null, error }),
      );
      const spoolTreeDir = join(
        context.spoolDir,
        `grove=${GROVE_REMOTE}`,
        'tree=notebook',
      );
      // only an absent dir reads as an empty spool; any other fs fault fails the test loud
      const asNoneIfAbsent = (error: NodeJS.ErrnoException): never[] => {
        if (error.code !== 'ENOENT') throw error;
        return [];
      };
      const spooled: string[] = await fs
        .readdir(spoolTreeDir)
        .catch(asNoneIfAbsent);

      // the grove reader claimed the entry by its rename and offered it, and the laptop has not yet
      // answered; the withdraw's delete then finds no unclaimed entry to remove (i006)
      if (input.withdraw === 'after-read') {
        const uuid = outcome.sent!.entries[0]!.record.uuid;
        await fs.rename(
          join(spoolTreeDir, `${uuid}.json`),
          join(spoolTreeDir, `${uuid}.offered.json`),
        );
      }

      // the laptop's tether beat, but no entry of this tree was offered: only the grove marker moves
      if (input.withdraw === 'after-other-tree-pull') {
        const pulledAt = new Date(Date.now() + 5000);
        const markerOfGrove = join(
          context.spoolDir,
          `grove=${GROVE_REMOTE}`,
          '.puller',
        );
        await fs.utimes(markerOfGrove, pulledAt, pulledAt);
      }

      // the entry is gone with no receipt beside it (a receipt past its 24h sweep); the withdraw finds
      // neither file
      if (input.withdraw === 'after-pull')
        for (const name of spooled) await fs.rm(join(spoolTreeDir, name));

      // the laptop answered 40s ago: the grove reader wrote the receipt, then removed the entry
      if (
        input.withdraw === 'after-take' ||
        input.withdraw === 'after-take-at-modal' ||
        input.withdraw === 'after-refuse'
      ) {
        await daoPhoneSpool.genReceipt({
          spoolDir: context.spoolDir,
          grove: GROVE_REMOTE,
          receipt: new PhoneTextReceipt({
            text: { uuid: outcome.sent!.entries[0]!.record.uuid },
            tree: 'notebook',
            takenBy: GROVE_REMOTE,
            takenAt: subDuration(now(), { seconds: 40 }),
            answer: input.withdraw === 'after-refuse' ? 'REFUSED' : 'KEPT',
            reason:
              input.withdraw === 'after-refuse'
                ? 'no clone answers to @:director in that tree'
                : null,
          }),
        });
        await daoPhoneSpool.del({
          spoolDir: context.spoolDir,
          grove: GROVE_REMOTE,
          tree: 'notebook',
          uuid: outcome.sent!.entries[0]!.record.uuid,
        });
      }

      // a newer grove reader wrote the receipt in a shape this grove does not know, then removed the entry
      if (input.withdraw === 'after-take-unreadable') {
        const uuid = outcome.sent!.entries[0]!.record.uuid;
        await fs.writeFile(
          join(spoolTreeDir, `${uuid}.receipt.json`),
          '{"v":99,"receipt":{}}\n',
        );
        await daoPhoneSpool.del({
          spoolDir: context.spoolDir,
          grove: GROVE_REMOTE,
          tree: 'notebook',
          uuid,
        });
      }

      // the laptop's seat waits at a modal: its daemon mirrored that wait reason over `spooled for`
      if (input.withdraw === 'after-take-at-modal') {
        const [outCopy] = await getAllPhoneMailboxEntries({
          treeDir: scene.treeCrew,
          clone: 'mechanic',
        });
        await daoPhoneMailbox.set({
          entry: outCopy!,
          status: 'QUEUED',
          reason: 'peer at a modal',
        });
      }
      const withdrawn =
        input.withdraw === 'none'
          ? null
          : await delPhoneText(
              {
                text: outcome.sent!.entries[0]!.record.uuid,
                self: scene.mechanic,
              },
              context,
            ).then(
              (done) => ({ done, error: null }),
              (error: Error) => ({ done: null, error }),
            );
      const mailbox = await getAllPhoneMailboxEntries({
        treeDir: scene.treeCrew,
        clone: 'mechanic',
      });
      const spooledAfter: string[] = await fs
        .readdir(spoolTreeDir)
        .catch(asNoneIfAbsent);
      const entry =
        spooled[0] === undefined
          ? null
          : await fs
              .readFile(join(spoolTreeDir, spooled[0]), 'utf8')
              .catch((error: NodeJS.ErrnoException) => {
                if (error.code !== 'ENOENT') throw error;
                return null;
              });
      return { ...outcome, spooled, spooledAfter, entry, withdrawn, mailbox };
    };

    when(
      '[t7a] it texts a seat on a grove it can not reach, which has pulled from here (E1)',
      () => {
        const result = useThen('the text is spooled for that grove', () =>
          genSendToPuller({
            slug: 'phone-text-case2-t7a',
            isPuller: true,
            withdraw: 'none',
          }),
        );

        then('the out copy reads QUEUED, spooled for that grove', () => {
          expect(result.error).toBeNull();
          expect(result.mailbox[0]!.record.status).toEqual('QUEUED');
          expect(result.mailbox[0]!.record.reason).toEqual(
            `spooled for ${GROVE_REMOTE}`,
          );
        });

        then(
          'the in copy sits in the spool, one line of json, by its uuid',
          () => {
            const uuid = result.mailbox[0]!.record.uuid;
            expect(result.spooled).toEqual([`${uuid}.json`]);
            expect(result.entry!.trim().split('\n')).toHaveLength(1);
            const parsed = JSON.parse(result.entry!);
            expect(parsed.record.way).toEqual('in');
            expect(parsed.record.to).toEqual(DIRECTOR_REMOTE);
            expect(parsed.record.what).toEqual('pr is green');
          },
        );
      },
    );

    when(
      '[t7b] it texts a seat on that grove, which has never reached this grove (E3)',
      () => {
        const result = useThen('the send is refused', () =>
          genSendToPuller({
            slug: 'phone-text-case2-t7b',
            isPuller: false,
            withdraw: 'none',
          }),
        );

        then('the refusal names both cures; no copy, no spool entry', () => {
          expect(result.error?.message).toContain(
            `no grove ${GROVE_REMOTE} is known`,
          );
          expect(result.error?.message).toContain(`so on ${GROVE_REMOTE}`);
          expect(result.error?.message).toContain(
            `name this grove in its forest: rhx git.grove.wake ${GROVE}`,
          );
          expect(result.mailbox).toEqual([]);
          expect(result.spooled).toEqual([]);
        });
      },
    );

    when('[t7c] it withdraws a spooled text before the pull (E7)', () => {
      const result = useThen('the text is taken back', () =>
        genSendToPuller({
          slug: 'phone-text-case2-t7c',
          isPuller: true,
          withdraw: 'before-pull',
        }),
      );

      then('the spool entry is gone and the out copy reads WITHDRAWN', () => {
        expect(result.withdrawn?.error).toBeNull();
        expect(result.spooledAfter).toEqual([]);
        expect(result.mailbox[0]!.record.status).toEqual('WITHDRAWN');
      });
    });

    when(
      '[t7d] it withdraws a spooled text whose entry is gone, with no receipt (E8)',
      () => {
        const result = useThen('the withdraw is refused', () =>
          genSendToPuller({
            slug: 'phone-text-case2-t7d',
            isPuller: true,
            withdraw: 'after-pull',
          }),
        );

        then(
          'the refusal says the entry is gone and names no take it did not see; the out copy stays QUEUED',
          () => {
            expect(result.withdrawn?.error?.message).toContain(
              `is gone from the spool for ${GROVE_REMOTE}, and no receipt shows a take`,
            );
            expect(result.withdrawn?.error?.message).not.toContain(
              'already taken',
            );
            expect(result.mailbox[0]!.record.status).toEqual('QUEUED');
          },
        );

        then('the refusal reads as its snapshot, the alias masked', () => {
          expect(result.withdrawn?.error?.message).toContain('send it fresh');
          expect(
            result.withdrawn?.error?.message.replace(
              /\b[0-9a-f]{8}\b/g,
              'd03e6f91',
            ),
          ).toMatchSnapshot();
        });
      },
    );

    when(
      '[t7g] [i014] it withdraws a text the laptop took 40s ago; the entry is gone, its receipt stays',
      () => {
        const result = useThen('the withdraw is refused', () =>
          genSendToPuller({
            slug: 'phone-text-case2-t7g',
            isPuller: true,
            withdraw: 'after-take',
          }),
        );

        then(
          'the refusal names the laptop and the age the receipt gives',
          () => {
            expect(result.withdrawn?.error?.message).toContain(
              `was already taken by ${GROVE_REMOTE}, 40s ago`,
            );
            expect(result.withdrawn?.error?.message).toContain(
              'a taken text cannot be withdrawn',
            );
          },
        );

        then('the out copy stays QUEUED until its mirror lands', () => {
          expect(result.mailbox[0]!.record.status).toEqual('QUEUED');
        });

        then('the refusal reads as its snapshot, the alias masked', () => {
          expect(result.withdrawn?.error?.message).toContain(
            `was already taken by ${GROVE_REMOTE}, 40s ago`,
          );
          expect(
            result.withdrawn?.error?.message.replace(
              /\b[0-9a-f]{8}\b/g,
              'd03e6f91',
            ),
          ).toMatchSnapshot();
        });
      },
    );

    when(
      '[t7k] [i014] it withdraws a text whose receipt this grove can not read',
      () => {
        const result = useThen('the withdraw is refused as taken', () =>
          genSendToPuller({
            slug: 'phone-text-case2-t7k',
            isPuller: true,
            withdraw: 'after-take-unreadable',
          }),
        );

        then(
          'the refusal says the text was taken, names the cause and the upgrade',
          () => {
            expect(result.withdrawn?.error?.message).toContain(
              `was taken by ${GROVE_REMOTE}, but this grove can not read its receipt`,
            );
            expect(result.withdrawn?.error?.message).toContain(
              'phone spool receipt has an unknown shape',
            );
            expect(result.withdrawn?.error?.message).toContain(
              'rhx set.package.upgrade rhachet-roles-bhuild',
            );
            expect(result.withdrawn?.error?.message).not.toContain(
              'no receipt shows a take',
            );
          },
        );

        then('the out copy stays QUEUED', () => {
          expect(result.mailbox[0]!.record.status).toEqual('QUEUED');
        });
      },
    );

    when(
      '[t7i] [i014] it withdraws a text the laptop took, whose seat waits at a modal',
      () => {
        const result = useThen('the withdraw is refused', () =>
          genSendToPuller({
            slug: 'phone-text-case2-t7i',
            isPuller: true,
            withdraw: 'after-take-at-modal',
          }),
        );

        then(
          'the receipt answers, though the out copy no longer reads spooled; no push is tried',
          () => {
            expect(result.withdrawn?.error?.message).toContain(
              `was already taken by ${GROVE_REMOTE}, 40s ago`,
            );
            expect(result.withdrawn?.error?.message).not.toContain(
              'not registered',
            );
            expect(result.mailbox[0]!.record.reason).toEqual('peer at a modal');
          },
        );
      },
    );

    when(
      '[t7h] [i014] it withdraws a text the laptop refused; its receipt says REFUSED',
      () => {
        const result = useThen('the withdraw is refused as settled', () =>
          genSendToPuller({
            slug: 'phone-text-case2-t7h',
            isPuller: true,
            withdraw: 'after-refuse',
          }),
        );

        then('the refusal says the text was already REFUSED', () => {
          expect(result.withdrawn?.error?.message).toContain(
            'was already REFUSED',
          );
        });

        then('the out copy now reads REFUSED, as the receipt says', () => {
          expect(result.mailbox[0]!.record.status).toEqual('REFUSED');
        });

        then(
          "the out copy carries the receipt's reason, not the stale spool one",
          () => {
            expect(result.mailbox[0]!.record.reason).toEqual(
              'no clone answers to @:director in that tree',
            );
          },
        );
      },
    );

    when(
      '[t7f] it withdraws a spooled text after another tree of that puller pulled',
      () => {
        const result = useThen('the withdraw lands', () =>
          genSendToPuller({
            slug: 'phone-text-case2-t7f',
            isPuller: true,
            withdraw: 'after-other-tree-pull',
          }),
        );

        then('the text is withdrawn, since this tree never pulled it', () => {
          expect(result.withdrawn?.error).toBeNull();
          expect(result.spooledAfter).toEqual([]);
          expect(result.mailbox[0]!.record.status).toEqual('WITHDRAWN');
        });
      },
    );

    when(
      '[t7e] it withdraws a spooled text a reader offered but its laptop has not yet acked (E8)',
      () => {
        const result = useThen('the withdraw is refused', () =>
          genSendToPuller({
            slug: 'phone-text-case2-t7e',
            isPuller: true,
            withdraw: 'after-read',
          }),
        );

        then(
          'the refusal says the text was offered, never that it was taken; the entry and the out copy stay',
          () => {
            expect(result.withdrawn?.error?.message).toContain(
              `was offered to ${GROVE_REMOTE}, which has not answered yet`,
            );
            expect(result.withdrawn?.error?.message).not.toContain('taken');
            const uuid = result.mailbox[0]!.record.uuid;
            expect(result.spooledAfter).toEqual([`${uuid}.offered.json`]);
            expect(result.mailbox[0]!.record.status).toEqual('QUEUED');
          },
        );

        then(
          'the refusal, with no receipt to give an age, reads as its snapshot, the alias masked',
          () => {
            expect(result.withdrawn?.error?.message).not.toContain(' ago');
            expect(
              result.withdrawn?.error?.message.replace(
                /\b[0-9a-f]{8}\b/g,
                'd03e6f91',
              ),
            ).toMatchSnapshot();
          },
        );
      },
    );

    when('[t8] it carries more words than a text may hold', () => {
      const result = useThen('the send is refused', () =>
        genRefusalOfSend({
          slug: 'phone-text-case2-t8',
          into: ['@:foreman'],
          what: 'x'.repeat(8001),
          groves: [],
        }),
      );

      then('the refusal names the bound and the size, and how', () => {
        expect(result.message).toContain(
          'a text holds at most 8000 chars; this one holds 8001',
        );
        expect(result.message).toMatchSnapshot();
        expect(result.mailbox).toEqual([]);
      });
    });

    when(
      '[t9] it texts the director, unknown to it, once a human has lifted its tree meter',
      () => {
        const result = useThen(
          'the send is refused, and names one grant step',
          async () => {
            const scene = await genScene({ slug: 'phone-text-case2-t9' });
            await daoPhoneContactsUses.set({
              treeDir: scene.treeCrew,
              state: 'allowed',
            });
            const fake = genFakeSdkClone({
              rosters: scene.rosters,
              sayAs: sayReleased,
            });
            const context = asContext({
              gitRoot: scene.gitRoot,
              sdkClone: fake.sdkClone,
            });
            const error = await getError(
              setPhoneText(
                {
                  into: [DIRECTOR],
                  what: 'hi',
                  re: null,
                  self: scene.mechanic,
                },
                context,
              ),
            );
            return { message: error.message };
          },
        );

        then('the grant names only the step this clone still owes', () => {
          expect(result.message).toContain('is not a contact');
          expect(result.message).toContain(
            `grant it, as this clone: rhx phone.contacts set --address ${DIRECTOR}`,
          );
          expect(result.message).not.toContain('rhx phone.contacts.uses allow');
        });
      },
    );

    when(
      '[t10] it replies with a --re that names no text in its mailbox',
      () => {
        const result = useThen('the send is refused', async () => {
          const scene = await genScene({ slug: 'phone-text-case2-t10' });
          const fake = genFakeSdkClone({
            rosters: scene.rosters,
            sayAs: sayReleased,
          });
          const context = asContext({
            gitRoot: scene.gitRoot,
            sdkClone: fake.sdkClone,
          });
          const error = await getError(
            setPhoneText(
              {
                into: ['@:foreman'],
                what: 'got it',
                re: 'deadbeef',
                self: scene.mechanic,
              },
              context,
            ),
          );
          const mailbox = await getAllPhoneMailboxEntries({
            treeDir: scene.treeCrew,
            clone: 'mechanic',
          });
          return { message: error.message, mailbox };
        });

        then(
          'the refusal names the unknown text, and no record is written',
          () => {
            expect(result.message).toContain(
              'no text deadbeef in this mailbox',
            );
            expect(result.mailbox).toEqual([]);
          },
        );
      },
    );
  });

  given('[case3] a director who texts a group of two', () => {
    when('[t0] the group is sent', () => {
      const result = useThen('one record per peer, one group id', async () => {
        const scene = await genScene({ slug: 'phone-text-case3' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        const foreman = `phone://grove=${GROVE}/tree=${TREE_CREW}/clone=foreman`;
        await daoPhoneContacts.set({
          treeDir: scene.treeDirector,
          clone: 'director',
          addresses: [MECHANIC, foreman],
        });
        return setPhoneText(
          {
            into: [MECHANIC, foreman, MECHANIC],
            what: 'slot shape changed',
            re: null,
            self: scene.director,
          },
          context,
        );
      });

      then('two records share a group id, each with its own uuid', () => {
        expect(result.entries).toHaveLength(2);
        expect(result.entries[0]!.record.group).not.toBeNull();
        expect(result.entries[0]!.record.group).toEqual(
          result.entries[1]!.record.group,
        );
        expect(result.entries[0]!.record.uuid).not.toEqual(
          result.entries[1]!.record.uuid,
        );
      });

      then(
        'the peer named twice gets one text, and the drop is counted',
        () => {
          expect(result.duplicates).toEqual(1);
        },
      );
    });
  });

  given('[case4] a peer at a modal, then a peer that does not exist', () => {
    when('[t0] the daemon ticks over both', () => {
      const result = useThen(
        'one waits, one is refused and the sender told',
        async () => {
          const scene = await genScene({ slug: 'phone-text-case4' });
          const fake = genFakeSdkClone({
            rosters: scene.rosters,
            sayAs: (call) =>
              call.clone === 'foreman'
                ? {
                    exitCode: 2,
                    stdout: '',
                    stderr: JSON.stringify({
                      class: 'ConstraintError',
                      message: 'withheld',
                      reachState: null,
                      metadata: {
                        verdict: 'withheld',
                        reason: 'modal-holds-focus',
                      },
                    }),
                  }
                : sayReleased(call),
          });
          const context = asContext({
            gitRoot: scene.gitRoot,
            sdkClone: fake.sdkClone,
          });
          await setPhoneText(
            {
              into: ['@:foreman'],
              what: 'at a modal?',
              re: null,
              self: scene.mechanic,
            },
            context,
          );
          await setPhoneText(
            {
              into: ['@:mechanik'],
              what: 'typo peer',
              re: null,
              self: scene.mechanic,
            },
            context,
          );
          // the receiver tree reads the roster, and refuses the seat no clone answers to, unsaid
          const tally = await tick({
            treeDir: scene.treeCrew,
            treeSelf: TREE_CREW,
            context,
          });
          const mailbox = await getAllPhoneMailboxEntries({
            treeDir: scene.treeCrew,
            clone: 'mechanic',
          });
          return { tally, mailbox, said: fake.said };
        },
      );

      then(
        'the text to the peer at a modal stays QUEUED, with the reason mirrored onto the sender',
        () => {
          expect(result.tally).toEqual({ said: 0, waited: 1, settled: 1 });
          expect(result.mailbox[0]!.record.status).toEqual('QUEUED');
          expect(result.mailbox[0]!.record.reason).toEqual('peer at a modal');
        },
      );

      then(
        'the text to a peer that does not exist is REFUSED, with no say spent on it',
        () => {
          expect(result.mailbox[1]!.record.status).toEqual('REFUSED');
          expect(result.mailbox[1]!.record.reason).toEqual(
            'no clone answers to @:mechanik in that tree',
          );
          expect(result.said.map((call) => call.clone)).toEqual([
            'foreman',
            'mechanic',
          ]);
        },
      );

      then('the sender is told of the refusal in its own session', () => {
        // the uuid is minted fresh each run; pin its alias so the snapshot holds
        const notice = result.said.find((call) => call.clone === 'mechanic');
        const alias = result.mailbox[1]!.record.uuid.slice(0, 8);
        expect(notice?.what.split(alias).join('d03e6f91')).toMatchSnapshot();
      });
    });
  });

  given('[case5] a QUEUED text and a DELIVERED text', () => {
    when('[t0] each is withdrawn', () => {
      const result = useThen(
        'the QUEUED one withdraws, the DELIVERED one refuses',
        async () => {
          const scene = await genScene({ slug: 'phone-text-case5' });
          const fake = genFakeSdkClone({
            rosters: scene.rosters,
            sayAs: sayReleased,
          });
          const context = asContext({
            gitRoot: scene.gitRoot,
            sdkClone: fake.sdkClone,
          });
          const delivered = await setPhoneText(
            {
              into: ['@:foreman'],
              what: 'first',
              re: null,
              self: scene.mechanic,
            },
            context,
          );
          await tick({
            treeDir: scene.treeCrew,
            treeSelf: TREE_CREW,
            context,
          });
          const queued = await setPhoneText(
            {
              into: ['@:foreman'],
              what: 'second',
              re: null,
              self: scene.mechanic,
            },
            context,
          );
          const aliasQueued = queued.entries[0]!.record.uuid.slice(0, 8);
          const withdrawn = await delPhoneText(
            { text: aliasQueued, self: scene.mechanic },
            context,
          );
          const again = await delPhoneText(
            { text: aliasQueued, self: scene.mechanic },
            context,
          );
          const refusal = await getError(
            delPhoneText(
              {
                text: delivered.entries[0]!.record.uuid.slice(0, 8),
                self: scene.mechanic,
              },
              context,
            ),
          );
          const tally = await tick({
            treeDir: scene.treeCrew,
            treeSelf: TREE_CREW,
            context,
          });
          const inCopy = await getInCopy({
            treeDir: scene.treeCrew,
            clone: 'foreman',
            uuid: queued.entries[0]!.record.uuid,
          });
          // the uuid is minted fresh each run; pin its alias so the snapshot holds
          const aliasDelivered = delivered.entries[0]!.record.uuid.slice(0, 8);
          return {
            withdrawn,
            again,
            inCopy,
            said: fake.said,
            refusal: {
              message: refusal.message.split(aliasDelivered).join('d03e6f91'),
            },
            tally,
          };
        },
      );

      then('the QUEUED text settles WITHDRAWN', () => {
        expect(result.withdrawn.entry.record.status).toEqual('WITHDRAWN');
      });

      then('the receiver in copy is WITHDRAWN too: both copies agree', () => {
        expect(result.inCopy.record.status).toEqual('WITHDRAWN');
        expect(result.inCopy.record.reason).toEqual(
          'withdrawn by its sender; never said',
        );
      });

      then('a second withdraw is a no-op', () => {
        expect(result.again.statusBefore).toEqual('WITHDRAWN');
      });

      then('a delivered text can not be unsaid', () => {
        expect(result.refusal.message).toContain('was already DELIVERED');
        expect(result.refusal.message).toMatchSnapshot();
      });

      then('the daemon never says a WITHDRAWN text', () => {
        expect(result.tally).toEqual({ said: 0, waited: 0, settled: 0 });
        expect(result.said.map((call) => call.clone)).toEqual(['foreman']);
      });
    });
  });

  given(
    '[case6] references that name no one text, and texts not the sender to take back',
    () => {
      when('[t0] each is looked up, or withdrawn', () => {
        const result = useThen('each is refused', async () => {
          const scene = await genScene({ slug: 'phone-text-case6' });
          const MECHANIC_SELF = `phone://grove=${GROVE}/tree=${TREE_CREW}/clone=mechanic`;
          const FOREMAN_PEER = `phone://grove=${GROVE}/tree=${TREE_CREW}/clone=foreman`;
          const record = (input: {
            uuid: string;
            way: 'out' | 'in';
            status: 'QUEUED' | 'REFUSED' | 'DELIVERED';
          }) => ({
            uuid: input.uuid,
            way: input.way,
            group: null,
            re: null,
            from: input.way === 'out' ? MECHANIC_SELF : FOREMAN_PEER,
            to: input.way === 'out' ? FOREMAN_PEER : MECHANIC_SELF,
            what: 'hi',
            status: input.status,
            reason: input.status === 'REFUSED' ? 'at a modal' : null,
          });
          for (const seed of [
            {
              uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
              way: 'out' as const,
              status: 'QUEUED' as const,
            },
            {
              uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
              way: 'out' as const,
              status: 'QUEUED' as const,
            },
            {
              uuid: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
              way: 'in' as const,
              status: 'DELIVERED' as const,
            },
            {
              uuid: '9c8b7a6d-1e2f-4a3b-9c4d-5e6f7a8b9c0d',
              way: 'out' as const,
              status: 'REFUSED' as const,
            },
          ])
            await daoPhoneMailbox.gen({
              treeDir: scene.treeCrew,
              clone: 'mechanic',
              record: new PhoneTextRecord(record(seed)),
            });
          const byNumber = await getError(
            getOnePhoneTextByRef({ raw: '3', self: scene.mechanic }),
          );
          const byAlias = await getError(
            getOnePhoneTextByRef({ raw: '7f3e9a02', self: scene.mechanic }),
          );
          const byNoMatch = await getError(
            getOnePhoneTextByRef({ raw: 'abcdef01', self: scene.mechanic }),
          );
          const byFull = await getOnePhoneTextByRef({
            raw: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
            self: scene.mechanic,
          });
          const fake = genFakeSdkClone({
            rosters: scene.rosters,
            sayAs: sayReleased,
          });
          const context = asContext({
            gitRoot: scene.gitRoot,
            sdkClone: fake.sdkClone,
          });
          const delOfIn = await getError(
            delPhoneText({ text: '1a2b3c4d', self: scene.mechanic }, context),
          );
          const delOfRefused = await getError(
            delPhoneText({ text: '9c8b7a6d', self: scene.mechanic }, context),
          );
          return {
            byNumber: byNumber.message,
            byAlias: byAlias.message,
            byNoMatch: byNoMatch.message,
            byFull,
            delOfIn: delOfIn.message,
            delOfRefused: delOfRefused.message,
          };
        });

        then('a number is refused: texts go by name', () => {
          expect(result.byNumber).toMatchSnapshot();
        });

        then('a shared alias is refused, both listed by full uuid', () => {
          expect(result.byAlias).toMatchSnapshot();
        });

        then('a name that matches no text is refused, with the cure', () => {
          expect(result.byNoMatch).toContain(
            'no text abcdef01 in this mailbox',
          );
          expect(result.byNoMatch).toMatchSnapshot();
        });

        then('a text that came in can not be withdrawn by its receiver', () => {
          expect(result.delOfIn).toContain('only its sender may withdraw');
          expect(result.delOfIn).toMatchSnapshot();
        });

        then('a REFUSED text can not be withdrawn', () => {
          expect(result.delOfRefused).toContain('was already REFUSED');
          expect(result.delOfRefused).toMatchSnapshot();
        });

        then('the full uuid names exactly one', () => {
          expect(result.byFull.record.uuid).toEqual(
            '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05',
          );
        });
      });
    },
  );

  given('[case7] a withdraw that lands while the daemon is mid-say', () => {
    when('[t0] the sender withdraws mid-say', () => {
      const result = useThen(
        'the withdraw is refused; the record tells the truth',
        async () => {
          const scene = await genScene({ slug: 'phone-text-case7' });
          const fake = genFakeSdkClone({
            rosters: scene.rosters,
            sayAs: sayReleased,
          });
          const contextSend = asContext({
            gitRoot: scene.gitRoot,
            sdkClone: fake.sdkClone,
          });
          const queued = await setPhoneText(
            {
              into: ['@:foreman'],
              what: 'mid-say',
              re: null,
              self: scene.mechanic,
            },
            contextSend,
          );
          const alias = queued.entries[0]!.record.uuid.slice(0, 8);

          // the say itself fires the withdraw, as a sender would mid-say
          const withdraws: { message: string }[] = [];
          const sdkClone: PhoneContext['sdkClone'] = {
            getAllClones: fake.sdkClone.getAllClones,
            say: async (call) => {
              const error = await getError(
                delPhoneText(
                  { text: alias, self: scene.mechanic },
                  contextSend,
                ),
              );
              withdraws.push({
                message: error.message.split(alias).join('d03e6f91'),
              });
              return fake.sdkClone.say(call);
            },
          };
          const tally = await tick({
            treeDir: scene.treeCrew,
            treeSelf: TREE_CREW,
            context: asContext({ gitRoot: scene.gitRoot, sdkClone }),
          });

          // the sender's out copy reads the mirror; the claim sat on the receiver's in copy
          const after = await getOnePhoneTextByRef({
            raw: alias,
            self: scene.mechanic,
          });
          const inCopy = await getInCopy({
            treeDir: scene.treeCrew,
            clone: 'foreman',
            uuid: queued.entries[0]!.record.uuid,
          });
          const claims = [
            ...(await getClaimsOfSeat({
              treeDir: scene.treeCrew,
              clone: 'foreman',
            })),
            ...(await getClaimsOfSeat({
              treeDir: scene.treeCrew,
              clone: 'mechanic',
            })),
          ];
          return { withdraws, tally, after, inCopy, said: fake.said, claims };
        },
      );

      then('the withdraw is refused: the text is in the daemon paws', () => {
        expect(result.withdraws).toHaveLength(1);
        expect(result.withdraws[0]!.message).toContain('is mid-say right now');
        expect(result.withdraws[0]!.message).toMatchSnapshot();
      });

      then('the text settles DELIVERED, never clobbered to a lie', () => {
        expect(result.inCopy.record.status).toEqual('DELIVERED');
        expect(result.after.record.status).toEqual('DELIVERED');
        expect(result.tally).toEqual({ said: 1, waited: 0, settled: 0 });
      });

      then('it was said once', () => {
        expect(result.said).toHaveLength(1);
      });

      then('the claim is released after the settle', () => {
        expect(result.claims).toEqual([]);
      });
    });
  });

  given('[case8] a claim left behind by a dead process', () => {
    /**
     * .what = queues one text, then leaves a claim on it as a crashed holder would
     * .note = a pid far above any live one stands in for the crashed holder
     */
    const genStaleClaim = async (input: { slug: string; claim: string }) => {
      const scene = await genScene({ slug: input.slug });
      const fake = genFakeSdkClone({
        rosters: scene.rosters,
        sayAs: sayReleased,
      });
      const context = asContext({
        gitRoot: scene.gitRoot,
        sdkClone: fake.sdkClone,
      });
      const queued = await setPhoneText(
        { into: ['@:foreman'], what: 'hi', re: null, self: scene.mechanic },
        context,
      );
      // the claim sits on the receiver's `in` copy, the one the daemon claims to say it
      const inCopy = await getInCopy({
        treeDir: scene.treeCrew,
        clone: 'foreman',
        uuid: queued.entries[0]!.record.uuid,
      });
      await fs.writeFile(`${inCopy.path}.claim`, input.claim);
      return {
        scene,
        fake,
        context,
        path: inCopy.path,
        pathOut: queued.entries[0]!.path,
      };
    };

    when(
      '[t0] the dead holder was a daemon mid-say, and the daemon ticks',
      () => {
        const result = useThen(
          'the text is settled, never said twice',
          async () => {
            const { scene, fake, context, path, pathOut } = await genStaleClaim(
              {
                slug: 'phone-text-case8-say',
                claim: '4194303999 say\n',
              },
            );
            const tally = await tick({
              treeDir: scene.treeCrew,
              treeSelf: TREE_CREW,
              context,
            });
            const after = await daoPhoneMailbox.getOne({ path });
            const afterOut = await daoPhoneMailbox.getOne({ path: pathOut });
            return { tally, after, afterOut, said: fake.said };
          },
        );

        then('the text settles FAULTED with the reason, never resaid', () => {
          expect(result.tally).toEqual({ said: 0, waited: 0, settled: 1 });
          expect(result.after.record.status).toEqual('FAULTED');
          expect(result.after.record.reason).toContain('it may have been said');
        });

        then('the sender out copy reads the same fate, by the mirror', () => {
          expect(result.afterOut.record.status).toEqual('FAULTED');
          expect(result.afterOut.record.reason).toEqual(
            result.after.record.reason,
          );
        });

        then('the peer hears naught; the sender hears the failure', () => {
          expect(result.said.map((call) => call.clone)).toEqual(['mechanic']);
        });
      },
    );

    when(
      '[t1] the dead holder was a daemon mid-say, and the sender withdraws',
      () => {
        const result = useThen('the withdraw is refused', async () => {
          const { scene, context, path, pathOut } = await genStaleClaim({
            slug: 'phone-text-case8-del',
            claim: '4194303999 say\n',
          });
          const { record } = await daoPhoneMailbox.getOne({ path });
          const alias = record.uuid.slice(0, 8);
          const error = await getError(
            delPhoneText({ text: alias, self: scene.mechanic }, context),
          );
          const after = await daoPhoneMailbox.getOne({ path });
          const afterOut = await daoPhoneMailbox.getOne({ path: pathOut });
          return {
            error: { message: error.message.split(alias).join('d03e6f91') },
            after,
            afterOut,
          };
        });

        then('it can not be withdrawn as never said', () => {
          expect(result.error.message).toContain('was already FAULTED');
          expect(result.error.message).toMatchSnapshot();
          expect(result.after.record.status).toEqual('FAULTED');
          expect(result.afterOut.record.status).toEqual('FAULTED');
        });

        then('the sender out copy keeps the reason of the fault', () => {
          expect(result.afterOut.record.reason).toContain(
            'it may have been said',
          );
        });
      },
    );

    when('[t2] the dead holder was a withdraw, and the daemon ticks', () => {
      const result = useThen('the stale claim is reclaimed', async () => {
        const { scene, context } = await genStaleClaim({
          slug: 'phone-text-case8-withdraw',
          claim: '4194303999 withdraw\n',
        });
        return {
          tally: await tick({
            treeDir: scene.treeCrew,
            treeSelf: TREE_CREW,
            context,
          }),
        };
      });

      then('the text is said, not stuck behind a dead claim', () => {
        expect(result.tally).toEqual({ said: 1, waited: 0, settled: 0 });
      });
    });
  });

  given('[case9] a tick whose delivery of one text faults', () => {
    /**
     * .what = queues one text from the mechanic to the foreman
     */
    const genTwoTexts = async (input: { slug: string }) => {
      const scene = await genScene({ slug: input.slug });
      const fake = genFakeSdkClone({
        rosters: scene.rosters,
        sayAs: sayReleased,
      });
      const context = asContext({
        gitRoot: scene.gitRoot,
        sdkClone: fake.sdkClone,
      });
      const queued = await setPhoneText(
        { into: ['@:foreman'], what: 'hi', re: null, self: scene.mechanic },
        context,
      );
      const inCopy = await getInCopy({
        treeDir: scene.treeCrew,
        clone: 'foreman',
        uuid: queued.entries[0]!.record.uuid,
      });
      return {
        scene,
        fake,
        context,
        path: inCopy.path,
        pathOut: queued.entries[0]!.path,
      };
    };

    when('[t0] the roster read before the say throws', () => {
      const result = useThen('the text waits; no say is spent', async () => {
        const { scene, path, pathOut } = await genTwoTexts({
          slug: 'phone-text-case9-pre',
        });
        const said: string[] = [];
        const sdkClone: PhoneContext['sdkClone'] = {
          getAllClones: async () => {
            throw new MalfunctionError('rhachet clone list failed');
          },
          say: async (call) => {
            said.push(call.clone);
            return sayReleased(call);
          },
        };
        const tally = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context: asContext({ gitRoot: scene.gitRoot, sdkClone }),
        });
        const after = await daoPhoneMailbox.getOne({ path });
        const afterOut = await daoPhoneMailbox.getOne({ path: pathOut });
        const claims = await getClaimsOfSeat({
          treeDir: scene.treeCrew,
          clone: 'foreman',
        });
        return { tally, after, afterOut, said, claims };
      });

      then('the tick resolves; the fault is held to the one text', () => {
        expect(result.tally).toEqual({ said: 0, waited: 1, settled: 0 });
      });

      then(
        'the text is never said, and stays QUEUED with the reason named',
        () => {
          expect(result.said).toEqual([]);
          expect(result.after.record.status).toEqual('QUEUED');
          expect(result.after.record.reason).toEqual(
            'retry: rhachet clone list failed',
          );
          expect(result.afterOut.record.reason).toEqual(
            'retry: rhachet clone list failed',
          );
        },
      );

      then('its claim is released, so the next tick tries again', () => {
        expect(result.claims).toEqual([]);
      });
    });

    when('[t1] the say throws after it may have landed', () => {
      const result = useThen(
        'the text settles FAULTED, said once',
        async () => {
          const { scene, fake, context, path, pathOut } = await genTwoTexts({
            slug: 'phone-text-case9-post',
          });

          // the first say throws a fault that is not a spawn fault: the pane may have heard it
          const sdkClone: PhoneContext['sdkClone'] = {
            getAllClones: fake.sdkClone.getAllClones,
            say: async (call) => {
              if (fake.said.length === 0) {
                fake.said.push(call);
                throw new MalfunctionError('rhachet clone say timed out');
              }
              return fake.sdkClone.say(call);
            },
          };
          const contextFault = asContext({
            gitRoot: context.gitRoot,
            sdkClone,
          });
          const tally = await tick({
            treeDir: scene.treeCrew,
            treeSelf: TREE_CREW,
            context: contextFault,
          });
          const saidFirst = fake.said.map((call) => call.clone);
          const tallyAgain = await tick({
            treeDir: scene.treeCrew,
            treeSelf: TREE_CREW,
            context: contextFault,
          });
          const after = await daoPhoneMailbox.getOne({ path });
          const afterOut = await daoPhoneMailbox.getOne({ path: pathOut });
          const claims = await getClaimsOfSeat({
            treeDir: scene.treeCrew,
            clone: 'foreman',
          });
          return {
            tally,
            tallyAgain,
            after,
            afterOut,
            saidFirst,
            said: fake.said,
            claims,
          };
        },
      );

      then('the tick resolves, never throws', () => {
        expect(result.tally).toEqual({ said: 0, waited: 0, settled: 1 });
      });

      then(
        'the text settles FAULTED: it was said, and is never said again',
        () => {
          expect(result.after.record.status).toEqual('FAULTED');
          expect(result.after.record.reason).toContain(
            'said, then its settle failed',
          );
          expect(result.afterOut.record.status).toEqual('FAULTED');
          expect(result.tallyAgain).toEqual({ said: 0, waited: 0, settled: 0 });
        },
      );

      then('the foreman was asked once; the mechanic heard the failure', () => {
        expect(result.saidFirst).toEqual(['foreman', 'mechanic']);
        expect(result.said).toHaveLength(2);
      });

      then('the claim is released', () => {
        expect(result.claims).toEqual([]);
      });
    });
  });

  given('[case10] the claim a daemon takes before any write', () => {
    when('[t0] a daemon died after its claim and before its say', () => {
      const result = useThen('the text is said, never FAULTED', async () => {
        const scene = await genScene({ slug: 'phone-text-case10-prep' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        const queued = await setPhoneText(
          { into: ['@:foreman'], what: 'hi', re: null, self: scene.mechanic },
          context,
        );
        const { path } = await getInCopy({
          treeDir: scene.treeCrew,
          clone: 'foreman',
          uuid: queued.entries[0]!.record.uuid,
        });
        await fs.writeFile(`${path}.claim`, '4194303999 prep\n');
        const tally = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context,
        });
        const after = await daoPhoneMailbox.getOne({ path });
        const afterOut = await daoPhoneMailbox.getOne({
          path: queued.entries[0]!.path,
        });
        return { tally, after, afterOut };
      });

      then(
        'a stale `prep` claim is a safe retake: the text is DELIVERED',
        () => {
          expect(result.tally).toEqual({ said: 1, waited: 0, settled: 0 });
          expect(result.after.record.status).toEqual('DELIVERED');
          expect(result.afterOut.record.status).toEqual('DELIVERED');
        },
      );
    });

    when('[t1] a sender holds the withdraw claim as the receiver ticks', () => {
      const result = useThen('the daemon writes naught', async () => {
        const scene = await genScene({ slug: 'phone-text-case10-withdraw' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        await daoPhoneContacts.set({
          treeDir: scene.treeDirector,
          clone: 'director',
          addresses: [MECHANIC],
        });
        const queued = await setPhoneText(
          { into: [MECHANIC], what: 'hi', re: null, self: scene.director },
          context,
        );
        const { path } = await getInCopy({
          treeDir: scene.treeCrew,
          clone: 'mechanic',
          uuid: queued.entries[0]!.record.uuid,
        });

        // a live sender holds the withdraw claim on the receiver's in copy
        await fs.writeFile(`${path}.claim`, `${process.ppid} withdraw\n`);
        const tally = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context,
        });
        const after = await daoPhoneMailbox.getOne({ path });
        return { tally, after, said: fake.said };
      });

      then(
        'the daemon waits on the claim and writes naught, so the withdraw stands',
        () => {
          expect(result.tally).toEqual({ said: 0, waited: 1, settled: 0 });
          expect(result.after.record.status).toEqual('QUEUED');
          expect(result.after.record.reason).toEqual(null);
          expect(result.said).toEqual([]);
        },
      );
    });

    when('[t1b] the sender tree is gone as the receiver ticks', () => {
      const result = useThen(
        'the text waits, and the reason is named',
        async () => {
          const scene = await genScene({
            slug: 'phone-text-case10-sender-gone',
          });
          const fake = genFakeSdkClone({
            rosters: scene.rosters,
            sayAs: sayReleased,
          });
          const context = asContext({
            gitRoot: scene.gitRoot,
            sdkClone: fake.sdkClone,
          });
          await daoPhoneContacts.set({
            treeDir: scene.treeDirector,
            clone: 'director',
            addresses: [MECHANIC],
          });
          const queued = await setPhoneText(
            { into: [MECHANIC], what: 'hi', re: null, self: scene.director },
            context,
          );
          await fs.rm(scene.treeDirector, { recursive: true, force: true });
          const tally = await tick({
            treeDir: scene.treeCrew,
            treeSelf: TREE_CREW,
            context,
          });
          const after = await getInCopy({
            treeDir: scene.treeCrew,
            clone: 'mechanic',
            uuid: queued.entries[0]!.record.uuid,
          });
          return { tally, after, said: fake.said };
        },
      );

      then('the reach of the sender can not be read, so the text waits', () => {
        expect(result.tally).toEqual({ said: 0, waited: 1, settled: 0 });
        expect(result.after.record.status).toEqual('QUEUED');
        expect(result.after.record.reason).toEqual(
          `sender tree ${TREE_DIRECTOR} not found here`,
        );
        expect(result.said).toEqual([]);
      });
    });

    when('[t2] a sender sends two texts and the first is withheld', () => {
      const result = useThen('the second holds its place', async () => {
        const scene = await genScene({ slug: 'phone-text-case10-order' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: (call) =>
            fake.said.length === 1
              ? {
                  exitCode: 2,
                  stdout: '',
                  stderr: JSON.stringify({
                    message: 'say withheld',
                    metadata: {
                      verdict: 'withheld',
                      reason: 'modal-holds-focus',
                    },
                  }),
                }
              : sayReleased(call),
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        const first = await setPhoneText(
          { into: ['@:foreman'], what: 'one', re: null, self: scene.mechanic },
          context,
        );
        const second = await setPhoneText(
          { into: ['@:foreman'], what: 'two', re: null, self: scene.mechanic },
          context,
        );
        const tally = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context,
        });
        const afterFirst = await getInCopy({
          treeDir: scene.treeCrew,
          clone: 'foreman',
          uuid: first.entries[0]!.record.uuid,
        });
        const afterSecond = await getInCopy({
          treeDir: scene.treeCrew,
          clone: 'foreman',
          uuid: second.entries[0]!.record.uuid,
        });
        const firstOut = await daoPhoneMailbox.getOne({
          path: first.entries[0]!.path,
        });
        return { tally, afterFirst, afterSecond, firstOut, said: fake.said };
      });

      then('only the first is tried; the second waits behind it', () => {
        expect(result.said).toHaveLength(1);
        expect(result.tally).toEqual({ said: 0, waited: 2, settled: 0 });
      });

      then('both stay QUEUED, so the peer reads them in the order sent', () => {
        expect(result.afterFirst.record.status).toEqual('QUEUED');
        expect(result.afterFirst.record.reason).toEqual('peer at a modal');
        expect(result.firstOut.record.reason).toEqual('peer at a modal');
        expect(result.afterSecond.record.status).toEqual('QUEUED');
      });
    });

    when('[t3] the roster shows the peer DEAD', () => {
      const result = useThen('no say is spent', async () => {
        const scene = await genScene({ slug: 'phone-text-case10-dead' });
        const rosters = {
          ...scene.rosters,
          [scene.treeCrew]: [
            {
              serial: SERIAL_MECHANIC,
              slug: 'mechanic',
              reachState: 'LIVE' as const,
            },
            {
              serial: SERIAL_FOREMAN,
              slug: 'foreman',
              reachState: 'DEAD' as const,
            },
          ],
        };
        const fake = genFakeSdkClone({ rosters, sayAs: sayReleased });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        const queued = await setPhoneText(
          { into: ['@:foreman'], what: 'hi', re: null, self: scene.mechanic },
          context,
        );
        const tally = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context,
        });
        const after = await getInCopy({
          treeDir: scene.treeCrew,
          clone: 'foreman',
          uuid: queued.entries[0]!.record.uuid,
        });
        return { tally, after, said: fake.said };
      });

      then('the text waits with the reason, and no say is spent on it', () => {
        expect(result.said).toEqual([]);
        expect(result.tally).toEqual({ said: 0, waited: 1, settled: 0 });
        expect(result.after.record.reason).toEqual('peer clone is DEAD');
      });
    });
  });

  given('[case11] the reads a delivery makes before it claims the text', () => {
    when('[t0] the sender withdraws while the roster read is in flight', () => {
      const result = useThen(
        'the withdraw lands, and the daemon writes naught',
        async () => {
          const scene = await genScene({ slug: 'phone-text-case11-del' });
          const fake = genFakeSdkClone({
            rosters: scene.rosters,
            sayAs: sayReleased,
          });
          const contextSend = asContext({
            gitRoot: scene.gitRoot,
            sdkClone: fake.sdkClone,
          });
          const queued = await setPhoneText(
            { into: ['@:foreman'], what: 'hi', re: null, self: scene.mechanic },
            contextSend,
          );
          const alias = queued.entries[0]!.record.uuid.slice(0, 8);

          // the roster read itself fires the withdraw, as a sender would while rhachet runs
          const withdraws: string[] = [];
          const sdkClone: PhoneContext['sdkClone'] = {
            say: fake.sdkClone.say,
            getAllClones: async (call) => {
              const withdrawn = await delPhoneText(
                { text: alias, self: scene.mechanic },
                contextSend,
              );
              withdraws.push(withdrawn.entry.record.status);
              return fake.sdkClone.getAllClones(call);
            },
          };
          const tally = await tick({
            treeDir: scene.treeCrew,
            treeSelf: TREE_CREW,
            context: asContext({ gitRoot: scene.gitRoot, sdkClone }),
          });
          const after = await getInCopy({
            treeDir: scene.treeCrew,
            clone: 'foreman',
            uuid: queued.entries[0]!.record.uuid,
          });
          const afterOut = await daoPhoneMailbox.getOne({
            path: queued.entries[0]!.path,
          });
          return { withdraws, tally, after, afterOut, said: fake.said };
        },
      );

      then('the withdraw is not refused: no claim is held over a read', () => {
        expect(result.withdraws).toEqual(['WITHDRAWN']);
      });

      then('the text stays WITHDRAWN, and no say is spent', () => {
        expect(result.after.record.status).toEqual('WITHDRAWN');
        expect(result.afterOut.record.status).toEqual('WITHDRAWN');
        expect(result.said).toEqual([]);
        expect(result.tally).toEqual({ said: 0, waited: 0, settled: 1 });
      });
    });

    when('[t1] the peer is DEAD and has no slug', () => {
      const result = useThen('the text settles REFUSED', async () => {
        const scene = await genScene({ slug: 'phone-text-case11-dead' });
        const rosters = {
          ...scene.rosters,
          [scene.treeCrew]: [
            {
              serial: SERIAL_MECHANIC,
              slug: 'mechanic',
              reachState: 'LIVE' as const,
            },
            { serial: SERIAL_FOREMAN, slug: null, reachState: 'DEAD' as const },
          ],
        };
        const fake = genFakeSdkClone({ rosters, sayAs: sayReleased });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        const queued = await setPhoneText(
          {
            into: [`@:${SERIAL_FOREMAN}`],
            what: 'hi',
            re: null,
            self: scene.mechanic,
          },
          context,
        );
        const tally = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context,
        });
        const after = await getInCopy({
          treeDir: scene.treeCrew,
          clone: SERIAL_FOREMAN,
          uuid: queued.entries[0]!.record.uuid,
        });
        const afterOut = await daoPhoneMailbox.getOne({
          path: queued.entries[0]!.path,
        });
        return { tally, after, afterOut, said: fake.said };
      });

      then('it never waits for a clone that no revive can return', () => {
        expect(result.tally).toEqual({ said: 0, waited: 0, settled: 1 });
        expect(result.after.record.status).toEqual('REFUSED');
        expect(result.after.record.reason).toEqual(
          `clone ${SERIAL_FOREMAN} is DEAD and has no slug to revive under`,
        );
        expect(result.afterOut.record.reason).toEqual(
          result.after.record.reason,
        );
      });

      then('the sender alone hears of it', () => {
        expect(result.said.map((call) => call.clone)).toEqual(['mechanic']);
      });
    });

    when('[t2] the say never spawns', () => {
      const result = useThen('the text waits, then is said once', async () => {
        const scene = await genScene({ slug: 'phone-text-case11-spawn' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const queued = await setPhoneText(
          { into: ['@:foreman'], what: 'hi', re: null, self: scene.mechanic },
          asContext({ gitRoot: scene.gitRoot, sdkClone: fake.sdkClone }),
        );
        const { path } = await getInCopy({
          treeDir: scene.treeCrew,
          clone: 'foreman',
          uuid: queued.entries[0]!.record.uuid,
        });

        // the first say can not spawn rhachet at all, as on a grove out of pids
        const sdkCloneNoSpawn: PhoneContext['sdkClone'] = {
          getAllClones: fake.sdkClone.getAllClones,
          say: async () => {
            throw new MalfunctionError('could not run rhachet', {
              code: 'EAGAIN',
              spawned: false,
            });
          },
        };
        const tallyFirst = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context: asContext({
            gitRoot: scene.gitRoot,
            sdkClone: sdkCloneNoSpawn,
          }),
        });
        const afterFirst = await daoPhoneMailbox.getOne({ path });
        const tallyAgain = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context: asContext({
            gitRoot: scene.gitRoot,
            sdkClone: fake.sdkClone,
          }),
        });
        const afterAgain = await daoPhoneMailbox.getOne({ path });
        return { tallyFirst, afterFirst, tallyAgain, afterAgain };
      });

      then('a say that never ran is not FAULTED: it waits to retry', () => {
        expect(result.tallyFirst).toEqual({ said: 0, waited: 1, settled: 0 });
        expect(result.afterFirst.record.status).toEqual('QUEUED');
        expect(result.afterFirst.record.reason).toContain(
          'retry: could not run rhachet',
        );
      });

      then('the next tick says it', () => {
        expect(result.tallyAgain).toEqual({ said: 1, waited: 0, settled: 0 });
        expect(result.afterAgain.record.status).toEqual('DELIVERED');
      });
    });

    when('[t3] three texts in one tick go to one peer tree', () => {
      const result = useThen('the roster is read once', async () => {
        const scene = await genScene({ slug: 'phone-text-case11-memo' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        for (const what of ['one', 'two', 'three'])
          await setPhoneText(
            { into: ['@:foreman'], what, re: null, self: scene.mechanic },
            context,
          );
        const reads: string[] = [];
        const sdkClone: PhoneContext['sdkClone'] = {
          say: fake.sdkClone.say,
          getAllClones: async (call) => {
            reads.push(call.treeDir);
            return fake.sdkClone.getAllClones(call);
          },
        };
        const tally = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context: asContext({ gitRoot: scene.gitRoot, sdkClone }),
        });
        return { reads, tally };
      });

      then('one rhachet roster read serves every text in the tick', () => {
        expect(result.tally).toEqual({ said: 3, waited: 0, settled: 0 });
        expect(result.reads).toHaveLength(1);
      });
    });

    when('[t4] the sender mailbox holds a record a newer writer left', () => {
      const result = useThen(
        'send, look up, and withdraw still work',
        async () => {
          const scene = await genScene({ slug: 'phone-text-case11-skew' });
          const fake = genFakeSdkClone({
            rosters: scene.rosters,
            sayAs: sayReleased,
          });
          const context = asContext({
            gitRoot: scene.gitRoot,
            sdkClone: fake.sdkClone,
          });
          const first = await setPhoneText(
            {
              into: ['@:foreman'],
              what: 'one',
              re: null,
              self: scene.mechanic,
            },
            context,
          );

          // a record of a format this reader does not know, as a newer daemon would write
          const dir = join(first.entries[0]!.path, '..');
          await fs.writeFile(
            join(dir, 'text.0099.in.json'),
            JSON.stringify({ v: 2, uuid: 'future', status: 'READ' }),
          );

          const second = await setPhoneText(
            {
              into: ['@:foreman'],
              what: 'two',
              re: null,
              self: scene.mechanic,
            },
            context,
          );
          const alias = second.entries[0]!.record.uuid.slice(0, 8);
          const found = await getOnePhoneTextByRef({
            raw: alias,
            self: scene.mechanic,
          });
          const withdrawn = await delPhoneText(
            { text: alias, self: scene.mechanic },
            context,
          );
          const { unreadable } = await daoPhoneMailbox.getAllReadable({
            treeDir: scene.treeCrew,
            clone: 'mechanic',
          });
          return {
            statusSent: second.entries[0]!.record.status,
            found: found.record.uuid === second.entries[0]!.record.uuid,
            statusWithdrawn: withdrawn.entry.record.status,
            unreadable: unreadable.map((bad) =>
              bad.path.endsWith('text.0099.in.json'),
            ),
          };
        },
      );

      then('one bad record bricks none of the phone', () => {
        expect(result.statusSent).toEqual('QUEUED');
        expect(result.found).toEqual(true);
        expect(result.statusWithdrawn).toEqual('WITHDRAWN');
      });

      then('the bad record is named, never dropped in silence', () => {
        expect(result.unreadable).toEqual([true]);
      });
    });

    when('[t5] two texts in the mailbox share an alias', () => {
      const result = useThen('the alias is refused, both listed', async () => {
        const scene = await genScene({ slug: 'phone-text-case11-alias' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        const first = await setPhoneText(
          { into: ['@:foreman'], what: 'one', re: null, self: scene.mechanic },
          context,
        );
        const second = await setPhoneText(
          { into: ['@:foreman'], what: 'two', re: null, self: scene.mechanic },
          context,
        );

        // a forged record: the second text's uuid now leads with the first text's alias
        const alias = first.entries[0]!.record.uuid.slice(0, 8);
        const uuidForged = `${alias}${second.entries[0]!.record.uuid.slice(8)}`;
        const pathSecond = second.entries[0]!.path;
        const recordSecond = JSON.parse(await fs.readFile(pathSecond, 'utf8'));
        await fs.writeFile(
          pathSecond,
          JSON.stringify({ ...recordSecond, uuid: uuidForged }),
        );

        const error = await getError(
          getOnePhoneTextByRef({ raw: alias, self: scene.mechanic }),
        );
        return {
          error,
          uuidFirst: first.entries[0]!.record.uuid,
          uuidForged,
        };
      });

      then('the alias is refused as a phone refusal', () => {
        expect(isPhoneRefusal(result.error)).toEqual(true);
        expect(result.error.message).toContain(
          'matches 2 texts in this mailbox',
        );
      });

      then(
        'the refusal lists both texts by full uuid, and names the cure',
        () => {
          expect(result.error.message).toContain(result.uuidFirst);
          expect(result.error.message).toContain(result.uuidForged);
          expect(result.error.message).toContain('name one by its full uuid');
        },
      );
    });
  });

  given(
    '[case13] a seat whose clone is revived under the same slug (F24)',
    () => {
      when(
        '[t0] the director texts the mechanic, the mechanic is revived, the director texts again',
        () => {
          const result = useThen(
            'both texts reach the seat, and the seat keeps its contacts',
            async () => {
              const scene = await genScene({ slug: 'phone-text-case13' });
              const SERIAL_REVIVED = '7aa1c0de-1b2c-4d3e-8f40-5a6b7c8d9e01';
              // .note = deliberate mutation: the roster the fake reads, swapped at the revive
              const rosters = { ...scene.rosters };
              const fake = genFakeSdkClone({ rosters, sayAs: sayReleased });
              const context = asContext({
                gitRoot: scene.gitRoot,
                sdkClone: fake.sdkClone,
              });

              // the mechanic's seat is granted the director; the director may reach the mechanic
              await daoPhoneContacts.set({
                treeDir: scene.treeDirector,
                clone: 'director',
                addresses: [MECHANIC],
              });
              await daoPhoneContacts.set({
                treeDir: scene.treeCrew,
                clone: 'mechanic',
                addresses: [DIRECTOR],
              });
              await setPhoneText(
                {
                  into: [MECHANIC],
                  what: 'one',
                  re: null,
                  self: scene.director,
                },
                context,
              );
              await tick({
                treeDir: scene.treeCrew,
                treeSelf: TREE_CREW,
                context,
              });

              // the revive: the slug rebinds to a fresh serial
              rosters[scene.treeCrew] = [
                {
                  serial: SERIAL_REVIVED,
                  slug: 'mechanic',
                  reachState: 'LIVE',
                },
                { serial: SERIAL_FOREMAN, slug: 'foreman', reachState: 'LIVE' },
              ];
              const revived = new PhoneSelf({
                serial: SERIAL_REVIVED,
                treeDir: scene.treeCrew,
                address: scene.mechanic.address,
              });
              await setPhoneText(
                {
                  into: [MECHANIC],
                  what: 'two',
                  re: null,
                  self: scene.director,
                },
                context,
              );
              await tick({
                treeDir: scene.treeCrew,
                treeSelf: TREE_CREW,
                context,
              });

              // the revived clone texts the director with no re-grant
              const reply = await setPhoneText(
                { into: [DIRECTOR], what: 'back', re: null, self: revived },
                context,
              );
              const reach = await getOnePhoneReach({ self: revived }, context);
              const thread = await getAllPhoneMailboxEntries({
                treeDir: scene.treeCrew,
                clone: 'mechanic',
              });
              return { reach, thread, reply: reply.entries };
            },
          );

          then(
            'both texts sit in the seat mailbox, either side of the revive',
            () => {
              expect(
                result.thread
                  .filter((entry) => entry.record.way === 'in')
                  .map((entry) => entry.record.what),
              ).toEqual(['one', 'two']);
            },
          );

          then(
            'the revived clone keeps the seat contacts, with no re-grant',
            () => {
              expect(result.reach.contacts).toEqual([DIRECTOR]);
              expect(result.reply[0]!.record.status).toEqual('QUEUED');
            },
          );
        },
      );
    },
  );

  given('[case14] a contact revoked while a text to it waits', () => {
    when('[t0] the daemon ticks after the revoke', () => {
      const result = useThen(
        'the text settles REFUSED, never said',
        async () => {
          const scene = await genScene({ slug: 'phone-text-case14' });
          const fake = genFakeSdkClone({
            rosters: scene.rosters,
            sayAs: sayReleased,
          });
          const context = asContext({
            gitRoot: scene.gitRoot,
            sdkClone: fake.sdkClone,
          });
          await daoPhoneContacts.set({
            treeDir: scene.treeDirector,
            clone: 'director',
            addresses: [MECHANIC],
          });
          const queued = await setPhoneText(
            { into: [MECHANIC], what: 'hi', re: null, self: scene.director },
            context,
          );

          // the booter revokes before the daemon reaches the text
          await daoPhoneContacts.set({
            treeDir: scene.treeDirector,
            clone: 'director',
            addresses: [],
          });
          // the receiver's tree reads the revoke from the sender's own seat
          const tally = await tick({
            treeDir: scene.treeCrew,
            treeSelf: TREE_CREW,
            context,
          });
          const after = await daoPhoneMailbox.getOne({
            path: queued.entries[0]!.path,
          });
          const afterIn = await getInCopy({
            treeDir: scene.treeCrew,
            clone: 'mechanic',
            uuid: queued.entries[0]!.record.uuid,
          });
          return { tally, after, afterIn, said: fake.said };
        },
      );

      then('the revoke holds for the life of the text', () => {
        expect(result.afterIn.record.status).toEqual('REFUSED');
        expect(result.after.record.status).toEqual('REFUSED');
        expect(result.after.record.reason).toEqual(
          `${MECHANIC} is no longer a contact of ${DIRECTOR}`,
        );
        expect(result.afterIn.record.reason).toEqual(
          result.after.record.reason,
        );
        expect(result.tally).toEqual({ said: 0, waited: 0, settled: 1 });
      });

      then(
        'only the fail notice is said, to the sender; the peer hears naught',
        () => {
          expect(result.said.map((call) => call.clone)).toEqual(['director']);
        },
      );
    });
  });

  given('[case15] a stop that lands before the tick reaches a text', () => {
    when('[t0] the daemon ticks with its stop already set', () => {
      const result = useThen('no text is said', async () => {
        const scene = await genScene({ slug: 'phone-text-case15' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        const queued = await setPhoneText(
          { into: ['@:foreman'], what: 'hi', re: null, self: scene.mechanic },
          context,
        );
        const tally = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context,
          isStopped: true,
        });
        const after = await getInCopy({
          treeDir: scene.treeCrew,
          clone: 'foreman',
          uuid: queued.entries[0]!.record.uuid,
        });
        return { tally, after, said: fake.said };
      });

      then('the stop bites at the next text: it stays QUEUED, unsaid', () => {
        expect(result.said).toEqual([]);
        expect(result.tally).toEqual({ said: 0, waited: 0, settled: 0 });
        expect(result.after.record.status).toEqual('QUEUED');
      });
    });
  });

  given('[case16] a director who texts a group, then the group by name', () => {
    when('[t0] the director texts two peers, then --into group:<alias>', () => {
      const result = useThen('one group, in every member seat', async () => {
        const scene = await genScene({ slug: 'phone-text-case16' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        await daoPhoneContacts.set({
          treeDir: scene.treeDirector,
          clone: 'director',
          addresses: [MECHANIC, FOREMAN],
        });
        const first = await setPhoneText(
          {
            into: [MECHANIC, FOREMAN],
            what: 'slot shape changed',
            re: null,
            self: scene.director,
          },
          context,
        );
        const alias = first.group!.uuid.slice(0, 8);
        const second = await setPhoneText(
          {
            into: [`group:${alias}`],
            what: 'and the cutoff is 5pm',
            re: null,
            self: scene.director,
          },
          context,
        );
        const seats = [
          { treeDir: scene.treeDirector, clone: 'director' },
          { treeDir: scene.treeCrew, clone: 'mechanic' },
          { treeDir: scene.treeCrew, clone: 'foreman' },
        ];
        const groupsBySeat = await Promise.all(
          seats.map((seat) => daoPhoneGroup.getAll(seat)),
        );
        const filesBySeat = await Promise.all(
          seats.map(async (seat) =>
            (await fs.readdir(getDirOfSeat(seat))).filter((name) =>
              name.startsWith('group.'),
            ),
          ),
        );
        const inCopies = await Promise.all(
          [...first.entries, ...second.entries].map((entry) =>
            getInCopy({
              treeDir: scene.treeCrew,
              clone: entry.record.to === MECHANIC ? 'mechanic' : 'foreman',
              uuid: entry.record.uuid,
            }),
          ),
        );
        return {
          first,
          second,
          groupsBySeat,
          filesBySeat,
          inCopies,
          treeCrew: scene.treeCrew,
        };
      });

      then('the group names the sender first, then each peer', () => {
        expect(result.first.group!.members).toEqual([
          DIRECTOR,
          MECHANIC,
          FOREMAN,
        ]);
      });

      then('every member seat holds the group as group.<uuid>.json', () => {
        const file = `group.${result.first.group!.uuid}.json`;
        expect(result.filesBySeat).toEqual([[file], [file], [file]]);
        for (const groups of result.groupsBySeat)
          expect(groups.map((group) => group.uuid)).toEqual([
            result.first.group!.uuid,
          ]);
        expect(result.groupsBySeat[1]![0]!.members).toEqual(
          result.first.group!.members,
        );
      });

      then('each text carries the group uuid, on both of its copies', () => {
        const uuid = result.first.group!.uuid;
        expect(result.first.entries).toHaveLength(2);
        for (const entry of [...result.first.entries, ...result.second.entries])
          expect(entry.record.group).toEqual(uuid);
        for (const entry of result.inCopies)
          expect(entry.record.group).toEqual(uuid);
      });

      then('the send names one receiver tree to wake', () => {
        expect(result.first.treeDirsToWake).toEqual([result.treeCrew]);
      });

      then('--into group:<alias> texts every member but the sender', () => {
        expect(result.second.group!.uuid).toEqual(result.first.group!.uuid);
        expect(result.second.entries.map((entry) => entry.record.to)).toEqual([
          MECHANIC,
          FOREMAN,
        ]);
        expect(result.second.entries.map((entry) => entry.record.from)).toEqual(
          [DIRECTOR, DIRECTOR],
        );
      });

      then('the named group mints no second group file', () => {
        expect(result.filesBySeat[0]).toHaveLength(1);
      });
    });

    when('[t1] a group named by a bad ref, and a group with a peer', () => {
      const result = useThen('each is refused', async () => {
        const scene = await genScene({ slug: 'phone-text-case16-refuse' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        const noGroup = await getError(
          setPhoneText(
            {
              into: ['group:7f3e9a02'],
              what: 'hi',
              re: null,
              self: scene.mechanic,
            },
            context,
          ),
        );
        const badRef = await getError(
          setPhoneText(
            {
              into: ['group:nope'],
              what: 'hi',
              re: null,
              self: scene.mechanic,
            },
            context,
          ),
        );
        const mixed = await getError(
          setPhoneText(
            {
              into: ['group:7f3e9a02', '@:foreman'],
              what: 'hi',
              re: null,
              self: scene.mechanic,
            },
            context,
          ),
        );
        return {
          noGroup: noGroup.message,
          badRef: badRef.message,
          mixed: mixed.message,
        };
      });

      then('a group no seat holds is refused', () => {
        expect(result.noGroup).toContain('no group 7f3e9a02 holds this clone');
      });

      then('a ref that names no group is refused', () => {
        expect(result.badRef).toContain('is not a group reference');
      });

      then('a group and a peer in one send is refused', () => {
        expect(result.mixed).toContain('not both');
      });
    });
  });

  given('[case17] a group of three trees answers a group text', () => {
    when('[t0] the mechanic replies with --re and no --into', () => {
      const result = useThen('the whole group is reached', async () => {
        const scene = await genScene({ slug: 'phone-text-case17' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });
        await daoPhoneContacts.set({
          treeDir: scene.treeDirector,
          clone: 'director',
          addresses: [MECHANIC, SCOUT],
        });

        // before the group, the scout is no one the mechanic may reach
        const refusedBefore = await getError(
          setPhoneText(
            { into: [SCOUT], what: 'hi', re: null, self: scene.mechanic },
            context,
          ),
        );

        // the director texts the mechanic and the scout, on two trees
        const first = await setPhoneText(
          {
            into: [MECHANIC, SCOUT],
            what: 'ratings ship friday',
            re: null,
            self: scene.director,
          },
          context,
        );
        const tallyCrew = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context,
        });
        const tallyScout = await tick({
          treeDir: scene.treeScout,
          treeSelf: TREE_SCOUT,
          context,
        });

        // the mechanic has no contact, and never heard from the scout: only the group admits it
        const refusedAlone = await getError(
          setPhoneText(
            { into: [SCOUT], what: 'psst', re: null, self: scene.mechanic },
            context,
          ),
        );
        const reply = await setPhoneText(
          {
            into: [],
            what: 'friday works',
            re: first.entries[0]!.record.uuid.slice(0, 8),
            self: scene.mechanic,
          },
          context,
        );
        const tallyScoutAgain = await tick({
          treeDir: scene.treeScout,
          treeSelf: TREE_SCOUT,
          context,
        });
        const tallyDirector = await tick({
          treeDir: scene.treeDirector,
          treeSelf: TREE_DIRECTOR,
          context,
        });

        // the mechanic answers the sender alone: one peer, so no group rides it
        const alone = await setPhoneText(
          {
            into: [DIRECTOR],
            what: 'just you',
            re: first.entries[0]!.record.uuid.slice(0, 8),
            self: scene.mechanic,
          },
          context,
        );
        const scoutThread = await getAllPhoneMailboxEntries({
          treeDir: scene.treeScout,
          clone: 'scout',
        });
        const mechanicOut = await getAllPhoneMailboxEntries({
          treeDir: scene.treeCrew,
          clone: 'mechanic',
        });
        return {
          refusedBefore: refusedBefore.message,
          refusedAlone: refusedAlone.message,
          first,
          reply,
          alone,
          tallyCrew,
          tallyScout,
          tallyScoutAgain,
          tallyDirector,
          scoutThread,
          mechanicOut,
          said: fake.said,
        };
      });

      then('the scout is unreachable before any group holds it', () => {
        expect(result.refusedBefore).toContain('is not a contact');
      });

      then(
        'a lone text to a group mate is refused: the group alone reaches it',
        () => {
          expect(result.refusedAlone).toContain('is not a contact');
        },
      );

      then('the reply reaches the director and the scout, on the group', () => {
        expect(result.reply.group!.uuid).toEqual(result.first.group!.uuid);
        expect(result.reply.entries.map((entry) => entry.record.to)).toEqual([
          DIRECTOR,
          SCOUT,
        ]);
        for (const entry of result.reply.entries) {
          expect(entry.record.group).toEqual(result.first.group!.uuid);
          expect(entry.record.re).toEqual(result.first.entries[0]!.record.uuid);
        }
      });

      then(
        'each receiver tree says its own text: the group mate is delivered',
        () => {
          expect(result.tallyCrew).toEqual({ said: 1, waited: 0, settled: 0 });
          expect(result.tallyScout).toEqual({ said: 1, waited: 0, settled: 0 });
          expect(result.tallyScoutAgain).toEqual({
            said: 1,
            waited: 0,
            settled: 0,
          });
          expect(result.tallyDirector).toEqual({
            said: 1,
            waited: 0,
            settled: 0,
          });
          expect(
            result.scoutThread.map((entry) => [
              entry.record.from,
              entry.record.status,
            ]),
          ).toEqual([
            [DIRECTOR, 'DELIVERED'],
            [MECHANIC, 'DELIVERED'],
          ]);
        },
      );

      then('the reply to the sender alone rides no group', () => {
        expect(result.alone.group).toBeNull();
        expect(result.alone.entries).toHaveLength(1);
        expect(result.alone.entries[0]!.record.group).toBeNull();
      });

      then('the said group text names its group and both reply forms', () => {
        const said = result.said.find((call) => call.clone === 'scout');
        const alias = result.first.group!.uuid.slice(0, 8);
        expect(said?.what).toContain(`to group:${alias}`);
        expect(said?.what).toContain(
          'the whole group: rhx phone.text set --re',
        );
        expect(said?.what).toContain(
          'the sender alone: rhx phone.text set --into',
        );
      });
    });
  });

  given('[case18] a group with a member on another grove', () => {
    /**
     * .what = the director texts the mechanic and a remote peer, as a contact of both
     */
    const genSendGroupAcrossGrove = async (input: {
      slug: string;
      answerOf: (call: GroveCall) => Record<string, unknown>;
    }) => {
      const scene = await genScene({ slug: input.slug });
      const forestDir = join(scene.gitRoot, '.git.forest');
      await fs.mkdir(join(forestDir, 'groves'), { recursive: true });
      await fs.writeFile(
        join(forestDir, 'groves', `${GROVE_REMOTE}.json`),
        '{}',
      );
      await daoPhoneContacts.set({
        treeDir: scene.treeDirector,
        clone: 'director',
        addresses: [MECHANIC, DIRECTOR_REMOTE],
      });
      const fake = genFakeSdkClone({
        rosters: scene.rosters,
        sayAs: sayReleased,
      });
      const grove = genFakeSdkGrove({ answerOf: input.answerOf });
      const context = asContext({
        gitRoot: scene.gitRoot,
        sdkClone: fake.sdkClone,
        sdkGrove: grove.sdkGrove,
      });
      const outcome = await setPhoneText(
        {
          into: [MECHANIC, DIRECTOR_REMOTE],
          what: 'all hands',
          re: null,
          self: scene.director,
        },
        context,
      ).then(
        (sent) => ({ sent, error: null }),
        (error: Error) => ({ sent: null, error }),
      );
      const mailbox = await getAllPhoneMailboxEntries({
        treeDir: scene.treeDirector,
        clone: 'director',
      });
      const mechanicMailbox = await getAllPhoneMailboxEntries({
        treeDir: scene.treeCrew,
        clone: 'mechanic',
      });
      return { ...outcome, mailbox, mechanicMailbox, calls: grove.calls };
    };

    when('[t0] the peer grove takes the group and the text', () => {
      const result = useThen('the group lands before the texts', () =>
        genSendGroupAcrossGrove({
          slug: 'phone-text-case18',
          answerOf: answerOfGroveHealthy,
        }),
      );

      then('the group is put on the peer grove first, then its text', () => {
        expect(result.calls.map((call) => call.verb)).toEqual(['put', 'put']);
        expect(
          result.calls.map((call) => {
            const payload: Record<string, unknown> = { ...call.payload };
            return payload.kind;
          }),
        ).toEqual(['group', 'text']);
        expect(result.calls[0]).toMatchObject({
          grove: GROVE_REMOTE,
          tree: 'notebook',
          payload: {
            kind: 'group',
            clone: 'director',
            group: { uuid: result.sent!.group!.uuid },
          },
        });
      });

      then(
        'both out copies wait QUEUED, and only the local tree is woke',
        () => {
          expect(result.mailbox.map((entry) => entry.record.status)).toEqual([
            'QUEUED',
            'QUEUED',
          ]);
          expect(
            result.mechanicMailbox.map((entry) => entry.record.way),
          ).toEqual(['in']);
          expect(result.sent!.treeDirsToWake).toHaveLength(1);
        },
      );
    });

    when('[t1] the peer grove does not take the group record', () => {
      const result = useThen('the send fails loud, before any text', () =>
        genSendGroupAcrossGrove({
          slug: 'phone-text-case18-refuse',
          answerOf: () => ({ outcome: 'NO_TREE' }),
        }),
      );

      then('the send throws, and no text is written anywhere', () => {
        expect(result.error?.message).toContain(
          'a group record did not land on its grove',
        );
        expect(result.mailbox).toEqual([]);
        expect(result.mechanicMailbox).toEqual([]);
      });
    });
  });

  given('[case19] a text held for a clone that stops', () => {
    when('[t0] the clone stops, and stops again', () => {
      const result = useThen('the held text is told once', async () => {
        const scene = await genScene({ slug: 'phone-text-case19' });
        const fake = genFakeSdkClone({
          rosters: scene.rosters,
          sayAs: sayReleased,
        });
        const context = asContext({
          gitRoot: scene.gitRoot,
          sdkClone: fake.sdkClone,
        });

        // the first text is said by the daemon; the second is held when the clone stops
        const delivered = await setPhoneText(
          { into: ['@:foreman'], what: 'one', re: null, self: scene.mechanic },
          context,
        );
        await tick({ treeDir: scene.treeCrew, treeSelf: TREE_CREW, context });
        const held = await setPhoneText(
          { into: ['@:foreman'], what: 'two', re: null, self: scene.mechanic },
          context,
        );
        const toldFirst = await setPhoneTextsToldAtStop(
          { self: scene.foreman },
          context,
        );
        const toldAgain = await setPhoneTextsToldAtStop(
          { self: scene.foreman },
          context,
        );
        const tallyAfter = await tick({
          treeDir: scene.treeCrew,
          treeSelf: TREE_CREW,
          context,
        });
        const outHeld = await daoPhoneMailbox.getOne({
          path: held.entries[0]!.path,
        });
        const outDelivered = await daoPhoneMailbox.getOne({
          path: delivered.entries[0]!.path,
        });
        return {
          toldFirst,
          toldAgain,
          tallyAfter,
          outHeld,
          outDelivered,
          said: fake.said,
          uuidHeld: held.entries[0]!.record.uuid,
        };
      });

      then('only the held text is told, and a second stop tells none', () => {
        expect(result.toldFirst.told.map((entry) => entry.record.uuid)).toEqual(
          [result.uuidHeld],
        );
        expect(result.toldFirst.told[0]!.record.status).toEqual('DELIVERED');
        expect(result.toldFirst.told[0]!.record.reason).toEqual(
          'told at stop, by the onStop hook',
        );
        expect(result.toldAgain.told).toEqual([]);
      });

      then('the sender out copy reads DELIVERED by the mirror', () => {
        expect(result.outHeld.record.status).toEqual('DELIVERED');
        expect(result.outHeld.record.reason).toEqual(
          'told at stop, by the onStop hook',
        );
        expect(result.outDelivered.record.status).toEqual('DELIVERED');
      });

      then('the daemon says naught of a text already told', () => {
        expect(result.tallyAfter).toEqual({ said: 0, waited: 0, settled: 0 });
        expect(result.said.map((call) => call.clone)).toEqual(['foreman']);
      });
    });
  });
});
