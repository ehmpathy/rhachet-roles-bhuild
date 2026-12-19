import { promises as fs } from 'fs';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import type { RhachetCloneSayRaw } from '@src/access/sdks/sdkRhachetClone';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import type { PhoneDaemonContext } from '../daemon/PhoneDaemonContext';
import { asPhoneWakeRecord } from './asPhoneWakeRecord';
import { setPhoneWakeDelivery } from './setPhoneWakeDelivery';

const GROVE = 'bert-laptop';
const TREE = 'svc-lessons.beav.feat-book-a-lesson';
const SERIAL_DIRECTOR = '4c1e8b27-9a0f-4d2e-8b31-6f7a0c5d2e19';
const POST = { slug: 'swell-alert', saidAt: 'said-at-key', author: 'bert' };

/**
 * .what = how the spied say behaves
 * .note = `landed` returns a released say; `fault` throws after the call ran; `unspawned` throws a
 *         fault the sdk raises only when the call never spawned; `defect` throws a TypeError, a
 *         shape no fault allowlist admits; `withheld` returns a say the seat's modal kept back;
 *         `unconfirmed` returns a say whose verdict confirms no delivery
 */
type SayBehavior =
  | 'landed'
  | 'fault'
  | 'unspawned'
  | 'defect'
  | 'withheld'
  | 'unconfirmed';

/**
 * .what = a temp tree with one QUEUED wake for the director
 */
const genScene = async (input: {
  slug: string;
  seen: string | null;
  seat?: string;
}): Promise<{ gitRoot: string; treeDir: string }> => {
  const gitRoot = genTempDir({ slug: input.slug });
  const treeDir = join(gitRoot, 'sandpine', '_worktrees', TREE);
  await fs.mkdir(treeDir, { recursive: true });
  await fs.writeFile(join(treeDir, '.git'), 'gitdir: elsewhere\n');
  await daoPhoneMailbox.gen({
    treeDir,
    clone: input.seat ?? 'director',
    record: asPhoneWakeRecord({
      uuid: '7f3e9a02-0000-4000-8000-000000000000',
      grove: GROVE,
      tree: TREE,
      seat: input.seat ?? 'director',
      post: POST,
    }),
  });
  if (input.seen !== null) {
    const dir = join(treeDir, '.agent', '.bulletin');
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(join(dir, `seen.${SERIAL_DIRECTOR}`), `${input.seen}\n`);
  }
  return { gitRoot, treeDir };
};

/**
 * .what = a daemon context whose roster has the director at a given reach, and whose say is spied
 * .fake = the `rhx clone list` / `rhx clone say` boundary (sdkClone) alone; the inbox, the claim,
 *         the seen mark, and the record writes are real. the grove throws, since a wake never
 *         leaves its grove (F18)
 * .real = sdkRhachetClone.integration.test.ts drives real rhachet; the say into a live pane is the
 *         byhand playtest (F11)
 */
