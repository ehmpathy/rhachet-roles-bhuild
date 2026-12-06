import { asPhoneKeyNameScoped } from './asPhoneKeyNameScoped';

/**
 * .what = every place a key may sit, in the order a read should try them
 * .why = a read does not know which vault the human picked; it tries the reach form, then the
 *        scoped-name form, and the first that is found is the key
 */
export const getAllPhoneKeyAddresses = (input: {
  key: string;
  reach: string;
}): { key: string; reach: string | null }[] => [
  { key: input.key, reach: input.reach },
  { key: asPhoneKeyNameScoped(input), reach: null },
];
