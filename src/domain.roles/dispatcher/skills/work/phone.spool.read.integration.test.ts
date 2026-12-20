import { type ChildProcessWithoutNullStreams, spawn } from 'child_process';
import { promises as fs } from 'fs';
import { now, subDuration } from 'iso-time';
import { join } from 'path';
import { createInterface } from 'readline';
import { genTempDir, given, then, useThen, when } from 'test-fns';
import { setTimeout as sleep } from 'timers/promises';

import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { PhoneTextReceipt } from '@src/domain.objects/phone/PhoneTextReceipt';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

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
    what: 'lesson reminder for kai is ready',
    status: 'QUEUED',
    reason: null,
  });

/**
 * .what = a reader process on a temp spool, with every line it wrote down the tether
 */
const genReader = (input: { spoolDir: string; args?: string[] }) => {
  const child: ChildProcessWithoutNullStreams = spawn(process.execPath, [
    READER,
    ...(input.args ?? [
      input.spoolDir,
      LAPTOP,
      String(SPAN_HEARTBEAT_MS),
      String(SPAN_SCAN_MS),
    ]),
  ]);
  const lines: string[] = [];
  const stderr: string[] = [];
  createInterface({ input: child.stdout }).on('line', (line) =>
    lines.push(line),
  );
  child.stderr.on('data', (chunk: Buffer) => stderr.push(chunk.toString()));
  const exited = new Promise<number | null>((done) =>
    child.on('exit', (code) => done(code)),
  );
  const waitFor = async (
    isDone: () => boolean | Promise<boolean>,
    limitMs = 5000,
  ): Promise<void> => {
    const start = Date.now();
    while (!(await isDone())) {
      if (Date.now() - start > limitMs)
        throw new Error(`reader wait timed out; lines: ${lines.join(' | ')}`);
      await sleep(20);
    }
  };
  const send = (line: string) => child.stdin.write(`${line}\n`);
  return { child, lines, stderr, exited, waitFor, send };
};

const asEntryLines = (lines: string[]) =>
  lines.filter((line) => line.startsWith('entry\t'));

const isPresent = (path: string) =>
  fs.stat(path).then(
    () => true,
    () => false,
  );

describe('phone.spool.read.mjs', () => {
  given(
    '[case1] [i6] a spool with one entry for the laptop, and a receipt',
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
          const entryStat = await fs.stat(
            join(groveDir, `tree=${TREE}`, 'text1.json'),
          );
          const readStat = await fs.stat(
            join(groveDir, `tree=${TREE}`, '.puller'),
          );
          const isReached = await isPresent(join(groveDir, '.puller'));
          reader.child.kill();
          return {
            lines: [...reader.lines],
            entryMtimeMs: entryStat.mtimeMs,
            readMtimeMs: readStat.mtimeMs,
            isReached,
          };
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
              'lesson reminder for kai is ready',
            );
          },
        );

        then('the receipt is never offered as an entry', () => {
          expect(result.lines.some((line) => line.includes('text0'))).toBe(
            false,
          );
        });

        then('the read marker is no older than the entry it offered', () => {
          expect(result.readMtimeMs).toBeGreaterThanOrEqual(
            result.entryMtimeMs,
          );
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
        const receipt = await daoPhoneSpool.getOneReceipt({
          spoolDir,
          grove: LAPTOP,
          tree: TREE,
          uuid: 'text3',
        });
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
        expect(result.names.sort()).toEqual(['.puller', 'text3.receipt.json']);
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
        return { receipt: await read() };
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
        expect(result.names.sort()).toEqual(['.puller', 'text7.json']);
      });
    });
  });
});
