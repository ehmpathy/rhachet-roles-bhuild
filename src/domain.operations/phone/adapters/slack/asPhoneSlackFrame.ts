/**
 * .what = one message event of a slack frame, cut to the fields the receiver reads
 */
export interface PhoneSlackMessageEvent {
  channel: string;
  channelType: string | null;
  user: string | null;
  text: string;
  ts: string;
  threadTs: string | null;

  /**
   * true when a bot posted it, or it has a subtype (an edit, a join, an own post)
   */
  isSkippable: boolean;
}

/**
 * .what = one socket mode frame, cut to what the receiver acts on
 */
export interface PhoneSlackFrame {
  /**
   * `hello`, `disconnect`, `events_api`, ...
   */
  type: string;

  /**
   * the id slack waits to hear acked, or null for a frame that asks no ack
   */
  envelopeId: string | null;

  /**
   * the message event an `events_api` frame carries, or null for any other frame or event
   */
  event: PhoneSlackMessageEvent | null;
}

const isJsonObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * .what = the parsed json, or null on a parse fault
 * .why = only a parse fault is absorbed; the name is read, since the class may come from another realm
 */
const asJsonOrNull = (input: { raw: string }): unknown => {
  try {
    return JSON.parse(input.raw);
  } catch (error) {
    if (isJsonObject(error) && error.name === 'SyntaxError') return null;
    throw error;
  }
};

const asStringOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null;

/**
 * .what = casts one raw socket frame onto the typed frame, or null if it is not a json object
 * .why = slack's frames are untyped json; each field is narrowed where it is read, never cast.
 *        a frame that is no json is dropped, never thrown, so one odd frame cannot end the receiver
 *
 * .note = the body of a message rides only in `event.text`; it is never logged
 */
export const asPhoneSlackFrame = (input: {
  raw: string;
}): PhoneSlackFrame | null => {
  const json = asJsonOrNull({ raw: input.raw });
  if (!isJsonObject(json)) return null;

  const type = asStringOrNull(json.type);
  if (!type) return null;
  return {
    type,
    envelopeId: asStringOrNull(json.envelope_id),
    event: asEvent({ payload: json.payload }),
  };
};

/**
 * .what = the message event a frame's payload carries, or null for any other event
 * .why = one odd event (a reaction, a join, a shape slack adds later) must not end the receiver;
 *        it reads as null and is acked, so only a message is handed on
 */
const asEvent = (input: {
  payload: unknown;
}): PhoneSlackMessageEvent | null => {
  if (!isJsonObject(input.payload)) return null;
  const event = input.payload.event;
  if (!isJsonObject(event) || event.type !== 'message') return null;
  const channel = asStringOrNull(event.channel);
  const ts = asStringOrNull(event.ts);
  if (!channel || !ts) return null;
  return {
    channel,
    channelType: asStringOrNull(event.channel_type),
    user: asStringOrNull(event.user),
    text: typeof event.text === 'string' ? event.text : '',
    ts,
    threadTs: asStringOrNull(event.thread_ts),
    isSkippable:
      asStringOrNull(event.bot_id) !== null ||
      asStringOrNull(event.subtype) !== null,
  };
};
