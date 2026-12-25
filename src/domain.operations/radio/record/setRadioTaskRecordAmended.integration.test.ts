import { ConstraintError } from 'helpful-errors';
import * as path from 'path';
import {
  genTempDir,
  getError,
  given,
  then,
  useBeforeAll,
  useThen,
  when,
} from 'test-fns';

import { daoRadioTaskRecord } from '@src/access/daos/daoRadioTaskRecord';
import { RadioChannel } from '@src/domain.objects/RadioChannel';
import { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';
import { RadioTaskRepo } from '@src/domain.objects/RadioTaskRepo';

import { setRadioTaskRecordAmended } from './setRadioTaskRecordAmended';
import { setRadioTaskRecordFromPush } from './setRadioTaskRecordFromPush';

/**
 * .what = a temp worktree that holds one create for the sandpine lesson service
 */
const genScene = () => {
  const cwd = genTempDir({ slug: 'radio-amend-blank', git: true });
  const dir = path.join(cwd, '.behavior', '.radio');
  const { record } = setRadioTaskRecordFromPush(
    {
      push: {
        repo: new RadioTaskRepo({ owner: 'sandpine', name: 'svc-lessons' }),
        via: RadioChannel.GH_ISSUES,
        auth: null,
        idem: null,
        title: 'lesson reminders',
        description: 'remind each surfer the night before',
        exid: null,
        status: null,
        promise: null,
      },
    },
    { dir, cwd },
  );
  return { cwd, dir, record };
};

describe('setRadioTaskRecordAmended', () => {
  given('[case1] a held create with a body', () => {
    const scene = useBeforeAll(async () => genScene());

    when('[t0] its body is amended to an empty string', () => {
      const result = useThen('it is refused', async () => {
        const error = await getError(() =>
          setRadioTaskRecordAmended(
            {
              key: scene.record.key,
              auth: null,
              description: '',
              promise: null,
            },
            { cwd: scene.cwd },
          ),
        );
        return {
          isConstraint: error instanceof ConstraintError,
          message: error.message,
        };
      });

      then('it is refused as a constraint that names the fix', () => {
        expect(result.isConstraint).toEqual(true);
        expect(result.message).toContain('--description is empty');
        expect(result.message).toContain('omit --description');
      });

      then('the body on disk is kept', () => {
        const kept = daoRadioTaskRecord.get.one.byUnique({
          dir: scene.dir,
          key: scene.record.key,
        });
        expect(kept?.description).toEqual(
          'remind each surfer the night before',
        );
      });
    });

    when(
      '[t1] its body is amended to whitespace alone (an empty @stdin)',
      () => {
        const result = useThen('it is refused', async () => {
          const error = await getError(() =>
            setRadioTaskRecordAmended(
              {
                key: scene.record.key,
                auth: null,
                description: '\n',
                promise: null,
              },
              { cwd: scene.cwd },
            ),
          );
          return { isConstraint: error instanceof ConstraintError };
        });

        then('it is refused as a constraint', () => {
          expect(result.isConstraint).toEqual(true);
        });
      },
    );

    when('[t2] its body is amended to a new body', () => {
      const result = useThen('it is amended', async () =>
        setRadioTaskRecordAmended(
          {
            key: scene.record.key,
            auth: null,
            description: 'remind each surfer to pack a wetsuit',
            promise: null,
          },
          { cwd: scene.cwd },
        ),
      );

      then('the new body is kept', () => {
        expect(result.after.description).toEqual(
          'remind each surfer to pack a wetsuit',
        );
      });
    });
  });

  given('[case2] a held create that carries an anonymized promise', () => {
    const scene = useBeforeAll(async () => {
      const cwd = genTempDir({ slug: 'radio-amend-promise', git: true });
      const dir = path.join(cwd, '.behavior', '.radio');
      const { record } = setRadioTaskRecordFromPush(
        {
          push: {
            repo: new RadioTaskRepo({ owner: 'sandpine', name: 'svc-lessons' }),
            via: RadioChannel.GH_ISSUES,
            auth: null,
            idem: null,
            title: 'lesson reminders',
            description: 'remind each surfer the night before',
            exid: null,
            status: null,
            promise: 'task-to-public-repo-is-anonymized',
          },
        },
        { dir, cwd },
      );
      return { cwd, dir, record };
    });

    when('[t0] only its auth is amended', () => {
      const result = useThen('it is amended', async () =>
        setRadioTaskRecordAmended(
          {
            key: scene.record.key,
            auth: 'as-human',
            description: null,
            promise: null,
          },
          { cwd: scene.cwd },
        ),
      );

      then('the promise is kept, since the body it vouched for is kept', () => {
        expect(result.after.promise).toEqual(
          'task-to-public-repo-is-anonymized',
        );
      });
    });

    when('[t1] its body is amended', () => {
      const result = useThen('it is amended', async () =>
        setRadioTaskRecordAmended(
          {
            key: scene.record.key,
            auth: null,
            description: 'remind each surfer to pack a wetsuit',
            promise: null,
          },
          { cwd: scene.cwd },
        ),
      );

      then(
        'the promise is cleared on disk, since it vouched for the old body',
        () => {
          expect(result.after.promise).toEqual(null);
          const kept = daoRadioTaskRecord.get.one.byUnique({
            dir: scene.dir,
            key: scene.record.key,
          });
          expect(kept?.promise).toEqual(null);
        },
      );
    });

    when('[t2] its body is amended with a promise of its own', () => {
      const result = useThen('it is amended', async () =>
        setRadioTaskRecordAmended(
          {
            key: scene.record.key,
            auth: null,
            description: 'remind each surfer to wax the board',
            promise: 'task-to-public-repo-is-anonymized',
          },
          { cwd: scene.cwd },
        ),
      );

      then('the promise stands, since it vouches for the new body', () => {
        expect(result.after.description).toEqual(
          'remind each surfer to wax the board',
        );
        expect(result.after.promise).toEqual(
          'task-to-public-repo-is-anonymized',
        );
      });
    });
  });

  given('[case3] two held creates, one held for its promise', () => {
    const scene = useBeforeAll(async () => {
      const base = genScene();
      const { record: other } = setRadioTaskRecordFromPush(
        {
          push: {
            repo: new RadioTaskRepo({ owner: 'sandpine', name: 'svc-lessons' }),
            via: RadioChannel.GH_ISSUES,
            auth: null,
            idem: null,
            title: 'board rental count',
            description: 'count the boards each night',
            exid: null,
            status: null,
            promise: null,
          },
        },
        { dir: base.dir, cwd: base.cwd },
      );
      daoRadioTaskRecord.set.upsert({
        dir: base.dir,
        record: new RadioTaskRecord({
          ...base.record,
          reason: 'public-repo:unpromised',
        }),
      });
      return { ...base, other };
    });

    when('[t0] the one is vouched for', () => {
      const result = useThen('it is amended', async () =>
        setRadioTaskRecordAmended(
          {
            key: scene.record.key,
            auth: null,
            description: null,
            promise: 'task-to-public-repo-is-anonymized',
          },
          { cwd: scene.cwd },
        ),
      );

      then('its promise is stored, its body kept, its hold cleared', () => {
        expect(result.after.promise).toEqual(
          'task-to-public-repo-is-anonymized',
        );
        expect(result.after.description).toEqual(
          'remind each surfer the night before',
        );
        expect(result.after.reason).toEqual(null);
      });

      then('the other record is not vouched for', () => {
        const other = daoRadioTaskRecord.get.one.byUnique({
          dir: scene.dir,
          key: scene.other.key,
        });
        expect(other?.promise).toEqual(null);
      });
    });
  });
});
