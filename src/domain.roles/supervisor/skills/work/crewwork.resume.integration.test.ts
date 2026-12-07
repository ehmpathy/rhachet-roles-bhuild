/**
 * .what = clamps on the way back: crew.resume reopens a stowed seat
 *
 * .why  = a stow ends a brain on the promise that it can return. every case runs
 *         on the harness's fake duct (it records, opens no tmux), with a private
 *         tmux socket so the liveness read never reaches a real server
 */
import { given, then, useBeforeAll, when } from 'test-fns';

import { tempDirs } from '../../../.test/tempDirs';
import { runCrew } from './work.harness';

afterAll(() => tempDirs.delAll());

const SETUP = [
  'export DUCTWORK_TMUX_SOCKET="resume-test-$$"',
  'export CREWWORK_GIT_ROOT="$CREWWORK_DIR/git"',
  'mkdir -p "$CREWWORK_GIT_ROOT/sandpine/_worktrees/svc-lessons.beav.a"',
].join('\n');

/** .what = hide the private temp path a render carries, so a snapshot is stable */
const asMasked = (text: string): string =>
  text.replace(/\/[^\s]*\/git\//g, '<tmp>/git/');

describe('crewwork.resume', () => {
  given('[case1] a seat stowed with a recorded session id', () => {
    const seed =
      '__duct_set_duct_session_id svc-lessons_beav_a/mechanic sid-777';

    when('[t0] plan', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP,
            seed,
            'crew.resume --tree svc-lessons.beav.a --who mechanic --mode plan',
          ].join('\n'),
        }),
      );
      then('it names the session and the cwd and opens no duct', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('session: sid-777');
        expect(result.stdout).toContain('svc-lessons.beav.a');
        expect(result.calls.join('\n')).not.toContain('duct.open');
        expect(asMasked(result.stdout)).toMatchSnapshot();
      });
    });

    when('[t2] the bare call, with no mode', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP,
            seed,
            'crew.resume --tree svc-lessons.beav.a --who mechanic',
          ].join('\n'),
        }),
      );
      then('it reopens the seat, as the vision sketches the call', () => {
        expect(result.exit).toEqual(0);
        const calls = result.calls.join('\n');
        expect(calls).toContain(
          'duct.open --on duct:///svc-lessons_beav_a/mechanic',
        );
        expect(calls).toContain('--resume sid-777');
        expect(asMasked(result.stdout)).toMatchSnapshot();
      });
    });

    when('[t1] apply', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP,
            seed,
            'crew.resume --tree svc-lessons.beav.a --who mechanic --mode apply',
          ].join('\n'),
        }),
      );
      then(
        'it reopens the duct in the worktree and resumes that exact session',
        () => {
          expect(result.exit).toEqual(0);
          const calls = result.calls.join('\n');
          expect(calls).toContain(
            'duct.open --on duct:///svc-lessons_beav_a/mechanic',
          );
          expect(calls).toContain('--resume sid-777');
          expect(asMasked(result.stdout)).toMatchSnapshot();
        },
      );
    });
  });

  given(
    '[case9] a seat whose role carries a dot, stowed under its canonical name',
    () => {
      when('[t0] it is resumed by the dotted role', () => {
        const result = useBeforeAll(async () =>
          runCrew({
            command: [
              SETUP,
              '__duct_set_duct_session_id svc-lessons_beav_a/reviewer_take sid-888',
              'crew.resume --tree svc-lessons.beav.a --who reviewer.take --mode apply',
            ].join('\n'),
          }),
        );
        then('it finds the record and resumes that exact session', () => {
          expect(result.exit).toEqual(0);
          const calls = result.calls.join('\n');
          expect(calls).toContain(
            'duct.open --on duct:///svc-lessons_beav_a/reviewer_take',
          );
          expect(calls).toContain('--resume sid-888');
          expect(asMasked(result.stdout)).toMatchSnapshot();
        });
      });
    },
  );

  given('[case2] a seat with no recorded session id', () => {
    when('[t0] it is resumed', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP,
            'crew.resume --tree svc-lessons.beav.a --who foreman --mode apply',
          ].join('\n'),
        }),
      );
      then('it refuses with exit 2 and opens no duct', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('no session id is recorded');
        expect(result.calls.join('\n')).not.toContain('duct.open');
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });
  });

  given('[case3] a seat whose duct is already live', () => {
    when('[t0] it is resumed', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP,
            '__duct_set_duct_session_id svc-lessons_beav_a/mechanic sid-777',
            // a live duct: the tmux choke point answers that the session exists
            '__duct_tmux() { return 0; }',
            'crew.resume --tree svc-lessons.beav.a --who mechanic --mode apply',
          ].join('\n'),
        }),
      );
      then('it reports live and starts no second brain', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('live: the seat is already open');
        expect(result.calls.join('\n')).not.toContain('duct.open');
        expect(result.calls.join('\n')).not.toContain('duct.send');
        expect(asMasked(result.stdout)).toMatchSnapshot();
      });
    });
  });

  given('[case5] a duct that opens and a send that fails', () => {
    when('[t0] it is resumed', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP,
            '__duct_set_duct_session_id svc-lessons_beav_a/mechanic sid-777',
            // the seat is not live; each tmux call is recorded, none succeeds
            '__duct_tmux() { echo "$*" >> "$CREWWORK_DIR/tmux.calls"; return 1; }',
            'duct.send() { return 1; }',
            'crew.resume --tree svc-lessons.beav.a --who mechanic --mode apply',
            'code=$?',
            'cat "$CREWWORK_DIR/tmux.calls"',
            'exit $code',
          ].join('\n'),
        }),
      );
      then('it closes the duct it opened, so a retry starts claude', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain('claude was not started in it');
        expect(result.stdout).toContain(
          'kill-session -t svc-lessons_beav_a/mechanic',
        );
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });
  });

  given('[case6] a sweep that owns the grove lock', () => {
    when('[t0] it is resumed', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP,
            '__duct_set_duct_session_id svc-lessons_beav_a/mechanic sid-777',
            // a second open of the lock file, locked, stands for a sweep in flight
            'exec 9>"$CREWWORK_DIR/.stow.lock"',
            'flock -n 9',
            'export CREWWORK_RESUME_LOCK_WAIT=1',
            'crew.resume --tree svc-lessons.beav.a --who mechanic --mode apply',
          ].join('\n'),
        }),
      );
      then('it refuses with exit 1 and opens no duct', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain('stow lock stayed owned for 1s');
        expect(result.calls.join('\n')).not.toContain('duct.open');
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });
  });

  given('[case4] a seat whose worktree is gone', () => {
    when('[t0] it is resumed', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP,
            '__duct_set_duct_session_id svc-lessons_beav_gone/mechanic sid-1',
            'crew.resume --tree svc-lessons.beav.gone --who mechanic --mode apply',
          ].join('\n'),
        }),
      );
      then('it refuses with exit 2 and names the fix', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('is not on this grove');
        expect(result.calls.join('\n')).not.toContain('duct.open');
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });
  });

  given('[case8] a duct that starts a child which outlives the call', () => {
    when('[t0] it is resumed', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP,
            '__duct_set_duct_session_id svc-lessons_beav_a/mechanic sid-777',
            // the fake reads whether fd 8, the grove lock, reaches the duct call
            'duct.open() { [ -e /proc/$$/fd/8 ] && echo leaked >"$CREWWORK_DIR/fd8"; return 0; }',
            'crew.resume --tree svc-lessons.beav.a --who mechanic --mode apply',
            'echo "__FD8__=$([ -e "$CREWWORK_DIR/fd8" ] && echo leaked || echo closed)"',
          ].join('\n'),
        }),
      );
      then(
        'the lock is closed for the child, so it never outlives the call',
        () => {
          expect(result.exit).toEqual(0);
          expect(result.stdout).toContain('__FD8__=closed');
        },
      );
    });
  });

  given('[case7] input the verb refuses', () => {
    const cases = [
      { command: 'crew.resume', says: '--tree and --who are owed' },
      {
        command: 'crew.resume --tree svc-lessons.beav.a',
        says: '--tree and --who are owed',
      },
      {
        command: 'crew.resume --tree t --who mechanic --mode zzz',
        says: 'is not plan or apply',
      },
    ];
    when('[t0] each refused shape is tried', () => {
      const scene = useBeforeAll(async () => ({
        ran: cases.flatMap((c) => [runCrew({ command: c.command })]),
      }));
      then('each exits 2, names its cause, and opens no duct', () => {
        scene.ran.forEach((result, i) => {
          expect(result.exit).toEqual(2);
          expect(result.stderr).toContain(cases[i]!.says);
          expect(result.calls.join('\n')).not.toContain('duct.open');
        });
        expect(
          scene.ran.flatMap((r) => [asMasked(r.stderr)]),
        ).toMatchSnapshot();
      });
    });
  });
});