const asContext = (input: {
  gitRoot: string;
  reachState: PhoneTreeClone['reachState'] | null;
  sayBehavior: SayBehavior;
  says: string[];
  slug?: string | null;
  rosterFault?: Error | null;
}): PhoneDaemonContext => ({
  gitRoot: input.gitRoot,
  forestDir: join(input.gitRoot, '.git.forest'),
  groveSelf: GROVE,
  sdkGrove: {
    call: async () => {
      throw new MalfunctionError('this grove must not be called', {
        hint: 'a wake is delivered within its own tree',
      });
    },
  },
  sdkClone: {
    getAllClones: async () => {
      if (input.rosterFault) throw input.rosterFault;
      return input.reachState === null
        ? []
        : [
            {
              serial: SERIAL_DIRECTOR,
              slug: input.slug === undefined ? 'director' : input.slug,
              reachState: input.reachState,
            },
          ];
    },
    say: async (call: { what: string }): Promise<RhachetCloneSayRaw> => {
      if (input.sayBehavior === 'unspawned')
        throw new MalfunctionError('rhachet clone say did not spawn', {
          spawned: false,
          hint: "the scene's sayBehavior is 'unspawned'; use 'landed' for a say that lands",
        });
      input.says.push(call.what);
      if (input.sayBehavior === 'defect')
        throw new TypeError('cannot read verdict of undefined');
      if (input.sayBehavior === 'fault')
        throw new MalfunctionError('rhachet clone say exited mid-flight', {
          spawned: true,
          hint: "the scene's sayBehavior is 'fault'; use 'landed' for a say that lands",
        });
      if (input.sayBehavior === 'withheld')
        return {
          exitCode: 2,
          stdout: '',
          stderr: JSON.stringify({
            message: 'say withheld',
            metadata: { verdict: 'withheld', reason: 'modal-holds-focus' },
          }),
        };
      if (input.sayBehavior === 'unconfirmed')
        return {
          exitCode: 0,
          stdout: JSON.stringify({ delivered: false, verdict: 'lost' }),
          stderr: '',
        };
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
  log: () => undefined,
});

/**
 * .what = the director's one wake, as it lies in the inbox now
 */
const getOneWakeEntry = async (input: { treeDir: string; seat?: string }) => {
  const [entry] = await getAllPhoneMailboxEntries({
    treeDir: input.treeDir,
    clone: input.seat ?? 'director',
  });
  if (!entry)
    throw new MalfunctionError('the scene has no wake', {
      treeDir: input.treeDir,
      hint: 'genScene must drop one wake for the director',
    });
  return entry;
};

/**
 * .what = one tick's delivery of the director's wake
 */
const deliverOnce = async (input: {
  scene: { gitRoot: string; treeDir: string };
  reachState: PhoneTreeClone['reachState'] | null;
  sayBehavior?: SayBehavior;
  seat?: string;
  slug?: string | null;
  rosterFault?: Error | null;
}) => {
  const says: string[] = [];
  const seat = input.seat ?? 'director';
  const entry = await getOneWakeEntry({ treeDir: input.scene.treeDir, seat });
  const fate = await setPhoneWakeDelivery(
    { entry, clone: seat, treeDir: input.scene.treeDir },
    asContext({
      gitRoot: input.scene.gitRoot,
      reachState: input.reachState,
      sayBehavior: input.sayBehavior ?? 'landed',
      says,
      slug: input.slug,
      rosterFault: input.rosterFault ?? null,
    }),
  );
  const after = await getOneWakeEntry({ treeDir: input.scene.treeDir, seat });
  const claimAct = await daoPhoneMailbox.getClaimAct({ path: after.path });
  return { fate, says, record: after.record, claimAct };
};

describe('setPhoneWakeDelivery', () => {
  given('[case1] an idle director that has not seen the post', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen('it says the wake', async () =>
        deliverOnce({
          scene: await genScene({ slug: 'phone-wake-case1', seen: null }),
          reachState: 'LIVE',
        }),
      );
      then('the wake is said once, as one line that names the post', () => {
        expect(result.fate).toEqual('said');
        expect(result.says.length).toEqual(1);
        expect(result.says[0]).toContain('swell-alert');
      });
      then('the wake settles DELIVERED, and its claim is released', () => {
        expect(result.record.status).toEqual('DELIVERED');
        expect(result.claimAct).toEqual(null);
      });
    });
  });

  given('[case2] a director whose own hook showed the post first', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen('it settles the wake moot', async () =>
        deliverOnce({
          scene: await genScene({
            slug: 'phone-wake-case2',
            seen: `${POST.slug}|${POST.saidAt}`,
          }),
          reachState: 'LIVE',
        }),
      );
      then('naught is said', () => {
        expect(result.says).toEqual([]);
      });
      then('the wake settles DELIVERED, moot', () => {
        expect(result.record.status).toEqual('DELIVERED');
        expect(result.record.reason).toContain('moot');
      });
    });
  });

  given('[case3] a director whose pane is deaf', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen('it waits', async () =>
        deliverOnce({
          scene: await genScene({ slug: 'phone-wake-case3', seen: null }),
          reachState: 'DEAF',
        }),
      );
      then('naught is said and the wake stays QUEUED', () => {
        expect(result.fate).toEqual('waited');
        expect(result.says).toEqual([]);
        expect(result.record.status).toEqual('QUEUED');
      });
      then('the wake names why it waits, on its own record', () => {
        expect(result.record.reason).toEqual(
          'the seat is DEAF; it waits for a live pane',
        );
      });
    });
  });

  given('[case4] a director gone from the roster', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen('it settles the wake', async () =>
        deliverOnce({
          scene: await genScene({ slug: 'phone-wake-case4', seen: null }),
          reachState: null,
        }),
      );
      then('naught is said and the wake settles REFUSED', () => {
        expect(result.says).toEqual([]);
        expect(result.record.status).toEqual('REFUSED');
        expect(result.record.reason).toContain('next start reads the board');
      });
    });
  });

  given('[case5] a director whose pane is DEAD', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen('it settles the wake', async () =>
        deliverOnce({
          scene: await genScene({ slug: 'phone-wake-case5', seen: null }),
          reachState: 'DEAD',
        }),
      );
      then('naught is said and the wake settles REFUSED', () => {
        expect(result.says).toEqual([]);
        expect(result.record.status).toEqual('REFUSED');
      });
    });
  });

  given('[case6] a wake whose prior daemon died mid-say', () => {
    when('[t0] the next daemon delivers the wake', () => {
      const result = useThen('it settles the wake unsaid', async () => {
        const scene = await genScene({ slug: 'phone-wake-case6', seen: null });

        // a claim file that names no live pid is stale, and its act reads as `say`
        const entry = await getOneWakeEntry({ treeDir: scene.treeDir });
        await fs.writeFile(`${entry.path}.claim`, '{}\n');
        return deliverOnce({ scene, reachState: 'LIVE' });
      });
      then('naught is said again', () => {
        expect(result.says).toEqual([]);
      });
      then('the wake settles FAULTED, and says why', () => {
        expect(result.fate).toEqual('settled');
        expect(result.record.status).toEqual('FAULTED');
        expect(result.record.reason).toContain('not said again');
      });
    });
  });

  given('[case7] a say that ran, then threw', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen(
        'it settles the wake, never to say it again',
        async () =>
          deliverOnce({
            scene: await genScene({ slug: 'phone-wake-case7', seen: null }),
            reachState: 'LIVE',
            sayBehavior: 'fault',
          }),
      );
      then('the fault stays with this wake; the tick is not aborted', () => {
        expect(result.fate).toEqual('settled');
      });
      then('the wake settles FAULTED, since the say may have landed', () => {
        expect(result.says.length).toEqual(1);
        expect(result.record.status).toEqual('FAULTED');
        expect(result.record.reason).toContain('not said again');
      });
      then('its claim is released', () => {
        expect(result.claimAct).toEqual(null);
      });
    });
  });

  given('[case8] a say that never spawned', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen('it leaves the wake to the next tick', async () =>
        deliverOnce({
          scene: await genScene({ slug: 'phone-wake-case8', seen: null }),
          reachState: 'LIVE',
          sayBehavior: 'unspawned',
        }),
      );
      then('the wake waits QUEUED, since no say could have landed', () => {
        expect(result.fate).toEqual('waited');
        expect(result.says).toEqual([]);
        expect(result.record.status).toEqual('QUEUED');
      });
      then('its claim is released', () => {
        expect(result.claimAct).toEqual(null);
      });
    });
  });

  given('[case9] a text that is no wake', () => {
    when('[t0] it reaches the wake path', () => {
      then('it fails loud, as a defect of the caller', async () => {
        const error = await getError(
          setPhoneWakeDelivery(
            {
              entry: {
                path: '/nowhere',
                record: new PhoneTextRecord({
                  ...asPhoneWakeRecord({
                    uuid: '7f3e9a02-0000-4000-8000-000000000001',
                    grove: GROVE,
                    tree: TREE,
                    seat: 'director',
                    post: POST,
                  }),
                  from: `phone://grove=${GROVE}/tree=${TREE}/clone=mechanic`,
                }),
              },
              clone: 'director',
              treeDir: '/nowhere',
            },
            asContext({
              gitRoot: '/nowhere',
              reachState: 'LIVE',
              sayBehavior: 'landed',
              says: [],
            }),
          ),
        );
        expect(error).toBeInstanceOf(MalfunctionError);
        expect(error.message).toContain('no wake reached the wake path');
      });
    });
  });

  given(
    '[case10] an idle seat with no slug, its wake addressed by serial',
    () => {
      when('[t0] the daemon delivers the wake', () => {
        const result = useThen('it says the wake', async () =>
          deliverOnce({
            scene: await genScene({
              slug: 'phone-wake-case10',
              seen: null,
              seat: SERIAL_DIRECTOR,
            }),
            reachState: 'LIVE',
            seat: SERIAL_DIRECTOR,
            slug: null,
          }),
        );
        then('the seat is found by its serial, and the wake is said', () => {
          expect(result.fate).toEqual('said');
          expect(result.says.length).toEqual(1);
          expect(result.record.status).toEqual('DELIVERED');
        });
      });
    },
  );

  given('[case11] a say that throws a defect', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen('it halts loud', async () => {
        const scene = await genScene({ slug: 'phone-wake-case11', seen: null });
        const error = await getError(
          deliverOnce({ scene, reachState: 'LIVE', sayBehavior: 'defect' }),
        );
        const after = await getOneWakeEntry({ treeDir: scene.treeDir });
        const claimAct = await daoPhoneMailbox.getClaimAct({
          path: after.path,
        });
        return { error, record: after.record, claimAct };
      });
      then('the defect is thrown, never settled as a fault', () => {
        expect(result.error).toBeInstanceOf(TypeError);
        expect(result.record.status).toEqual('QUEUED');
      });
      then(
        'the claim still reads `say`, so no next daemon says it twice',
        () => {
          expect(result.claimAct).toEqual('say');
        },
      );
    });
  });

  given('[case12] a caller-fixable fault before the say', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen('it settles the wake', async () =>
        deliverOnce({
          scene: await genScene({ slug: 'phone-wake-case12', seen: null }),
          reachState: 'LIVE',
          rosterFault: new ConstraintError('this tree has no roster', {
            hint: 'bind the tree to a crew',
          }),
        }),
      );
      then(
        'naught is said, and the wake settles REFUSED, as a text would',
        () => {
          expect(result.fate).toEqual('settled');
          expect(result.says).toEqual([]);
          expect(result.record.status).toEqual('REFUSED');
          expect(result.record.reason).toContain('this tree has no roster');
        },
      );
      then('its claim is released', () => {
        expect(result.claimAct).toEqual(null);
      });
    });
  });

  given('[case13] a seat whose modal keeps the say back', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen('it leaves the wake to the next tick', async () =>
        deliverOnce({
          scene: await genScene({ slug: 'phone-wake-case13', seen: null }),
          reachState: 'LIVE',
          sayBehavior: 'withheld',
        }),
      );
      then('the wake waits QUEUED, its reason named', () => {
        expect(result.fate).toEqual('waited');
        expect(result.record.status).toEqual('QUEUED');
        expect(result.record.reason).toEqual('peer at a modal');
      });
      then('its claim is released, and reads `prep` no more', () => {
        expect(result.claimAct).toEqual(null);
      });
    });
  });

  given('[case14] a say whose verdict confirms no delivery', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen('it settles the wake', async () =>
        deliverOnce({
          scene: await genScene({ slug: 'phone-wake-case14', seen: null }),
          reachState: 'LIVE',
          sayBehavior: 'unconfirmed',
        }),
      );
      then('the wake settles FAULTED, never said again', () => {
        expect(result.fate).toEqual('settled');
        expect(result.says.length).toEqual(1);
        expect(result.record.status).toEqual('FAULTED');
        expect(result.record.reason).toContain('lost');
      });
    });
  });

  given('[case15] a wake settled before this tick reached it', () => {
    when('[t0] the daemon delivers the wake', () => {
      const result = useThen('it leaves the wake as it lies', async () => {
        const scene = await genScene({ slug: 'phone-wake-case15', seen: null });
        const entry = await getOneWakeEntry({ treeDir: scene.treeDir });
        await daoPhoneMailbox.set({
          entry,
          status: 'DELIVERED',
          reason: 'moot: the seat saw the post first',
        });
        return deliverOnce({ scene, reachState: 'LIVE' });
      });
      then('naught is said, and the settle stands', () => {
        expect(result.fate).toEqual('settled');
        expect(result.says).toEqual([]);
        expect(result.record.status).toEqual('DELIVERED');
        expect(result.record.reason).toContain('moot');
      });
    });
  });

  given(
    '[case16] a known fault before the say, of the kind that may pass',
    () => {
      when('[t0] the daemon delivers the wake', () => {
        const result = useThen(
          'it leaves the wake to the next tick',
          async () =>
            deliverOnce({
              scene: await genScene({ slug: 'phone-wake-case16', seen: null }),
              reachState: 'LIVE',
              rosterFault: new MalfunctionError('rhachet clone list failed', {
                hint: 'a roster read that may pass on the next tick',
              }),
            }),
        );
        then(
          'naught is said, and the wake waits QUEUED with a retry reason',
          () => {
            expect(result.fate).toEqual('waited');
            expect(result.says).toEqual([]);
            expect(result.record.status).toEqual('QUEUED');
            expect(result.record.reason).toEqual(
              'retry: rhachet clone list failed',
            );
          },
        );
        then('its claim is released', () => {
          expect(result.claimAct).toEqual(null);
        });
      });
    },
  );
});
