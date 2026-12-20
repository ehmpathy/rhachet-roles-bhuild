import { type ChildProcessWithoutNullStreams, spawn } from 'child_process';
import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { now, subDuration } from 'iso-time';
import { join } from 'path';
import { createInterface } from 'readline';
import { genTempDir, given, then, useThen, when } from 'test-fns';
import { setTimeout as sleep } from 'timers/promises';

import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { PhoneTextReceipt } from '@src/domain.objects/phone/PhoneTextReceipt';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import { asErrorCode } from '@src/infra/errors/asErrorCode';

const READER = join(__dirname, 'phone.spool.read.mjs');
const LAPTOP = 'pop-os';
const TREE = 'notebook';
const SPAN_HEARTBEAT_MS = 300;
const SPAN_SCAN_MS = 50;

const genRecord = (input: { uuid: string }): PhoneTextRecord =>
  new PhoneTextRecord({
    uuid: input.uuid,
    way: 'in',
    group: null,
    re: null,
    from: 'phone://grove=grove-sandpine-v20260901/tree=svc-lessons/clone=mechanic',
    to: `phone://grove=${LAPTOP}/tree=${TREE}/clone=director`,
    what: 'lesson reminder for bert is ready',
    status: 'QUEUED',
    reason: null,
  });

/**
 * .what = a reader process on a temp spool, with every line it wrote down the tether
 * .note = it sends a beat up each heartbeat, as a laptop does, unless the case asks for a silent one
 */
const genReader = (input: {
  spoolDir: string;
  args?: string[];
  isLaptopSilent?: boolean;
  cwd?: string;
}) => {
  const child: ChildProcessWithoutNullStreams = spawn(
    process.execPath,
    [
      READER,
      ...(input.args ?? [
        input.spoolDir,
        LAPTOP,
        String(SPAN_HEARTBEAT_MS),
        String(SPAN_SCAN_MS),
      ]),
    ],
    { cwd: input.cwd },
  );
  const lines: string[] = [];
  const stderr: string[] = [];
  createInterface({ input: child.stdout }).on('line', (line) =>
    lines.push(line),
  );
  child.stderr.on('data', (chunk: Buffer) => stderr.push(chunk.toString()));
  // a beat after the reader left meets a closed pipe; any other stdin fault fails the test loud
  child.stdin.on('error', (error: unknown) => {
    if (
      ['EPIPE', 'ERR_STREAM_DESTROYED'].includes(asErrorCode({ error }) ?? '')
    )
      return;
    throw error;
  });
  const beats = setInterval(() => {
    if (!input.isLaptopSilent && child.stdin.writable)
      child.stdin.write('beat\n');
  }, SPAN_HEARTBEAT_MS);
  const exited = new Promise<number | null>((done) =>
    child.on('exit', (code) => {
      clearInterval(beats);
      done(code);
    }),
  );
  const waitFor = async (
    isDone: () => boolean | Promise<boolean>,
    limitMs = 5000,
  ): Promise<void> => {
    const start = Date.now();
    while (!(await isDone())) {
      if (Date.now() - start > limitMs)
        throw new MalfunctionError('reader wait timed out', {
          limitMs,
          lines,
          stderr,
          hint: 'read the reader stderr above; a reader that exits early names its cause there',
        });
      await sleep(20);
    }
  };
  const send = (line: string) => child.stdin.write(`${line}\n`);
  return { child, lines, stderr, exited, waitFor, send };
};

/**
 * .what = a check in its own process that, in a tight loop, each text has its entry or its receipt
 * .note = it prints each uuid it once saw with neither, one per line, once the stop file appears
 */
const SCRIPT_WATCHER = `
const fs = require('fs');
const path = require('path');
const [dir, stop, count] = process.argv.slice(1);
const gaps = new Set();
while (!fs.existsSync(stop)) {
  for (let i = 0; i < Number(count); i++) {
    const uuid = 'text' + i;
    const isEntry =
      fs.existsSync(path.join(dir, uuid + '.json')) ||
      fs.existsSync(path.join(dir, uuid + '.offered.json'));
    const isReceipt = fs.existsSync(path.join(dir, uuid + '.receipt.json'));
    if (!isEntry && !isReceipt) gaps.add(uuid);
  }
}
process.stdout.write([...gaps].join('\\n'));
`;

