import { genPhoneRefusal } from '@src/domain.operations/phone/render/genPhoneRefusal';

/**
 * .what = the clone name after the `@:` of a `--for` value, or null where `--for` is absent
 * .why = a seat is named `@:<clone>`, as `rhx enroll --as @:<slug>` names one; a value without the
 *        prefix, or with no name, is refused with the form to type
 */
export const asPhoneForCloneName = (input: {
  raw: string | boolean | undefined;
}): string | null => {
  if (input.raw === undefined) return null;
  const name =
    typeof input.raw === 'string' && input.raw.startsWith('@:')
      ? input.raw.slice(2)
      : null;
  if (name) return name;
  throw genPhoneRefusal({
    vibe: 'bummer, that seat is not named right',
    headline: `--for ${typeof input.raw === 'string' ? input.raw : '(no value)'} is not @:<clone>`,
    nodes: [
      { text: 'name the seat with the @: prefix, e.g. --for @:mechanic' },
      {
        text: '<clone> is a slug, a full serial, or the first 8 hex of a serial; see the roster: rhx clone list',
      },
    ],
  });
};
