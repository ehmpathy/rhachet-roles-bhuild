import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import type { PhoneCredential } from '@src/domain.objects/phone/PhoneCredential';
import type { PhoneEmitOutcome } from '@src/domain.objects/phone/PhoneEmitOutcome';
import type { PhoneInboundText } from '@src/domain.objects/phone/PhoneInboundText';
import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneContext } from '../PhoneContext';
import type { PhoneTreeNode } from '../render/asPhoneTreeLines';

/**
 * .what = one key/value part of a `phone://` address, in the order typed
 */
export interface PhoneAddressPart {
  key: string;
  value: string;
}

/**
 * .what = one credential an adapter needs, named for the keyrack
 * .why = the core asks each adapter which keys it needs and where they sit, so `phone.auth` and
 *        the send gate never name a supplier's keys themselves
 */
export interface PhoneAuthKey {
  /**
   * the keyrack key name, e.g. PHONE_SLACK_BOT_TOKEN
   */
  key: string;

  /**
   * the reach the key sits at (slack: `phone://slack=<workspace>`), or null for none
   */
  reach: string | null;

  /**
   * what the key is, in the human's words, for the prompt that asks for it
   */
  label: string;

  /**
   * what the key does in a post: the `bearer` proves the app (a token), the `target` names where
   * the text goes (a member or channel id). the `listen` key is for the receiver alone (slack: the
   * app-level token): a send never reads it, so an org with only the send keys still sends
   */
  role: 'bearer' | 'target' | 'listen';
}

/**
 * .what = what a lookup lists: the people of an app, or the places a text may go
 */
export type PhoneLookupKind = 'members' | 'channels';

/**
 * .what = one line of a lookup: who or what is there, and the address that adds it as a contact
 * .why = the adapter says what it found in its own words; the core renders each line and ends it
 *        with the one command that adds it, so the next move is a paste
 */
export interface PhoneLookupEntry {
  /**
   * the handle or the channel name, as the address spells it
   */
  name: string;

  /**
   * the real name of a member, the topic or purpose of a channel; null where there is none
   */
  title: string | null;

  /**
   * the app's own id for it (slack: U… or C…)
   */
  id: string;

  /**
   * facts of the line, in the human's words: a member count, whether the app is in the channel
   */
  facts: string[];

  /**
   * true for a channel the app is not in: a send there is refused until a human invites the app.
   * false for a member, or a channel the app is in
   */
  isInviteOwed: boolean;

  /**
   * the canonical address that adds it as a contact, or null where its name has no plain form
   */
  address: string | null;
}

/**
 * .what = what one lookup found, after the search
 * .why = `total` is the count before the search narrowed it, so an empty result says how many it
 *        was narrowed from
 */
export interface PhoneLookupResult {
  kind: PhoneLookupKind;
  total: number;
  found: PhoneLookupEntry[];
}

/**
 * .what = the slice of the phone context an adapter op reads
 * .why = an adapter reads the keyrack and the shell, and may log; it never sees the rest of the
 *        context (the dao, the clock, the registry), so a fake of it stays small
 */
export type PhoneAdapterContext = Pick<PhoneContext, 'keyrackGet' | 'shx'> & {
  log?: (line: string) => void;
};

/**
 * .what = what every registry entry supplies: its name, how it casts an address, its label, and its auth
 * .why = the grove is named one way beside the outside apps, so the cast, `phone.auth`, and the
 *        registry list treat it the same. it implements only this base: it has no emit to fake
 */
export interface PhoneAdapterBase {
  /**
   * the first key of its addresses: 'grove' | 'slack'
   */
  name: string;

  /**
   * casts the parts after the first key into this adapter's canonical address; throws a refusal
   */
  asAddress: (input: {
    raw: string;
    root: string;
    rest: PhoneAddressPart[];
  }) => PhoneAddressOfAdapter;

  /**
   * the keys a reach needs, the steps the guided setup prints, and the proof the keys work
   */
  auth: {
    keys: (input: { reach: string }) => PhoneAuthKey[];
    steps: (input: { reach: string }) => PhoneTreeNode[];
    prove: (
      input: { reach: string },
      context: PhoneAdapterContext,
    ) => Promise<{ proof: string; warn: string | null }>;
  };

  /**
   * the one-line label a render shows for an address: 'slack dm to bert' · 'slack post in #releases'
   */
  label: (input: { address: PhoneAddressOfAdapter }) => string;

  /**
   * lists the members or the channels of one reach, narrowed by a search; null where the app has
   * no roster to read (the grove)
   *
   * a search is case-insensitive and matches the words in any field the adapter names. a miss
   * is an empty `found`, never a throw. the names go to the caller alone, and no op here writes them
   */
  lookup:
    | ((
        input: {
          reach: string;
          kind: PhoneLookupKind;
          search: string | null;
        },
        context: PhoneAdapterContext,
      ) => Promise<PhoneLookupResult>)
    | null;
}

