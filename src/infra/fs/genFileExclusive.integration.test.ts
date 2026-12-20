import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { genFileExclusive } from './genFileExclusive';

// a body large enough that its write takes real time, so a reader in another process can catch it
const BYTES_PAD = 4 * 1024 * 1024;
const asBytesOfEntry = (input: { entry: number }): string =>
  `${JSON.stringify({ entry: input.entry, pad: 'x'.repeat(BYTES_PAD) })}\n`;

/**
 * .what = a reader in its own process that scans `*.json` in a tight loop, as the grove reader does
 * .why = a part of a file shows only to a reader that runs beside the writer, not between its awaits
 * .note = it prints the byte length of every read it made, one per line, once the stop file appears
 */
const SCRIPT_READER = `
const fs = require('fs');
const path = require('path');
const [dir, stop] = process.argv.slice(1);
const lengths = [];
while (!fs.existsSync(stop)) {
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    lengths.push(fs.readFileSync(path.join(dir, name)).length);
  }
}
process.stdout.write(lengths.join('\\n'));
`;

describe('genFileExclusive', () => {
  given(
    '[case1] [i011] a reader in another process scans *.json while forty entries land',
    () => {
      when('[t0] the entries are written', () => {
        const result = useThen('each read is a whole entry', async () => {
          const dir = genTempDir({ slug: 'gen-file-exclusive-case1' });
          const stop = join(dir, '..', `${Date.now()}.stop`);

          // start the reader, and let it scan the empty dir first
          const reader = spawn(process.execPath, [
            '-e',
            SCRIPT_READER,
            dir,
            stop,
          ]);
          const chunks: Buffer[] = [];
          reader.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
          const exited = new Promise((done) => reader.on('exit', done));

          const wins: boolean[] = [];
          for (let entry = 0; entry < 40; entry++)
            wins.push(
              await genFileExclusive({
                path: join(dir, `entry${entry}.json`),
                bytes: asBytesOfEntry({ entry }),
              }),
            );

          await fs.writeFile(stop, '');
          await exited;
          const lengths = Buffer.concat(chunks)
            .toString()
            .split('\n')
            .filter((line) => line !== '')
            .map(Number);
          const names = await fs.readdir(dir);
          return { wins, lengths, names };
        });

        then('each entry is written once', () => {
          expect(result.wins.every(Boolean)).toEqual(true);
        });

        then('the reader read entries while they landed', () => {
          expect(result.lengths.length).toBeGreaterThan(0);
        });

        then('every read saw a whole entry, never an empty or part one', () => {
          const lengthWhole = asBytesOfEntry({ entry: 0 }).length;
          const lengthsPartial = result.lengths.filter(
            // an entry index of two digits is one byte longer
            (length) => length !== lengthWhole && length !== lengthWhole + 1,
          );
          expect(lengthsPartial).toEqual([]);
        });

        then('no temp file is left beside the entries', () => {
          expect(
            result.names.filter((name) => !name.endsWith('.json')),
          ).toEqual([]);
        });
      });
    },
  );

  given('[case2] [i011] a second write to an entry that already stands', () => {
    when('[t0] it is written', () => {
      const result = useThen('the first entry is kept as is', async () => {
        const dir = genTempDir({ slug: 'gen-file-exclusive-case2' });
        const path = join(dir, '7f3e9a02.json');
        const isFirst = await genFileExclusive({
          path,
          bytes: '{"first":1}\n',
        });
        const isSecond = await genFileExclusive({
          path,
          bytes: '{"second":2}\n',
        });
        const bytesAfter = await fs.readFile(path, 'utf8');
        const names = await fs.readdir(dir);
        return { isFirst, isSecond, bytesAfter, names };
      });

      then('the first write wins and the second is a no-op', () => {
        expect(result.isFirst).toEqual(true);
        expect(result.isSecond).toEqual(false);
        expect(result.bytesAfter).toEqual('{"first":1}\n');
      });

      then('no temp file is left', () => {
        expect(result.names).toEqual(['7f3e9a02.json']);
      });
    });
  });
});
