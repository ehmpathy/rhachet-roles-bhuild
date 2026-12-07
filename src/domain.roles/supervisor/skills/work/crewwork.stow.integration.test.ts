/**
 * .what = clamps on the stow sweep: walk, shields, apply order
 *
 * .why  = the sweep ends real brains, so every case runs against a FIXTURE proc
 *         tree and session dir built at run time (a session file carries epoch
 *         fields, so none is committed). the signal is a recorder that removes
 *         the fixture pid; no real process is ever signalled
 */
import { given, then, useBeforeAll, when } from 'test-fns';

import { tempDirs } from '../../../.test/tempDirs';
import { runCrew } from './work.harness';

afterAll(() => tempDirs.delAll());

const NOW = 2_000_000_000;

/** .what = bash that builds one fake claude brain: proc entry, session file, transcript */
const BRAIN = (input: {
  pid: number;
  tree: string;
  role: string;
  idleSec: number;
  busy?: boolean;
  noSession?: boolean;
  noTranscript?: boolean;
}) => {
  const start = String(input.pid * 7);
  const zeros = new Array(18).fill('0').join(' ');
  return [
    `mkdir -p "$FX/proc/${input.pid}" "$FX/cfg/sessions" "$FX/cfg/projects/p"`,
    `printf 'claude.exe\\n' >"$FX/proc/${input.pid}/comm"`,
    `printf '${input.pid} (claude.exe) S ${zeros} ${start} 0\\n' >"$FX/proc/${input.pid}/stat"`,
    `printf 'CLAUDE_CONFIG_DIR=%s\\0' "$FX/cfg" >"$FX/proc/${input.pid}/environ"`,
    input.noSession
      ? ':'
      : `jq -n '{ pid: ${input.pid}, sessionId: "sid-${input.pid}", procStart: "${start}", tmux: "${input.tree}/${input.role}:@1.%1", status: "${input.busy ? 'busy' : 'idle'}", updatedAt: 0 }' >"$FX/cfg/sessions/${input.pid}.json"`,
    input.noTranscript
      ? ':'
      : `touch -d "@${NOW - input.idleSec}" "$FX/cfg/projects/p/sid-${input.pid}.jsonl"`,
  ].join('\n');
};

/** .what = the shared fixture: seams, fakes, a directive record per tree */
const SETUP = (input: { shields: string; bound: number }) =>
  [
    'FX="$CREWWORK_DIR/fx"',
    'export STOW_PROC_DIR="$FX/proc" STOW_HOME="$FX/home" STOW_NOW=' + NOW,
    'export DUCTWORK_TMUX_SOCKET="stow-test-$$"',
    'mkdir -p "$FX/proc" "$FX/home"',
    `fakeshields() { echo '{"priorities":${input.shields}}'; }`,
    `fakebudget() { echo '{"crews":${input.bound},"tokes":null,"fallsTo":null}'; }`,
    'fakekill() { __rec "kill $*"; rm -rf "$STOW_PROC_DIR/$2"; }',
    // a fresh shields read by default; the freshness cases name their own age
    'fakeage() { echo 0; }',
    'export STOW_SHIELDS_CMD=fakeshields STOW_BUDGET_CMD=fakebudget STOW_SIGNAL_CMD=fakekill STOW_SHIELDS_AGE_CMD=fakeage',
  ].join('\n');

const RECORD = (tree: string) =>
  `__crew_directive_set ${tree} "" sandpine book-a-lesson >/dev/null`;

/** .what = hide the private temp path a render carries, so a snapshot is stable */
const asMasked = (text: string): string =>
  text
    .replace(/\/[^\s]*\/fx\/[^\s]*/g, '<tmp>/fx/…')
    .replace(/\/tmp\/work-test-crew-[^/\s]*/g, '<tmp>')
    .replace(/^__REC__=.*\n?/m, '');

