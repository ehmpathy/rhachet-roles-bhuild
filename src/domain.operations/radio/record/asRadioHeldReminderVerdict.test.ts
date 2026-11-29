import { addDuration, asIsoTimeStamp, subDuration } from 'iso-time';
import { given, then, when } from 'test-fns';

import { RadioChannel } from '@src/domain.objects/RadioChannel';
import { RADIO_HELD_BOUND } from '@src/domain.objects/RadioHeldBound';
import { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';
import { RadioTaskRecordStatus } from '@src/domain.objects/RadioTaskRecordStatus';
import { RadioTaskRepo } from '@src/domain.objects/RadioTaskRepo';

import { asRadioHeldOutput } from './asRadioHeldOutput';
import { asRadioHeldReminderVerdict } from './asRadioHeldReminderVerdict';

const NOW = asIsoTimeStamp('2033-05-18T03:33:20Z');

const genAged = (input: {
  key: string;
  ageMin: number;
  ageBy?: 'heldAt' | 'file mtime';
  ownerSeat?: string | null;
  awaitingHuman?: string | null;
  askRef?: string | null;
  reason?: string | null;
  lift?: string | null;
}) => {
  const age = { minutes: input.ageMin };
  return {
    lift: input.lift ?? null,
    record: new RadioTaskRecord({
      key: input.key,
      kind: 'create',
      repo: new RadioTaskRepo({ owner: 'sandpine', name: 'svc-lessons' }),
      via: RadioChannel.GH_ISSUES,
      auth: null,
      idem: null,
      title: 'book-a-lesson reminder',
      description: 'remind the surfer of their lesson',
      exid: null,
      status: null,
      recordStatus: RadioTaskRecordStatus.QUEUED,
      reason: input.reason ?? null,
      heldSeq: 1,
      deliveredExid: null,
      ownerSeat: input.ownerSeat ?? null,
      awaitingHuman: input.awaitingHuman ?? null,
      askRef: input.askRef ?? null,
    }),
    since: subDuration(NOW, age),
    age,
    ageBy: input.ageBy ?? ('heldAt' as const),
  };
};

type Aged = ReturnType<typeof genAged>;

// the stock line the real `get --when hook.onStop` prints for these records, so each snapshot
// shows the systemMessage a seat reads, never a line no surface emits
const asStock = (input: { aged: Aged[] }): string | null =>
  asRadioHeldOutput({
    held: input.aged.map(({ record, lift }) => ({ record, lift })),
    mode: 'hook.onStop',
  });

// judge the records against the stock line built from them
const judge = (input: { aged: Aged[] }) =>
  asRadioHeldReminderVerdict({
    stockLine: asStock({ aged: input.aged }),
    aged: input.aged,
  });

describe('asRadioHeldReminderVerdict', () => {
  given('[case1] no queued record', () => {
    when('[t0] judged', () => {
      then('it prints naught, exits 0, and never goes stale', () => {
        expect(
          asRadioHeldReminderVerdict({ stockLine: null, aged: [] }),
        ).toEqual({
          stdout: null,
          stderr: null,
          exitCode: 0,
          staleAt: null,
        });
      });
    });
  });

  given('[case2] one record under the bound', () => {
    const aged = [genAged({ key: 'k1', ageMin: 5, ownerSeat: 'seat1' })];
    when('[t0] judged', () => {
      const verdict = judge({ aged });
      then('stdout is the stock line alone, as a systemMessage', () => {
        expect(verdict.stdout).toEqual(
          JSON.stringify({ systemMessage: asStock({ aged }) }),
        );
      });
      then('no block', () => {
        expect(verdict.stderr).toBeNull();
        expect(verdict.exitCode).toEqual(0);
      });
      then(
        'it goes stale the second after the record crosses the bound',
        () => {
          expect(verdict.staleAt).toEqual(
            addDuration(aged[0]!.since, { ...RADIO_HELD_BOUND, seconds: 1 }),
          );
        },
      );
    });
  });

  given('[case3] the bound itself, exactly 30 min', () => {
    when('[t0] judged', () => {
      then('it does not block: the bound is past 30 min, not at it', () => {
        const verdict = judge({ aged: [genAged({ key: 'k1', ageMin: 30 })] });
        expect(verdict.exitCode).toEqual(0);
      });
    });
  });

  given('[case4] one record past the bound that this worktree can move', () => {
    when('[t0] judged', () => {
      const aged = [genAged({ key: 'k1', ageMin: 31, ownerSeat: 'seat1' })];
      const verdict = judge({ aged });
      then('it exits 2 with the next acts on stderr', () => {
        expect(verdict.exitCode).toEqual(2);
        expect(verdict.stderr).toContain(
          '✋ ConstraintError: 1 held radio record',
        );
        expect(verdict.stderr).toContain(
          'held 31m (by push stamp) · owner seat1',
        );
        expect(verdict.stderr).toContain('rhx radio.task.queue drain');
        expect(verdict.stderr).toContain(
          'rhx radio.task.queue set --uuid k1 --awaiting-human <who> --ask <ref>',
        );
      });
      then('the stock line still prints', () => {
        expect(verdict.stdout).toEqual(
          JSON.stringify({ systemMessage: asStock({ aged }) }),
        );
      });
      then('it goes stale when the shown age reads one minute more', () => {
        expect(verdict.staleAt).toEqual(addDuration(NOW, { minutes: 1 }));
      });
      then('the block reads as the gallery shows', () => {
        expect(verdict.stderr).toMatchSnapshot();
      });
    });
  });

  given(
    '[case5] a record past the bound that awaits a human, with its ask on file',
    () => {
      when('[t0] judged', () => {
        const aged = [
          genAged({
            key: 'k1',
            ageMin: 31,
            ownerSeat: 'seat1',
            awaitingHuman: 'commander',
            askRef: 'bulletin:grant-issues-write',
            reason: 'upstream:access',
          }),
        ];
        const verdict = judge({ aged });
        then('it never blocks the stop', () => {
          expect(verdict.exitCode).toEqual(0);
          expect(verdict.stderr).toBeNull();
        });
        then(
          'stdout names its age, owner, and ask beside the stock line',
          () => {
            expect(verdict.stdout).toEqual(
              JSON.stringify({
                systemMessage: `${asStock({ aged })} · of these, waits on commander: uuid k1 · held 31m · owner seat1 · ask bulletin:grant-issues-write`,
              }),
            );
            expect(verdict.stdout).toMatchSnapshot();
          },
        );
        then(
          'it goes stale when the shown age reads one minute more, so a kept line never freezes it',
          () => {
            expect(verdict.staleAt).toEqual(addDuration(NOW, { minutes: 1 }));
          },
        );
      });
    },
  );

  given('[case6] a half ask: a human named, no ask on file', () => {
    when('[t0] judged past the bound', () => {
      then('it blocks: only a whole ask lets a stale record pass', () => {
        const verdict = judge({
          aged: [
            genAged({ key: 'k1', ageMin: 31, awaitingHuman: 'commander' }),
          ],
        });
        expect(verdict.exitCode).toEqual(2);
      });
    });
  });

  given(
    '[case7] a prior version wrote the record: no owner, age by file mtime',
    () => {
      when('[t0] judged past the bound', () => {
        then(
          'the block names the age source and that no owner is on record',
          () => {
            const verdict = judge({
              aged: [genAged({ key: 'k1', ageMin: 31, ageBy: 'file mtime' })],
            });
            expect(verdict.stderr).toContain(
              'held 31m (by file mtime) · owner none recorded',
            );
          },
        );
      });
    },
  );

  given('[case8] two records past the bound and one under it', () => {
    when('[t0] judged', () => {
      const aged = [
        genAged({ key: 'k1', ageMin: 45 }),
        genAged({ key: 'k2', ageMin: 120 }),
        genAged({ key: 'k3', ageMin: 10 }),
      ];
      const verdict = judge({ aged });
      then('the header counts both, and each gets its own branch', () => {
        expect(verdict.stderr).toContain(
          '✋ ConstraintError: 2 held radio records',
        );
        expect(verdict.stderr).toContain('k1 → sandpine/svc-lessons');
        expect(verdict.stderr).toContain('k2 → sandpine/svc-lessons');
        expect(verdict.stderr).not.toContain('k3 →');
      });
      then('the plural block renders as the seat reads it', () => {
        expect(verdict.stderr).toMatchSnapshot();
      });
      then(
        'it goes stale at the earliest clock change: a shown age next minute, before the under-bound cross',
        () => {
          expect(verdict.staleAt).toEqual(addDuration(NOW, { minutes: 1 }));
        },
      );
    });
  });

  given(
    '[case9] a record under the bound that awaits a human, with its ask on file',
    () => {
      when('[t0] judged', () => {
        const aged = [
          genAged({
            key: 'k1',
            ageMin: 5,
            ownerSeat: 'seat1',
            awaitingHuman: 'commander',
            askRef: 'bulletin:grant-issues-write',
          }),
        ];
        const verdict = judge({ aged });
        then('it never blocks the stop', () => {
          expect(verdict.exitCode).toEqual(0);
          expect(verdict.stderr).toBeNull();
        });
        then(
          'stdout is the stock line plus the await note, as under the bound as past it',
          () => {
            expect(verdict.stdout).toEqual(
              JSON.stringify({
                systemMessage: `${asStock({ aged })} · of these, waits on commander: uuid k1 · held 5m · owner seat1 · ask bulletin:grant-issues-write`,
              }),
            );
            expect(verdict.stdout).toMatchSnapshot();
          },
        );
        then('it goes stale when the shown age reads one minute more', () => {
          expect(verdict.staleAt).toEqual(addDuration(NOW, { minutes: 1 }));
        });
      });
    },
  );

  given(
    '[case10] one record awaits a human, and another this worktree can move is past the bound',
    () => {
      when('[t0] judged', () => {
        const verdict = judge({
          aged: [
            genAged({
              key: 'k1',
              ageMin: 50,
              ownerSeat: 'seat1',
              awaitingHuman: 'commander',
              askRef: 'bulletin:grant-issues-write',
            }),
            genAged({ key: 'k2', ageMin: 45, ownerSeat: 'seat1' }),
          ],
        });
        then('it blocks the stop on the movable record alone', () => {
          expect(verdict.exitCode).toEqual(2);
          expect(verdict.stderr).toContain(
            '✋ ConstraintError: 1 held radio record',
          );
          expect(verdict.stderr).toContain('k2 → sandpine/svc-lessons');
          expect(verdict.stderr).not.toContain('k1 →');
        });
        then('stdout still names the record that awaits a human', () => {
          expect(verdict.stdout).toContain(
            'waits on commander: uuid k1 · held 50m · owner seat1',
          );
        });
        then('both outputs render as the seat reads them', () => {
          expect({
            stdout: verdict.stdout,
            stderr: verdict.stderr,
            exitCode: verdict.exitCode,
          }).toMatchSnapshot();
        });
        then(
          'it goes stale at the earliest shown age next minute, over both records',
          () => {
            expect(verdict.staleAt).toEqual(addDuration(NOW, { minutes: 1 }));
          },
        );
      });
    },
  );

  given('[case11] a record past the bound at a shut gate', () => {
    when('[t0] judged', () => {
      const verdict = judge({
        aged: [
          genAged({
            key: 'k1',
            ageMin: 31,
            ownerSeat: 'seat1',
            lift: 'rhx radio.uses --org sandpine allow',
          }),
        ],
      });
      then('it blocks the stop', () => {
        expect(verdict.exitCode).toEqual(2);
      });
      then(
        "the first act it offers is the human's lift, then the drain",
        () => {
          const lines = (verdict.stderr ?? '').split('\n');
          expect(lines[2]).toEqual(
            "   │  ├─ its gate is shut; lift it (a human's act): rhx radio.uses --org sandpine allow",
          );
          expect(lines[3]).toEqual(
            '   │  ├─ then deliver it: rhx radio.task.queue drain',
          );
        },
      );
      then('the block renders as the seat reads it', () => {
        expect(verdict.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case12] a record past the bound, set aside on a fault', () => {
    when('[t0] judged', () => {
      const verdict = judge({
        aged: [
          genAged({
            key: 'k1',
            ageMin: 31,
            ownerSeat: 'seat1',
            reason: 'upstream:access',
          }),
        ],
      });
      then('the block names why it was queued, behind its label', () => {
        expect(verdict.stderr).toContain(
          'k1 → sandpine/svc-lessons · held 31m (by push stamp) · owner seat1 · why queued: upstream:access',
        );
      });
      then('the block renders as the seat reads it', () => {
        expect(verdict.stderr).toMatchSnapshot();
      });
    });
    when('[t1] judged, where the record has no reason', () => {
      const verdict = judge({
        aged: [
          genAged({ key: 'k1', ageMin: 31, ownerSeat: 'seat1', reason: null }),
        ],
      });
      then('the label says none recorded', () => {
        expect(verdict.stderr).toContain(
          'k1 → sandpine/svc-lessons · held 31m (by push stamp) · owner seat1 · why queued: none recorded',
        );
      });
    });
  });
});