/**
 * .what = the grove entry of the registry: the base alone, with no way to send
 * .why = the grove send keeps its own path (groups, the contacts meter, the wake), so the type
 *        offers no emit; the compiler then keeps a grove from ever arriving at one
 */
export interface PhoneAdapterOfGrove extends PhoneAdapterBase {
  kind: 'grove';
}

/**
 * .what = the contract every outside-app adapter supplies: the base, plus how a contact is set up
 *         and proven, and how a text goes out and comes back in
 * .why = the core owns the gates, the records, and the daemon; each outside app is one adapter
 *        behind this contract, built with its own sdk at the composition root, so a new app adds an
 *        adapter and touches no core file
 */
export interface PhoneAdapter extends PhoneAdapterBase {
  kind: 'app';

  /**
   * the address form that spans many readers at once (slack: a channel), shown when a text
   * names more than one peer; null where the adapter has none
   */
  asAddressOfMany: (input: { root: string }) => string | null;

  /**
   * the keys one contact needs, where to find them, and the hello that proves the contact works;
   * null where a peer needs no setup
   */
  contact: {
    keys: (input: { address: PhoneAddressOfAdapter }) => PhoneAuthKey[];
    steps: (input: { address: PhoneAddressOfAdapter }) => PhoneTreeNode[];

    /**
     * whether a reply from this contact can ever reach a seat: true for a person, false for a
     * contact with no person behind it (slack: a channel), which `admits` refuses by declaration.
     * a render reads it to tell a seat whether to expect an answer in its pane
     */
    hears: (input: { address: PhoneAddressOfAdapter }) => boolean;

    /**
     * whether a line the far end names as from `writer` was written by this contact; the router
     * asks it of every inbound line, after the book. `credentials` are this contact's own keys
     * alone, never the app's token. a contact with no person behind it (slack: a channel) admits
     * no one, by declaration. the `why` names the check, never an id
     */
    admits: (input: {
      address: PhoneAddressOfAdapter;
      writer: { exid: string };
      credentials: PhoneCredential[];
    }) => { isAdmitted: true } | { isAdmitted: false; why: string };
    prove: (
      input: {
        address: PhoneAddressOfAdapter;
        self: string;
        credentials: PhoneCredential[];
      },
      context: PhoneAdapterContext,
    ) => Promise<PhoneEmitOutcome>;
  } | null;

  /**
   * sends one text out; the caller owns the record's claim
   *
   * the credentials were read once, before the post: a throw from here is a throw of the post, and
   * only that one may have landed
   *
   * the throw class is part of the contract, since `asPhoneEmitOutcomeOfThrow` settles by it:
   * - a `ConstraintError` means no byte left: it settles REFUSED, and the human is told to send again.
   *   throw it only before the post (an absent token, a gate)
   * - any other throw may have landed: it settles FAULTED, and the human is told to check the far end.
   *   once the post is under way, a throw must never be a `ConstraintError`; a far-end refusal is a
   *   returned REFUSED outcome, never a throw
   */
  emit: (
    input: {
      record: PhoneTextRecord;
      address: PhoneAddressOfAdapter;
      self: string;
      credentials: PhoneCredential[];
    },
    context: PhoneAdapterContext,
  ) => Promise<PhoneEmitOutcome>;

  /**
   * sends one text as an answer in the thread of an earlier one, by its far-end id; null where
   * the far end has no threads
   */
  reply:
    | ((
        input: {
          record: PhoneTextRecord;
          address: PhoneAddressOfAdapter;
          target: { exid: string };
          self: string;
          credentials: PhoneCredential[];
        },
        context: PhoneAdapterContext,
      ) => Promise<PhoneEmitOutcome>)
    | null;

  /**
   * listens for texts the far end sends in, on one reach, until stopped; the grove daemon hosts
   * it. null for an adapter with no inbound leg
   *
   * `done` settles when the receiver ends of its own accord (a dropped socket, a throw); the host
   * then rests it by backoff and starts it again. `stop` ends it on purpose, and `done` then
   * settles too
   *
   * a receiver hands its texts up one at a time: it awaits each `onText` before the next. the
   * land of one text is a find, then a write, so two at once of one far-end id could land twice
   *
   * `onText` names the address of the seat that took the text, or null when none did, so a
   * receiver can tell the far end where its text went
   */
  receive:
    | ((
        input: {
          reach: string;
          onText: (input: {
            text: PhoneInboundText;
          }) => Promise<{ seat: string | null }>;
        },
        context: PhoneAdapterContext,
      ) => Promise<{ stop: () => Promise<void>; done: Promise<void> }>)
    | null;
}

/**
 * .what = any registry entry: the grove, or an outside app
 * .why = a lookup by name finds either; `kind` tells them apart, so only an app arrives at emit
 */
export type PhoneAdapterAny = PhoneAdapterOfGrove | PhoneAdapter;