describe('crewwork.stow', () => {
  given('[case1] three idle brains on a bound of one', () => {
    const body = [
      SETUP({ shields: '[]', bound: 1 }),
      RECORD('svc-lessons_beav_a'),
      RECORD('svc-lessons_beav_b'),
      RECORD('svc-lessons_beav_c'),
      BRAIN({
        pid: 101,
        tree: 'svc-lessons_beav_a',
        role: 'mechanic',
        idleSec: 900,
      }),
      BRAIN({
        pid: 102,
        tree: 'svc-lessons_beav_b',
        role: 'mechanic',
        idleSec: 600,
      }),
      BRAIN({
        pid: 103,
        tree: 'svc-lessons_beav_c',
        role: 'mechanic',
        idleSec: 10,
      }),
    ].join('\n');

    when('[t0] plan', () => {
      const result = useBeforeAll(async () =>
        runCrew({ command: [body, 'crew.stow --mode plan'].join('\n') }),
      );
      then('it names the coldest two to stow and signals no one', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain(
          'directive:book-a-lesson · 3 live of bound 1',
        );
        expect(result.stdout).toContain('stow svc-lessons.beav.a/mechanic');
        expect(result.stdout).toContain('stow svc-lessons.beav.b/mechanic');
        expect(result.stdout).toContain('keep svc-lessons.beav.c/mechanic');
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t1] apply', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            body,
            'crew.stow --mode apply',
            'echo "__REC__=$(cat "$DUCTWORK_DIR/ducts/svc-lessons_beav_a/mechanic.json" 2>/dev/null | jq -c .sessionId)"',
          ].join('\n'),
        }),
      );
      then(
        'it records the session id, then TERMs the cold two and spares the third',
        () => {
          expect(result.exit).toEqual(0);
          expect(result.stdout).toContain('__REC__="sid-101"');
          const calls = result.calls.join('\n');
          expect(calls).toContain('kill -TERM 101');
          expect(calls).toContain('kill -TERM 102');
          expect(calls).not.toContain('103');
          expect(calls).not.toContain('-KILL');
          expect(asMasked(result.stdout)).toMatchSnapshot();
        },
      );
    });
  });

  given('[case2] a brain mid-turn', () => {
    when('[t0] it is the coldest and the target is over bound', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 201,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
              busy: true,
            }),
            BRAIN({
              pid: 202,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 100,
            }),
            'crew.stow --mode plan',
          ].join('\n'),
        }),
      );
      then('it is kept with its shield named, the next one goes', () => {
        expect(result.stdout).toContain('keep svc-lessons.beav.a/mechanic');
        expect(result.stdout).toContain('shield turn in flight');
        expect(result.stdout).toContain('stow svc-lessons.beav.b/mechanic');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  /**
   * the eyes invariant: a crew with eyes is never stowed, and a shield read too old to show an
   * eyes flag never reads as "no shield". each case below sets the same over-bound pair, so the
   * stale read (an empty shield list, which is what a clone behind its upstream would answer) is
   * the only guard between the sweep and a stow of a crew a human keeps eyes on
   */
  const FRESHNESS = (input: { agecmd: string }) =>
    [
      SETUP({ shields: '[]', bound: 1 }),
      input.agecmd,
      RECORD('svc-lessons_beav_a'),
      RECORD('svc-lessons_beav_b'),
      BRAIN({
        pid: 351,
        tree: 'svc-lessons_beav_a',
        role: 'mechanic',
        idleSec: 900,
      }),
      BRAIN({
        pid: 352,
        tree: 'svc-lessons_beav_b',
        role: 'mechanic',
        idleSec: 10,
      }),
      'crew.stow --mode apply',
    ].join('\n');

  given('[case27] a shield read that may have missed an eyes flag', () => {
    when('[t0] the read is older than its bound', () => {
      const result = useBeforeAll(async () =>
        runCrew({ command: FRESHNESS({ agecmd: 'fakeage() { echo 1801; }' }) }),
      );
      then('it stows no one, exit 1, and names the age and the bound', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain(
          'the shields read is 1801s old, past its bound of 1800s',
        );
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });

    when('[t1] the read is exactly at its bound', () => {
      const result = useBeforeAll(async () =>
        runCrew({ command: FRESHNESS({ agecmd: 'fakeage() { echo 1800; }' }) }),
      );
      then('it is fresh, so the coldest brain is stowed', () => {
        expect(result.exit).toEqual(0);
        expect(result.calls.join('\n')).toContain('kill -TERM 351');
      });
    });

    when('[t2] the age of the read cannot be known', () => {
      const result = useBeforeAll(async () =>
        runCrew({ command: FRESHNESS({ agecmd: 'fakeage() { return 1; }' }) }),
      );
      then('it stows no one, exit 1, and says the age is unknown', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain(
          'the age of the shields read cannot be known',
        );
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });

    when('[t3] the age answers with no number', () => {
      const result = useBeforeAll(async () =>
        runCrew({ command: FRESHNESS({ agecmd: 'fakeage() { echo soon; }' }) }),
      );
      then('it stows no one, since a guess is no age', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain(
          'the age of the shields read cannot be known',
        );
        expect(result.calls.join('\n')).not.toContain('kill');
      });
    });

    when('[t4] the clone trails its upstream', () => {
      const result = useBeforeAll(async () =>
        runCrew({ command: FRESHNESS({ agecmd: 'fakeage() { return 3; }' }) }),
      );
      then('it stows no one, exit 1, and says the read is stale', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain('trails its upstream');
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });

    when('[t5] a by-hand stow of one seat, on a stale read', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            'fakeage() { echo 1801; }',
            RECORD('svc-lessons_beav_a'),
            BRAIN({
              pid: 361,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            'crew.stow --tree svc-lessons.beav.a --who mechanic --mode apply',
          ].join('\n'),
        }),
      );
      then('it stows no one: a named seat needs a fresh read too', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain('past its bound');
        expect(result.calls.join('\n')).not.toContain('kill');
      });
    });
  });

  /** .what = bash that builds a bare origin, a writer that pushes, and a clone that reads */
  const CLONES = [
    'O="$CREWWORK_DIR/origin.git"; W="$CREWWORK_DIR/writer"; C="$CREWWORK_DIR/clone"',
    'git init -q --bare -b main "$O"',
    'git clone -q "$O" "$W" 2>/dev/null',
    'git -C "$W" config user.email dev@example.com; git -C "$W" config user.name dev',
    'mkdir -p "$W/.eco"; echo a >"$W/.eco/priority.csv"',
    'git -C "$W" add .; git -C "$W" commit -qm a; git -C "$W" push -q origin HEAD:main',
    'git clone -q "$O" "$C"',
  ].join('\n');

  given('[case28] the real age of a clone, with no fake seam', () => {
    when('[t0] the clone is in sync with its upstream', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            CLONES,
            'cd "$C"',
            'age="$(__stow_shields_age_sec)"; echo "rc=$? age=$age"',
          ].join('\n'),
        }),
      );
      then('it answers a small age, exit 0', () => {
        expect(result.stdout).toMatch(/rc=0 age=\d{1,3}\b/);
      });
    });

    when('[t1] the upstream has a newer shield change', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            CLONES,
            'echo b >"$W/.eco/priority.csv"',
            'git -C "$W" commit -qam b; git -C "$W" push -q origin HEAD:main',
            'cd "$C"',
            '__stow_shields_age_sec >/dev/null; echo "rc=$?"',
          ].join('\n'),
        }),
      );
      then('it answers exit 3: the clone trails, so the read is stale', () => {
        expect(result.stdout).toContain('rc=3');
      });
    });

    when('[t2] the directory is no git clone', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            'mkdir -p "$CREWWORK_DIR/plain"; cd "$CREWWORK_DIR/plain"',
            '__stow_shields_age_sec >/dev/null; echo "rc=$?"',
          ].join('\n'),
        }),
      );
      then('it answers exit 1: the age cannot be known', () => {
        expect(result.stdout).toContain('rc=1');
      });
    });
  });

  given('[case3] a shield read that fails', () => {
    when('[t0] the eyes read exits non-zero', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            'fakeshields() { return 1; }',
            RECORD('svc-lessons_beav_a'),
            BRAIN({
              pid: 301,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then(
        'it stows no one, exit 1, and says the shields could not be read',
        () => {
          expect(result.exit).toEqual(1);
          expect(result.stderr).toContain('the shields could not be read');
          expect(result.calls.join('\n')).not.toContain('kill');
          expect(asMasked(result.stderr)).toMatchSnapshot();
        },
      );
    });
  });

  given('[case4] a walked brain with no session file', () => {
    when('[t0] the walk and the session files disagree', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            BRAIN({
              pid: 401,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
              noSession: true,
            }),
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then('it stops with exit 1 and signals no one', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain('has no session file');
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });
  });

  given('[case5] every brain of an over-bound target is shielded', () => {
    when('[t0] eyes on one, a turn in flight on the other', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({
              shields:
                '[{"refTree":["svc-lessons.beav.a"],"flags":{"eyes":true,"fire":false,"urgent":false}}]',
              bound: 1,
            }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 501,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            BRAIN({
              pid: 502,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 100,
              busy: true,
            }),
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then('it exits 2 and names both fixes', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('the brains kept of it are shielded');
        expect(result.stderr).toContain('--eyes off');
        expect(result.stderr).toContain('directive.budget set');
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case6] a session file live but unseen by the walk', () => {
    when('[t0] a brain renamed its comm', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            BRAIN({
              pid: 601,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            'printf "other\\n" >"$FX/proc/601/comm"',
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then('it stops with exit 1 rather than under-count', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain('the walk did not see it');
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });
  });

  given('[case7] a sweep that overlaps another', () => {
    when('[t0] the grove lock is owned by a peer tick', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 701,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            BRAIN({
              pid: 702,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 100,
            }),
            'exec 7>"$CREWWORK_DIR/.stow.lock"',
            'flock 7',
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then('it skips with exit 0 and signals no one', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('stow skipped');
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case8] a directive with no declared bound', () => {
    when('[t0] its budget falls to the org bound', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            `fakebudget() { echo '{"crews":null,"tokes":null,"fallsTo":{"target":"org:sandpine","crews":1}}'; }`,
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 801,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            BRAIN({
              pid: 802,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 100,
            }),
            'crew.stow --mode plan',
          ].join('\n'),
        }),
      );
      then('the target is the org and the org bound applies', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('org:sandpine · 2 live of bound 1');
        expect(result.stdout).toContain('stow svc-lessons.beav.a/mechanic');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case9] a tmux server that is wedged', () => {
    when('[t0] the meter counts live brains', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            // the tmux seam points at a socket no server answers on: the count must not read it
            'export DUCTWORK_TMUX_SOCKET="/nonexistent/wedged.sock"',
            'tmux() { sleep 30; }',
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 901,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            BRAIN({
              pid: 902,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 100,
            }),
            'crew.stow --mode plan',
          ].join('\n'),
        }),
      );
      then('the meter reads the process table, so the count is true', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('2 live of bound 1');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case10] a by-hand stow of one seat, with no pressure', () => {
    const brains = (shields: string) =>
      [
        SETUP({ shields, bound: 5 }),
        RECORD('svc-lessons_beav_a'),
        RECORD('svc-lessons_beav_b'),
        BRAIN({
          pid: 1001,
          tree: 'svc-lessons_beav_a',
          role: 'mechanic',
          idleSec: 100,
        }),
        BRAIN({
          pid: 1002,
          tree: 'svc-lessons_beav_b',
          role: 'mechanic',
          idleSec: 100,
        }),
      ].join('\n');

    when('[t0] the seat is named and no shield covers it', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            brains('[]'),
            'crew.stow --tree svc-lessons.beav.b --who mechanic --mode apply',
          ].join('\n'),
        }),
      );
      then('only that seat is ended, with its record written first', () => {
        expect(result.exit).toEqual(0);
        const calls = result.calls.join('\n');
        expect(calls).toContain('kill -TERM 1002');
        expect(calls).not.toContain('1001');
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t1] the seat is named and eyes shield it', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            brains(
              '[{"refTree":["svc-lessons.beav.b"],"flags":{"eyes":true,"fire":false,"urgent":false}}]',
            ),
            'crew.stow --tree svc-lessons.beav.b --who mechanic --mode apply',
          ].join('\n'),
        }),
      );
      then(
        'no seat is ended, and the refusal names the shield and the fix',
        () => {
          expect(result.exit).toEqual(2);
          expect(result.stderr).toContain("has the shield 'eyes'");
          expect(result.stderr).toContain('--eyes off');
          expect(result.calls.join('\n')).not.toContain('kill');
          expect(result.stderr).toMatchSnapshot();
        },
      );
    });

    when('[t2] the seat named is not live on this grove', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            brains('[]'),
            'crew.stow --tree svc-lessons.beav.zzz --who mechanic --mode apply',
          ].join('\n'),
        }),
      );
      then('it refuses with exit 2 and ends no seat', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('no weighed brain for');
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case11] a reviewer seat beside two workers, over bound', () => {
    when('[t0] the reviewer is the coldest', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            RECORD('svc-lessons_beav_c'),
            BRAIN({
              pid: 1101,
              tree: 'svc-lessons_beav_a',
              role: 'reviewer_take',
              idleSec: 900,
            }),
            BRAIN({
              pid: 1102,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 600,
            }),
            BRAIN({
              pid: 1103,
              tree: 'svc-lessons_beav_c',
              role: 'mechanic',
              idleSec: 300,
            }),
            'crew.stow --mode plan',
          ].join('\n'),
        }),
      );
      then('the reviewer is kept and a worker goes in its place', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain(
          'keep svc-lessons.beav.a/reviewer.take',
        );
        expect(result.stdout).toContain('stow svc-lessons.beav.b/mechanic');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case12] a brain whose transcript cannot be read', () => {
    when('[t0] it sits beside a brain that is idle', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 1201,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 0,
              noTranscript: true,
            }),
            BRAIN({
              pid: 1202,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 100,
            }),
            'crew.stow --mode plan',
          ].join('\n'),
        }),
      );
      then('the unread brain leans live, so the idle one goes', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('keep svc-lessons.beav.a/mechanic');
        expect(result.stdout).toContain('stow svc-lessons.beav.b/mechanic');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case13] a chosen seat whose record cannot land', () => {
    when('[t0] apply', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 1301,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            BRAIN({
              pid: 1302,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 10,
            }),
            // the write of the session id fails, so the seat must stay alive
            '__duct_set_duct_session_id() { return 1; }',
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then('it signals no one and exits 1 with the owed seat named', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain(
          'crew.stow: 1 seat(s) not fully stowed',
        );
        expect(result.stderr).toContain('so it was left alive');
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case14] crews with no directive record', () => {
    when('[t0] one is idle past the stale bound and one is fresh', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            // no RECORD: a crew booted before the budget, or by git.crew.boot
            BRAIN({
              pid: 1401,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 300000,
            }),
            BRAIN({
              pid: 1402,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 10,
            }),
            'crew.stow --mode plan',
          ].join('\n'),
        }),
      );
      then('no bound weighs them, so only the stale one is stowed', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain('unrecorded · 2 live of bound none');
        expect(result.stdout).toContain('stow svc-lessons.beav.a/mechanic');
        expect(result.stdout).toContain('keep svc-lessons.beav.b/mechanic');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case15] a pid reused between the plan and the apply', () => {
    when('[t0] the process start of the chosen pid changes', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 1501,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            BRAIN({
              pid: 1502,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 10,
            }),
            // the record lands, then the pid is another process: the start field changes
            `__duct_set_duct_session_id() { printf '1501 (claude.exe) S ${new Array(18).fill('0').join(' ')} 424242 0\\n' >"$FX/proc/1501/stat"; return 0; }`,
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then('the seat is left alive and named as owed', () => {
        expect(result.exit).toEqual(1);
        expect(result.stderr).toContain('pid 1501 changed since the plan');
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(asMasked(result.stderr)).toMatchSnapshot();
      });
    });
  });

  given('[case16] a by-hand stow of a remote crew foreman', () => {
    when('[t0] the seat is named', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 5 }),
            RECORD('svc-lessons_beav_a'),
            BRAIN({
              pid: 1601,
              tree: 'svc-lessons_beav_a',
              role: 'foreman',
              idleSec: 900,
            }),
            // no crews/<tree>.json, so the crew is remote
            'crew.stow --tree svc-lessons.beav.a --who foreman --mode apply',
          ].join('\n'),
        }),
      );
      then('it refuses with exit 2 and names the rule, not a shield', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain(
          'of a remote crew, which is never stowed',
        );
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case17] input the verb refuses', () => {
    const cases = [
      { command: 'crew.stow --mode zzz', says: 'is not plan or apply' },
      {
        command: 'crew.stow --tree svc-lessons.beav.a',
        says: 'come as a pair',
      },
      { command: 'crew.stow --who mechanic', says: 'come as a pair' },
    ];
    when('[t0] each refused shape is tried', () => {
      const scene = useBeforeAll(async () => ({
        ran: cases.flatMap((c) => [runCrew({ command: c.command })]),
      }));
      then('each exits 2, names its cause, and names the fix', () => {
        scene.ran.forEach((result, i) => {
          expect(result.exit).toEqual(2);
          expect(result.stderr).toContain(cases[i]!.says);
          expect(result.stderr).toContain('fix:');
        });
        expect(scene.ran.flatMap((r) => [r.stderr])).toMatchSnapshot();
      });
    });
  });

  given('[case19] a by-hand stow of a foreman of a local crew', () => {
    const local = (extra: string[]) =>
      [
        SETUP({ shields: '[]', bound: 5 }),
        RECORD('svc-lessons_beav_a'),
        // a crews/<tree>.json marks the crew as local to this grove
        'mkdir -p "$CREWWORK_DIR/crews"',
        'echo "{}" >"$CREWWORK_DIR/crews/svc-lessons.beav.a.json"',
        BRAIN({
          pid: 1901,
          tree: 'svc-lessons_beav_a',
          role: 'foreman',
          idleSec: 900,
        }),
        ...extra,
        'crew.stow --tree svc-lessons.beav.a --who foreman --mode apply',
      ].join('\n');

    when('[t0] a worker of its crew is still live', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: local([
            BRAIN({
              pid: 1902,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
          ]),
        }),
      );
      then('it refuses with exit 2, names the rule, and ends no seat', () => {
        expect(result.exit).toEqual(2);
        expect(result.stderr).toContain('goes with the last other live seat');
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(result.stderr).toMatchSnapshot();
      });
    });

    when('[t1] it is the only live seat of its crew', () => {
      const result = useBeforeAll(async () => runCrew({ command: local([]) }));
      then('it is stowed', () => {
        expect(result.exit).toEqual(0);
        expect(result.calls.join('\n')).toContain('kill -TERM 1901');
        expect(asMasked(result.stdout)).toMatchSnapshot();
      });
    });
  });

  given('[case20] a blocked target beside a target that can stow', () => {
    when('[t0] apply', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({
              shields:
                '[{"refTree":["svc-lessons.beav.a"],"flags":{"eyes":true,"fire":false,"urgent":false}}]',
              bound: 1,
            }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            '__crew_directive_set svc-lessons_beav_c "" sandpine coachbook >/dev/null',
            BRAIN({
              pid: 2001,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            BRAIN({
              pid: 2002,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 100,
              busy: true,
            }),
            // idle past the stale bound, on a target of its own
            BRAIN({
              pid: 2003,
              tree: 'svc-lessons_beav_c',
              role: 'mechanic',
              idleSec: 300000,
            }),
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then(
        'the other target is stowed, and the blocked one is named with exit 2',
        () => {
          expect(result.exit).toEqual(2);
          const calls = result.calls.join('\n');
          expect(calls).toContain('kill -TERM 2003');
          expect(calls).not.toContain('2001');
          expect(calls).not.toContain('2002');
          expect(result.stderr).toContain(
            'directive:book-a-lesson is over its bound of 1',
          );
          expect(result.stderr).toContain(
            'svc-lessons.beav.a/mechanic · shield eyes',
          );
          expect(result.stderr).toContain(
            'rhx directive.budget set --directive book-a-lesson --crews 2',
          );
          expect(result.stdout).toMatchSnapshot();
          expect(asMasked(result.stderr)).toMatchSnapshot();
        },
      );
    });
  });

  given('[case21] a target kept over its bound by remote foremen', () => {
    when('[t0] apply', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            // no crew file for either tree, so both crews are remote: their foremen are kept by rule
            BRAIN({
              pid: 2101,
              tree: 'svc-lessons_beav_a',
              role: 'foreman',
              idleSec: 900,
            }),
            BRAIN({
              pid: 2102,
              tree: 'svc-lessons_beav_b',
              role: 'foreman',
              idleSec: 800,
            }),
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then('it is a note on stdout, not a failure that names a shield', () => {
        expect(result.exit).toEqual(0);
        expect(result.stdout).toContain(
          'directive:book-a-lesson stays over its bound of 1: 2 duct seats of remote crews are kept by rule',
        );
        expect(result.stderr).not.toContain('shielded');
        expect(result.calls.join('\n')).not.toContain('kill');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case22] a directive whose budget cannot be read', () => {
    when('[t0] apply, with a stale brain on it and a healthy target', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 5 }),
            // the budget read fails for one directive alone
            'fakebudget() { [[ "$*" == *coachbook* ]] && return 1; echo \'{"crews":1,"tokes":null,"fallsTo":null}\'; }',
            RECORD('svc-lessons_beav_a'),
            '__crew_directive_set svc-lessons_beav_b "" sandpine coachbook >/dev/null',
            BRAIN({
              pid: 2201,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            // idle past the stale bound: it stows whatever its budget reads
            BRAIN({
              pid: 2202,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 300000,
            }),
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then(
        'the stale brain is stowed, the other target is weighed, and the run exits 1 with the crew named',
        () => {
          expect(result.exit).toEqual(1);
          const calls = result.calls.join('\n');
          expect(calls).toContain('kill -TERM 2202');
          expect(calls).not.toContain('2201');
          expect(result.stderr).toContain(
            'the bound of these crews could not be read: svc-lessons.beav.b',
          );
          expect(asMasked(result.stderr)).toMatchSnapshot();
        },
      );
    });
  });

  given(
    '[case23] a brain that ends between the walk and the read of its file',
    () => {
      when('[t0] plan', () => {
        const result = useBeforeAll(async () =>
          runCrew({
            command: [
              SETUP({ shields: '[]', bound: 5 }),
              RECORD('svc-lessons_beav_a'),
              BRAIN({
                pid: 2301,
                tree: 'svc-lessons_beav_a',
                role: 'mechanic',
                idleSec: 10,
                noSession: true,
              }),
              BRAIN({
                pid: 2302,
                tree: 'svc-lessons_beav_a',
                role: 'mechanic',
                idleSec: 10,
              }),
              // pid 2301 ends as the gather reads its config dir
              '__stow_config_dir() { [[ "$1" == 2301 ]] && rm -rf "$STOW_PROC_DIR/2301"; printf "%s" "$FX/cfg"; }',
              'crew.stow --mode plan',
            ].join('\n'),
          }),
        );
        then(
          'the ended brain is no brain to weigh, and the run goes on',
          () => {
            expect(result.exit).toEqual(0);
            expect(result.stdout).toContain('1 live of bound 5');
            expect(result.stderr).not.toContain('no session file');
            expect(asMasked(result.stdout)).toMatchSnapshot();
          },
        );
      });
    },
  );

  given(
    '[case24] a conversation that changes between the plan and the signal',
    () => {
      when(
        '[t0] the session id changes, then the seat is stowed and resumed',
        () => {
          const result = useBeforeAll(async () =>
            runCrew({
              command: [
                SETUP({ shields: '[]', bound: 1 }),
                RECORD('svc-lessons_beav_a'),
                RECORD('svc-lessons_beav_b'),
                BRAIN({
                  pid: 2401,
                  tree: 'svc-lessons_beav_a',
                  role: 'mechanic',
                  idleSec: 900,
                }),
                BRAIN({
                  pid: 2402,
                  tree: 'svc-lessons_beav_b',
                  role: 'mechanic',
                  idleSec: 10,
                }),
                'export CREWWORK_GIT_ROOT="$CREWWORK_DIR/git"',
                'mkdir -p "$CREWWORK_GIT_ROOT/sandpine/_worktrees/svc-lessons.beav.a"',
                // a /clear lands as the render ends: the plan carries the old id, the file the new
                'eval "__stow_render_orig() $(declare -f __stow_render | tail -n +2)"',
                '__stow_render() { __stow_render_orig "$@"; jq \'.sessionId = "sid-2401-cleared"\' "$FX/cfg/sessions/2401.json" >"$FX/cfg/sessions/2401.tmp" && mv "$FX/cfg/sessions/2401.tmp" "$FX/cfg/sessions/2401.json"; }',
                'crew.stow --mode apply',
                'crew.resume --tree svc-lessons.beav.a --who mechanic --mode apply',
              ].join('\n'),
            }),
          );
          then(
            'the record has the conversation that was live at the signal',
            () => {
              expect(result.exit).toEqual(0);
              const calls = result.calls.join('\n');
              expect(calls).toContain('kill -TERM 2401');
              expect(calls).toContain('--resume sid-2401-cleared');
              expect(calls).not.toContain('--resume sid-2401 ');
              expect(asMasked(result.stdout)).toMatchSnapshot();
            },
          );
        },
      );

      when('[t1] a turn begins between the plan and the signal', () => {
        const result = useBeforeAll(async () =>
          runCrew({
            command: [
              SETUP({ shields: '[]', bound: 1 }),
              RECORD('svc-lessons_beav_a'),
              RECORD('svc-lessons_beav_b'),
              BRAIN({
                pid: 2411,
                tree: 'svc-lessons_beav_a',
                role: 'mechanic',
                idleSec: 900,
              }),
              BRAIN({
                pid: 2412,
                tree: 'svc-lessons_beav_b',
                role: 'mechanic',
                idleSec: 10,
              }),
              'eval "__stow_render_orig() $(declare -f __stow_render | tail -n +2)"',
              '__stow_render() { __stow_render_orig "$@"; jq \'.status = "busy"\' "$FX/cfg/sessions/2411.json" >"$FX/cfg/sessions/2411.tmp" && mv "$FX/cfg/sessions/2411.tmp" "$FX/cfg/sessions/2411.json"; }',
              'crew.stow --mode apply',
            ].join('\n'),
          }),
        );
        then('the seat is kept alive and named', () => {
          expect(result.exit).toEqual(0);
          expect(result.calls.join('\n')).not.toContain('kill');
          expect(result.stdout).toContain('🥽 keep');
          expect(result.stdout).toContain(
            'svc-lessons.beav.a/mechanic: a turn began since the plan',
          );
          // the result block counts what the apply stowed, so a kept seat is no stowed seat
          expect(result.stdout).toContain('0 stowed');
          expect(result.stdout).not.toContain(
            'git.crew.resume --tree svc-lessons.beav.a',
          );
          expect(result.stdout).toMatchSnapshot();
        });
      });
    },
  );

  given('[case25] a budget read with no crews key', () => {
    when('[t0] apply, with a stale brain on that directive', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            // a changed shape at the director side: the key is gone, not null
            'fakebudget() { echo \'{"quota":1}\'; }',
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 2501,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            BRAIN({
              pid: 2502,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 10,
            }),
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then(
        'no target reads as unbounded: the run exits 1 and names both crews',
        () => {
          expect(result.exit).toEqual(1);
          expect(result.stderr).toContain('has no crews key');
          expect(result.stderr).toContain(
            'could not be read: svc-lessons.beav.a, svc-lessons.beav.b',
          );
          expect(result.calls.join('\n')).not.toContain('kill');
          expect(asMasked(result.stderr)).toMatchSnapshot();
        },
      );
    });
  });

  given('[case26] a tmux server that does not answer', () => {
    when('[t0] apply', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 2601,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            BRAIN({
              pid: 2602,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 10,
            }),
            'export STOW_TMUX_WAIT_SEC=1',
            '__duct_tmux() { sleep 30; }',
            'crew.stow --mode apply',
          ].join('\n'),
        }),
      );
      then(
        'the call is cut at its bound, the duct is owed, and no stowed seat is claimed',
        () => {
          expect(result.exit).toEqual(1);
          expect(result.calls.join('\n')).toContain('kill -TERM 2601');
          expect(result.stderr).toContain('tmux did not answer in 1s');
          expect(result.stderr).toContain('ask the human to end that seat');
          expect(result.stderr).not.toContain('rhx duct.stop --on');
          expect(result.stdout).not.toContain('1 stowed');
          expect(asMasked(result.stderr)).toMatchSnapshot();
        },
      );
    });
  });

  given('[case29] a stowed seat whose duct is a real tmux session', () => {
    when('[t0] apply', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 2901,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            BRAIN({
              pid: 2902,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 10,
            }),
            // a real server on the scratch socket: the stowed seat and the kept seat each own a session
            '__duct_tmux new-session -d -s svc-lessons_beav_a/mechanic',
            '__duct_tmux new-session -d -s svc-lessons_beav_b/mechanic',
            'crew.stow --mode apply',
            'for s in a b; do __duct_tmux has-session -t "svc-lessons_beav_$s/mechanic" 2>/dev/null && echo "__SESSION_$s=live" || echo "__SESSION_$s=gone"; done',
            '__duct_tmux kill-server 2>/dev/null || true',
          ].join('\n'),
        }),
      );
      then(
        'the session of the stowed seat is closed, and the session of the kept seat is left',
        () => {
          expect(result.exit).toEqual(0);
          expect(result.calls.join('\n')).toContain('kill -TERM 2901');
          expect(result.stdout).toContain('__SESSION_a=gone');
          expect(result.stdout).toContain('__SESSION_b=live');
        },
      );
    });
  });

  given('[case18] a stow, then a resume of the same seat', () => {
    when('[t0] the seat is stowed and then resumed', () => {
      const result = useBeforeAll(async () =>
        runCrew({
          command: [
            SETUP({ shields: '[]', bound: 1 }),
            RECORD('svc-lessons_beav_a'),
            RECORD('svc-lessons_beav_b'),
            BRAIN({
              pid: 1801,
              tree: 'svc-lessons_beav_a',
              role: 'mechanic',
              idleSec: 900,
            }),
            BRAIN({
              pid: 1802,
              tree: 'svc-lessons_beav_b',
              role: 'mechanic',
              idleSec: 10,
            }),
            'export CREWWORK_GIT_ROOT="$CREWWORK_DIR/git"',
            'mkdir -p "$CREWWORK_GIT_ROOT/sandpine/_worktrees/svc-lessons.beav.a"',
            'crew.stow --mode apply',
            'crew.resume --tree svc-lessons.beav.a --who mechanic --mode apply',
          ].join('\n'),
        }),
      );
      then('the resume reads the id the stow recorded', () => {
        expect(result.exit).toEqual(0);
        const calls = result.calls.join('\n');
        expect(calls).toContain('kill -TERM 1801');
        expect(calls).toContain('--resume sid-1801');
        expect(result.stdout).toContain(
          'resume: rhx git.crew.resume --tree svc-lessons.beav.a --who mechanic',
        );
        expect(asMasked(result.stdout)).toMatchSnapshot();
      });
    });
  });
});
