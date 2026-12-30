#!/usr/bin/env node
/**
 * .what = the stow choice: which live brains a grove sets aside, from facts it was handed
 * .why  = the choice is pure, so it is unit-clamped with no process, no clock, no ssh.
 *         the bash side gathers the facts (proc walk, session files, shields, budgets)
 *         and applies the plan; this module only decides.
 *
 * usage: node stowwork.mjs < facts.json   → plan json on stdout
 *
 * facts = {
 *   staleSec: number,                     // idle age that stows with no pressure (3 days)
 *   seats: [{
 *     pid, tree, clone, seat,             // seat = 'worker' | 'foreman' | 'reviewer'
 *     reach,                              // 'local' | 'remote' (of the crew's grove entry)
 *     target,                             // 'directive:<slug>' | 'org:<org>'
 *     bound,                              // crews bound of that target, or null (no bound)
 *     idleSec, busy,
 *     shields: { eyes, fire, urgent },
 *   }]
 * }
 *
 * plan = { targets: [{ target, bound, live, keep: [...], stow: [{...seat, reason}] }],
 *          blocked: [target...],           // over bound after the stow
 *          blockedWhy: [{ target, bound, shielded: [{tree,clone,shield}], byRule }] }
 *                                          // shielded = a human can lift; byRule = duct seats kept by rule
 */

const SEAT_KINDS = ['worker', 'foreman', 'reviewer'];

/**
 * .what = the shield that keeps a seat from a stow, or null
 * .why  = one reader of the shield order, so the plan and the render agree
 */
const getShieldOf = (seat) => {
  if (seat.shields?.eyes) return 'eyes';
  if (seat.shields?.fire) return 'fire';
  if (seat.shields?.urgent) return 'urgent';
  if (seat.busy) return 'turn in flight';
  return null;
};

/**
 * .what = the facts, checked at the boundary
 * .why  = an unknown shape stops the run, so a changed fact never reads as a quiet default
 */
const asFacts = (input) => {
  if (!input || !Array.isArray(input.seats)) throw new Error('facts: seats is owed');
  if (typeof input.staleSec !== 'number') throw new Error('facts: staleSec is owed');
  for (const seat of input.seats) {
    for (const key of ['pid', 'tree', 'target', 'idleSec']) {
      if (seat[key] === undefined || seat[key] === null) {
        throw new Error(`facts: seat ${seat.tree ?? '?'} lacks ${key}`);
      }
    }
    if (!SEAT_KINDS.includes(seat.seat)) throw new Error(`facts: seat ${seat.tree} has unknown kind '${seat.seat}'`);
    if (seat.reach !== 'local' && seat.reach !== 'remote') throw new Error(`facts: seat ${seat.tree} has unknown reach '${seat.reach}'`);
  }
  return input;
};

/** a duct seat: foreman or reviewer */
const isDuctSeat = (seat) => seat.seat === 'foreman' || seat.seat === 'reviewer';

/**
 * .what = the plan: which seats stow and which stay, per target
 * .why  = the choice is pure, so a clamp proves it with no process
 */
export const getStowPlan = (input) => {
  const facts = asFacts(input);
  const seatsByTarget = {};
  for (const seat of facts.seats) {
    seatsByTarget[seat.target] = seatsByTarget[seat.target] ?? [];
    seatsByTarget[seat.target].push(seat);
  }

  const targets = [];
  const blocked = [];
  const blockedWhy = [];
  for (const target of Object.keys(seatsByTarget)) {
    const seats = seatsByTarget[target];
    const bound = seats[0].bound ?? null;
    const over = bound === null ? 0 : Math.max(0, seats.length - bound);
    const chosen = {}; // pid → reason

    // coldest first
    const cold = [...seats].sort((a, b) => b.idleSec - a.idleSec);

    // a duct seat may go only on a local crew, and only with the last other live seat of its crew
    const mayGo = (seat) => {
      if (getShieldOf(seat)) return false;
      if (!isDuctSeat(seat)) return true;
      if (seat.reach === 'remote') return false;
      return seats.filter((s) => s.tree === seat.tree).every((s) => s.pid === seat.pid || chosen[s.pid]);
    };

    // two passes, so a duct seat is weighed after the workers of its crew were chosen
    for (const pass of [0, 1]) {
      for (const seat of cold) {
        if (chosen[seat.pid]) continue;
        if (pass === 0 && isDuctSeat(seat)) continue;
        if (!mayGo(seat)) continue;

        // stale goes whatever the target reads
        if (seat.idleSec >= facts.staleSec) {
          chosen[seat.pid] = 'stale';
          continue;
        }

        // over the bound goes coldest first, until the target is back at its bound
        if (Object.keys(chosen).length < over) chosen[seat.pid] = 'over-budget';
      }
    }

    const stow = [];
    const keep = [];
    for (const seat of seats) {
      if (chosen[seat.pid]) {
        stow.push({ ...seat, reason: chosen[seat.pid] });
        continue;
      }
      keep.push({ ...seat, shield: getShieldOf(seat) });
    }
    if (over > 0 && keep.length > bound) {
      blocked.push(target);
      // why it stays over: shields a human can lift, and duct seats kept by rule
      blockedWhy.push({
        target,
        bound,
        shielded: keep.flatMap((s) => (s.shield ? [{ tree: s.tree, clone: s.clone, shield: s.shield }] : [])),
        byRule: keep.filter((s) => !s.shield).length,
      });
    }
    targets.push({ target, bound, live: seats.length, keep, stow });
  }
  return { targets, blocked, blockedWhy };
};

// cli: facts on stdin, plan on stdout; a bad shape exits 2 with the cause named
if (import.meta.url === `file://${process.argv[1]}`) {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  try {
    const facts = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    process.stdout.write(JSON.stringify(getStowPlan(facts)));
  } catch (error) {
    process.stderr.write(`✋ ConstraintError: stowwork: ${error.message}\n`);
    process.exit(2);
  }
}
