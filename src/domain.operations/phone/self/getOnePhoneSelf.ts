import { basename } from 'path';

import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import { asPhoneContactsSetCommand } from '@src/domain.operations/phone/contacts/asPhoneContactsSetCommand';

import type { PhoneContext } from '../PhoneContext';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { getOnePhoneTreeDirOfCwd } from '../tree/getOnePhoneTreeDirOfCwd';
import { getOnePhoneCloneOfSelf } from './getOnePhoneCloneOfSelf';

/**
 * .what = finds the clone this phone verb runs as
 * .why = a text is sent from, and read in, the mailbox of the clone that runs the verb; its
 *        name (the slug, or the serial where it has none) keys the seat and names the address
 *
 * .note = `forClone` (the name after `--for @:`) names the seat by slug, full serial, or the first
 *         8 hex of a serial, and stands in for the shell's serial; whether the caller may name it
 *         is for the cli to rule
 *
 * .note = the serial comes from `RHACHET_CLONE_SERIAL`, which rhachet sets in every tool call a
 *         clone makes; one `clone list` names its slug. `clone whoami` is not used: it takes
 *         seconds, and it reads the same env var
 */
export const getOnePhoneSelf = async (
  input: {
    serial: string | null;
    forClone: string | null;
    pitch: 'meter' | null;
  },
  context: Pick<PhoneContext, 'groveSelf' | 'sdkClone'>,
): Promise<PhoneSelf> => {
  // a phone verb must run inside an enrolled clone, or name its seat
  if (!input.serial && input.forClone === null)
    throw genPhoneRefusal({
      vibe: 'bummer, no clone holds this phone',
      headline: 'the phone runs only inside an enrolled clone',
      nodes: [
        { text: 'RHACHET_CLONE_SERIAL is not set in this shell' },
        { text: 'run it from a clone: rhx enroll claude --as @:<slug>' },
        // the meter governs a change of contacts alone, so only a grant or revoke pitches it
        ...(input.pitch === 'meter'
          ? [
              {
                text: 'a human holds no mailbox; a human lifts the meter, so a clone may grant its contacts',
                children: [
                  { text: 'lift it: rhx phone.contacts.uses allow' },
                  {
                    text: `then, in the clone: ${asPhoneContactsSetCommand({ address: '<address>', forClone: null })}`,
                  },
                ],
              },
              {
                text: 'a human adds a contact from his own terminal in this tree',
                children: [
                  {
                    text: asPhoneContactsSetCommand({
                      address: '<address>',
                      forClone: '<clone>',
                    }),
                  },
                ],
              },
            ]
          : []),
      ],
    });

  // find the tree the clone works in
  const treeDir = getOnePhoneTreeDirOfCwd();

  // find the clone's slug, if it has one
  const clones = await context.sdkClone.getAllClones({ treeDir });
  const pick = getOnePhoneCloneOfSelf({
    clones,
    forClone: input.forClone,
    serial: input.serial,
  });
  if (pick.verdict === 'NAME_ABSENT')
    throw genPhoneRefusal({
      vibe: 'bummer, no such clone here',
      headline: `no clone named ${input.forClone} is enrolled in this tree`,
      nodes: [
        {
          text: '--for names a slug, a full serial, or the first 8 hex of a serial',
        },
        { text: 'see the roster: rhx clone list' },
      ],
    });
  if (pick.verdict === 'NAME_AMBIGUOUS')
    throw genPhoneRefusal({
      vibe: 'bummer, that name fits two clones',
      headline: `${input.forClone} fits ${pick.named.length} clones in this tree`,
      nodes: [
        {
          text: `they are: ${Array.from(pick.named, (clone) => clone.slug ?? clone.serial).join(', ')}`,
        },
        {
          text: 'name one by its slug or its full serial; see the roster: rhx clone list',
        },
      ],
    });
  if (pick.verdict === 'SERIAL_ABSENT')
    throw genPhoneRefusal({
      vibe: 'bummer, this clone is not on the roster here',
      headline: `no clone with serial ${input.serial} is enrolled in ${basename(treeDir)}`,
      nodes: [
        {
          text: "this shell's RHACHET_CLONE_SERIAL names a clone the tree does not hold: a stale shell, or a clone of another tree",
        },
        { text: 'the phone signs each text with the clone that sends it' },
        {
          text: 'run the phone from the clone itself, in its own tree; see the roster: rhx clone list',
        },
      ],
    });

  const found = pick.clone;
  return new PhoneSelf({
    serial: found.serial,
    treeDir,
    address: new PhoneAddress({
      grove: context.groveSelf,
      tree: basename(treeDir),
      clone: found.slug ?? found.serial,
    }),
  });
};