const asEntryLines = (lines: string[]) =>
  lines.filter((line) => line.startsWith('entry\t'));

const isPresent = (path: string) =>
  fs.stat(path).then(
    () => true,
    (error: unknown) => {
      // only an absent file reads as absent; any other fault fails the test loud
      if (asErrorCode({ error }) === 'ENOENT') return false;
      throw error;
    },
  );

describe('phone.spool.read.mjs', () => {
  given(
    '[case1] [i006] a spool with one entry for the laptop, and a receipt',
    () => {
      when('[t0] the reader starts', () => {
        const result = useThen('it offers the entry once', async () => {
          const spoolDir = genTempDir({ slug: 'phone-spool-read-case1' });
          await daoPhoneSpool.gen({
            spoolDir,
            grove: LAPTOP,
            tree: TREE,
            record: genRecord({ uuid: 'text1' }),
          });
          await daoPhoneSpool.genReceipt({
            spoolDir,
            grove: LAPTOP,
            receipt: new PhoneTextReceipt({
              text: { uuid: 'text0' },
              tree: TREE,
              takenBy: LAPTOP,
              takenAt: now(),
              answer: 'KEPT',
              reason: null,
            }),
          });
          const reader = genReader({ spoolDir });
          await reader.waitFor(() => asEntryLines(reader.lines).length > 0);
          // let several scans pass, to see no second offer
          await sleep(SPAN_SCAN_MS * 6);
          const groveDir = join(spoolDir, `grove=${LAPTOP}`);
          const names = await fs.readdir(join(groveDir, `tree=${TREE}`));
          const isReached = await isPresent(join(groveDir, '.puller'));
          reader.child.kill();
          return { lines: [...reader.lines], names, isReached };
        });

        then('its first line is a heartbeat', () => {
          expect(result.lines[0]).toEqual('heartbeat');
        });

        then(
          'the entry is offered once, by its tree and uuid, as one line',
          () => {
            const entries = asEntryLines(result.lines);
            expect(entries).toHaveLength(1);
            const [verb, tree, uuid, json] = entries[0]!.split('\t');
            expect([verb, tree, uuid]).toEqual(['entry', TREE, 'text1']);
            expect(JSON.parse(json!).record.what).toEqual(
              'lesson reminder for bert is ready',
            );
          },
        );

        then('the receipt is never offered as an entry', () => {
          expect(result.lines.some((line) => line.includes('text0'))).toBe(
            false,
          );
        });

        then('the entry was claimed by its rename before the offer', () => {
          expect(result.names).toContain('text1.offered.json');
          expect(result.names).not.toContain('text1.json');
        });

        then('the reach marker is touched', () => {
          expect(result.isReached).toBe(true);
        });
      });
    },
  );

  given('[case2] a reader already up, with naught spooled', () => {
    when('[t0] an entry lands', () => {
      const result = useThen('it is offered within a scan', async () => {
        const spoolDir = genTempDir({ slug: 'phone-spool-read-case2' });
        const reader = genReader({ spoolDir });
        await reader.waitFor(() => reader.lines.includes('heartbeat'));
        const landedAt = Date.now();
        await daoPhoneSpool.gen({
          spoolDir,
          grove: LAPTOP,
          tree: TREE,
          record: genRecord({ uuid: 'text2' }),
        });
        await reader.waitFor(() => asEntryLines(reader.lines).length > 0);
        const latencyMs = Date.now() - landedAt;
        reader.child.kill();
        return { entries: asEntryLines(reader.lines), latencyMs };
      });

      then('the new entry is offered', () => {
        expect(result.entries[0]).toMatch(/^entry\tnotebook\ttext2\t/);
      });

      then('it is offered within a few scans, not a heartbeat', () => {
        expect(result.latencyMs).toBeLessThan(SPAN_HEARTBEAT_MS);
      });
    });
  });

  given('[case3] [i014] an offered entry the laptop answers', () => {
    when('[t0] it is acked kept, then acked refused', () => {
      const result = useThen('the first answer is kept', async () => {
        const spoolDir = genTempDir({ slug: 'phone-spool-read-case3' });
        await daoPhoneSpool.gen({
          spoolDir,
          grove: LAPTOP,
          tree: TREE,
          record: genRecord({ uuid: 'text3' }),
        });
        const reader = genReader({ spoolDir });
        await reader.waitFor(() => asEntryLines(reader.lines).length > 0);
        reader.send(`ack\t${TREE}\ttext3\tkept`);
        const entryPath = join(
          spoolDir,
          `grove=${LAPTOP}`,
          `tree=${TREE}`,
          'text3.json',
        );
        await reader.waitFor(async () => !(await isPresent(entryPath)));
        reader.send(`ack\t${TREE}\ttext3\trefused\tno clone answers`);
        await sleep(SPAN_SCAN_MS * 4);
        const receipt =
          (
            await daoPhoneSpool.getOneReceipt({
              spoolDir,
              grove: LAPTOP,
              tree: TREE,
              uuid: 'text3',
            })
          )?.receipt ?? null;
        const names = await fs.readdir(
          join(spoolDir, `grove=${LAPTOP}`, `tree=${TREE}`),
        );
        reader.child.kill();
        return { receipt, names };
      });

      then('the dao reads the receipt the reader wrote', () => {
        expect(result.receipt?.answer).toEqual('KEPT');
        expect(result.receipt?.takenBy).toEqual(LAPTOP);
        expect(result.receipt?.tree).toEqual(TREE);
        expect(result.receipt?.reason).toBeNull();
      });

      then('the entry is gone, and no temp file is left', () => {
        expect(result.names.sort()).toEqual(['text3.receipt.json']);
      });
    });

    when('[t1] it is acked refused, with a reason', () => {
      const result = useThen('the receipt carries the reason', async () => {
        const spoolDir = genTempDir({ slug: 'phone-spool-read-case3-t1' });
        await daoPhoneSpool.gen({
          spoolDir,
          grove: LAPTOP,
          tree: TREE,
          record: genRecord({ uuid: 'text4' }),
        });
        const reader = genReader({ spoolDir });
        await reader.waitFor(() => asEntryLines(reader.lines).length > 0);
        reader.send(
          `ack\t${TREE}\ttext4\trefused\tno clone answers to @:director in that tree`,
        );
        const read = () =>
          daoPhoneSpool.getOneReceipt({
            spoolDir,
            grove: LAPTOP,
            tree: TREE,
            uuid: 'text4',
          });
        await reader.waitFor(async () => (await read()) !== null);
        reader.child.kill();
        return { receipt: (await read())?.receipt ?? null };
      });

      then('the receipt says REFUSED, with the reason', () => {
        expect(result.receipt?.answer).toEqual('REFUSED');
        expect(result.receipt?.reason).toEqual(
          'no clone answers to @:director in that tree',
        );
      });
    });
  });

  given('[case4] [i014] receipts 23h and 25h old, and one torn', () => {
    when('[t0] the reader starts', () => {
      const result = useThen('it sweeps the old one alone', async () => {
        const spoolDir = genTempDir({ slug: 'phone-spool-read-case4' });
        const genAged = (uuid: string, hours: number) =>
          daoPhoneSpool.genReceipt({
            spoolDir,
            grove: LAPTOP,
            receipt: new PhoneTextReceipt({
              text: { uuid },
              tree: TREE,
              takenBy: LAPTOP,
              takenAt: subDuration(now(), { hours }),
              answer: 'KEPT',
              reason: null,
            }),
          });
        await genAged('text23h', 23);
        await genAged('text25h', 25);
        const dir = join(spoolDir, `grove=${LAPTOP}`, `tree=${TREE}`);
        await fs.writeFile(join(dir, 'texttorn.receipt.json'), '{"v":1,');
        const reader = genReader({ spoolDir });
        await reader.waitFor(() => reader.lines.includes('heartbeat'));
        const names = await fs.readdir(dir);
        reader.child.kill();
        return { names };
      });

      then('the 25h receipt is removed', () => {
        expect(result.names).not.toContain('text25h.receipt.json');
      });

      then('the 23h receipt and the torn one are kept', () => {
        expect(result.names).toContain('text23h.receipt.json');
        expect(result.names).toContain('texttorn.receipt.json');
      });
    });
  });

  given(
    '[case8] [i014] a watcher in another process while the reader takes eighty texts',
    () => {
      when('[t0] the laptop acks every offered entry kept', () => {
        const result = useThen(
          'no text is ever seen with neither entry nor receipt',
          async () => {
            const spoolDir = genTempDir({ slug: 'phone-spool-read-case8' });
            const count = 80;
            for (let i = 0; i < count; i++)
              await daoPhoneSpool.gen({
                spoolDir,
                grove: LAPTOP,
                tree: TREE,
                record: genRecord({ uuid: `text${i}` }),
              });
            const dir = join(spoolDir, `grove=${LAPTOP}`, `tree=${TREE}`);
            const reader = genReader({ spoolDir });
            await reader.waitFor(
              () => asEntryLines(reader.lines).length >= count,
            );

            // the watcher reads as a withdraw or a status read on the grove would, apart from the reader
            const stop = join(spoolDir, '..', `${Date.now()}.case8.stop`);
            const watcher = spawn(process.execPath, [
              '-e',
              SCRIPT_WATCHER,
              dir,
              stop,
              String(count),
            ]);
            const chunks: Buffer[] = [];
            watcher.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
            const exited = new Promise((done) => watcher.on('exit', done));

            for (let i = 0; i < count; i++)
              reader.send(`ack\t${TREE}\ttext${i}\tkept`);
            await reader.waitFor(
              async () =>
                (await fs.readdir(dir)).filter((name) =>
                  name.endsWith('.receipt.json'),
                ).length === count,
              10000,
            );
            await fs.writeFile(stop, '');
            await exited;
            reader.child.kill();
            const gaps = Buffer.concat(chunks)
              .toString()
              .split('\n')
              .filter((line) => line !== '');
            const names = (await fs.readdir(dir)).filter(
              (name) => name !== '.puller',
            );
            return { gaps, names, count };
          },
        );

        then('the watcher never saw a text with neither', () => {
          expect(result.gaps).toEqual([]);
        });

        then('every entry became a receipt', () => {
          expect(
            result.names.filter((name) => name.endsWith('.receipt.json'))
              .length,
          ).toEqual(result.count);
          expect(
            result.names.filter((name) => !name.endsWith('.receipt.json')),
          ).toEqual([]);
        });
      });
    },
  );

  given('[case5] [i010] a reader whose tether dies', () => {
    when('[t0] its stdout is closed, as a dead ssh closes it', () => {
      const result = useThen('it exits within a heartbeat', async () => {
        const spoolDir = genTempDir({ slug: 'phone-spool-read-case5' });
        const reader = genReader({ spoolDir });
        await reader.waitFor(() => reader.lines.includes('heartbeat'));
        const closedAt = Date.now();
        reader.child.stdout.destroy();
        const code = await reader.exited;
        return { code, exitMs: Date.now() - closedAt };
      });

      then('it exits clean, within two heartbeats', () => {
        expect(result.code).toEqual(0);
        expect(result.exitMs).toBeLessThan(SPAN_HEARTBEAT_MS * 2 + 500);
      });
    });

    when('[t1] its stdin ends', () => {
      const result = useThen('it exits at once', async () => {
        const spoolDir = genTempDir({ slug: 'phone-spool-read-case5-t1' });
        const reader = genReader({ spoolDir });
        await reader.waitFor(() => reader.lines.includes('heartbeat'));
        reader.child.stdin.end();
        return { code: await reader.exited };
      });

      then('it exits clean', () => {
        expect(result.code).toEqual(0);
      });
    });
  });

  given('[case6] a reader called with no laptop', () => {
    when('[t0] it starts', () => {
      const result = useThen('it refuses', async () => {
        const spoolDir = genTempDir({ slug: 'phone-spool-read-case6' });
        const reader = genReader({ spoolDir, args: [spoolDir] });
        const code = await reader.exited;
        return { code, stderr: reader.stderr.join('') };
      });

      then('it exits 2 and names the usage', () => {
        expect(result.code).toEqual(2);
        expect(result.stderr).toContain('✋ ConstraintError: usage:');
      });
    });

    when(
      '[t1] it starts with its argv shifted by one: a grove name as the spool',
      () => {
        const result = useThen('it refuses before any write', async () => {
          const cwd = genTempDir({ slug: 'phone-spool-read-case6-t1' });
          const reader = genReader({
            spoolDir: cwd,
            args: ['pop-os', '60000', String(SPAN_HEARTBEAT_MS)],
            cwd,
          });
          const code = await reader.exited;
          return {
            code,
            stderr: reader.stderr.join(''),
            namesInCwd: await fs.readdir(cwd),
          };
        });

        then('it exits 2 and names what it was given', () => {
          expect(result.code).toEqual(2);
          expect(result.stderr).toContain('spoolDir is an absolute path');
          expect(result.stderr).toContain('"pop-os"');
        });

        then('it writes no dir into the cwd it ran in', () => {
          expect(result.namesInCwd).toEqual([]);
        });
      },
    );

    when('[t2] it starts with a span that is not a whole count of ms', () => {
      const result = useThen('it refuses', async () => {
        const spoolDir = genTempDir({ slug: 'phone-spool-read-case6-t2' });
        const reader = genReader({
          spoolDir,
          args: [spoolDir, LAPTOP, 'soon'],
        });
        const code = await reader.exited;
        return { code, namesInSpool: await fs.readdir(spoolDir) };
      });

      then('it exits 2 and writes no grove dir', () => {
        expect(result.code).toEqual(2);
        expect(result.namesInSpool).toEqual([]);
      });
    });
  });

  given('[case7] a malformed ack line', () => {
    when('[t0] it names a tree with a slash', () => {
      const result = useThen('it is dropped, and the entry stays', async () => {
        const spoolDir = genTempDir({ slug: 'phone-spool-read-case7' });
        await daoPhoneSpool.gen({
          spoolDir,
          grove: LAPTOP,
          tree: TREE,
          record: genRecord({ uuid: 'text7' }),
        });
        const reader = genReader({ spoolDir });
        await reader.waitFor(() => asEntryLines(reader.lines).length > 0);
        reader.send('ack\t../escape\ttext7\tkept');
        await sleep(SPAN_SCAN_MS * 4);
        const names = await fs.readdir(
          join(spoolDir, `grove=${LAPTOP}`, `tree=${TREE}`),
        );
        reader.child.kill();
        return { names };
      });

      then('no receipt is written and the entry stands', () => {
        expect(result.names.sort()).toEqual(['text7.offered.json']);
      });
    });
  });

  given(
    '[case9] [i011] a temp file a write left mid-flight, beside a whole entry',
    () => {
      when('[t0] the reader starts', () => {
        const result = useThen('it offers the whole entry alone', async () => {
          const spoolDir = genTempDir({ slug: 'phone-spool-read-case9' });
          await daoPhoneSpool.gen({
            spoolDir,
            grove: LAPTOP,
            tree: TREE,
            record: genRecord({ uuid: 'text9' }),
          });
          // the shape genFileExclusive writes before its link: half a json body
          await fs.writeFile(
            join(
              spoolDir,
              `grove=${LAPTOP}`,
              `tree=${TREE}`,
              'text8.json.tmp.4242.deadbeef',
            ),
            '{"v":1,"record":{"uuid":"te',
          );
          const reader = genReader({ spoolDir });
          await reader.waitFor(() => asEntryLines(reader.lines).length > 0);
          // let several scans pass, to see the temp file never offered
          await sleep(SPAN_SCAN_MS * 6);
          reader.child.kill();
          return { entries: asEntryLines(reader.lines) };
        });

        then('only the whole entry is offered; the temp file never is', () => {
          expect(result.entries).toHaveLength(1);
          expect(result.entries[0]!.split('\t')[2]).toEqual('text9');
        });
      });
    },
  );

  given(
    '[case10] [i010] a laptop that went to sleep: its pipes stay open, and it sends naught up',
    () => {
      when('[t0] the reader hears no beat for three spans', () => {
        const result = useThen('it exits on its own', async () => {
          const spoolDir = genTempDir({ slug: 'phone-spool-read-case10' });
          const reader = genReader({ spoolDir, isLaptopSilent: true });
          const startedAt = Date.now();
          const code = await reader.exited;
          return {
            code,
            exitMs: Date.now() - startedAt,
            heartbeats: reader.lines.filter((line) => line === 'heartbeat')
              .length,
          };
        });

        then('it exits clean', () => {
          expect(result.code).toEqual(0);
        });

        then('it exits after three silent spans, and before five', () => {
          expect(result.exitMs).toBeGreaterThanOrEqual(SPAN_HEARTBEAT_MS * 3);
          expect(result.exitMs).toBeLessThan(SPAN_HEARTBEAT_MS * 5 + 500);
        });

        then(
          'it marks the grove reached no more once the laptop is gone',
          () => {
            expect(result.heartbeats).toBeLessThanOrEqual(4);
          },
        );
      });
    },
  );

  given(
    '[case11] an offered entry the laptop never acks, as when its take faulted',
    () => {
      when('[t0] the tether stays up', () => {
        const result = useThen(
          'the entry is offered again, at a span that doubles',
          async () => {
            const spoolDir = genTempDir({ slug: 'phone-spool-read-case11' });
            await daoPhoneSpool.gen({
              spoolDir,
              grove: LAPTOP,
              tree: TREE,
              record: genRecord({ uuid: 'text11' }),
            });
            const reader = genReader({ spoolDir });
            await reader.waitFor(() => asEntryLines(reader.lines).length >= 1);
            const firstAt = Date.now();
            await reader.waitFor(() => asEntryLines(reader.lines).length >= 2);
            const secondAt = Date.now();
            await reader.waitFor(() => asEntryLines(reader.lines).length >= 3);
            const thirdAt = Date.now();

            // once acked, it is offered no more
            reader.send(`ack\t${TREE}\ttext11\tkept`);
            await sleep(SPAN_HEARTBEAT_MS * 5);
            const offers = asEntryLines(reader.lines).length;
            reader.child.kill();
            return {
              spanFirstMs: secondAt - firstAt,
              spanSecondMs: thirdAt - secondAt,
              offers,
            };
          },
        );

        then('it is offered again no sooner than two beats on', () => {
          expect(result.spanFirstMs).toBeGreaterThanOrEqual(
            SPAN_HEARTBEAT_MS * 2 - SPAN_SCAN_MS,
          );
        });

        then('the next span is about twice the first', () => {
          expect(result.spanSecondMs).toBeGreaterThanOrEqual(
            SPAN_HEARTBEAT_MS * 4 - SPAN_SCAN_MS,
          );
        });

        then('the ack ends the offers', () => {
          expect(result.offers).toEqual(3);
        });
      });
    },
  );

  given(
    '[case12] [i006] a withdraw of each of many texts, while the reader offers them',
    () => {
      when('[t0] the two race on every text', () => {
        const result = useThen(
          'each text is withdrawn or offered, never both',
          async () => {
            const spoolDir = genTempDir({ slug: 'phone-spool-read-case12' });
            const count = 120;
            for (let i = 0; i < count; i++)
              await daoPhoneSpool.gen({
                spoolDir,
                grove: LAPTOP,
                tree: TREE,
                record: genRecord({ uuid: `text${i}` }),
              });
            const reader = genReader({ spoolDir });
            const removals = await Promise.all(
              Array.from({ length: count }, (_, i) =>
                daoPhoneSpool
                  .del({
                    spoolDir,
                    grove: LAPTOP,
                    tree: TREE,
                    uuid: `text${i}`,
                  })
                  .then(({ isRemoved }) => ({ uuid: `text${i}`, isRemoved })),
              ),
            );
            // let the reader finish its scans, so every offer it would make is made
            await sleep(SPAN_SCAN_MS * 10);
            reader.child.kill();
            const offered = new Set(
              asEntryLines(reader.lines).map((line) => line.split('\t')[2]),
            );
            const withdrawn = removals
              .filter((removal) => removal.isRemoved)
              .map((removal) => removal.uuid);
            return {
              both: withdrawn.filter((uuid) => offered.has(uuid)),
              neither: removals
                .filter(
                  (removal) => !removal.isRemoved && !offered.has(removal.uuid),
                )
                .map((removal) => removal.uuid),
            };
          },
        );

        then('no text is both withdrawn and offered', () => {
          expect(result.both).toEqual([]);
        });

        then('no text is lost: each one a withdraw missed was offered', () => {
          expect(result.neither).toEqual([]);
        });
      });
    },
  );
});
