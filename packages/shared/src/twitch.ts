import type { KickMessage, KickStatus } from './kick';

/** Twitch logins: letters, digits and `_` (4–25 characters; 3 is accepted too since older accounts have it). */
export const TWITCH_CHANNEL_RE = /^[A-Za-z0-9_]{3,25}$/;

/**
 * The Twitch login for what the streamer typed: a full link, «@name» or the name itself all work.
 * Returns '' when it is not a valid login.
 */
export function twitchName(input: string): string {
  const name = input
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^(www\.|m\.)?twitch\.tv\//i, '')
    .replace(/^@/, '')
    .split(/[/?#\s]/)[0]!
    .toLowerCase();
  return TWITCH_CHANNEL_RE.test(name) ? name : '';
}

/** Twitch's chat server for browsers (IRC over WebSocket). Reading needs no login: any «justinfan» name is a guest. */
export const TWITCH_CHAT_URL = 'wss://irc-ws.chat.twitch.tv:443';

/** A tag value in IRCv3 escapes (`\s` is a space, `\:` a semicolon…). */
function unescapeTag(v: string): string {
  return v.replace(/\\(.)/g, (_, c: string) => (c === 's' ? ' ' : c === ':' ? ';' : c === 'n' ? '\n' : c === 'r' ? '\r' : c));
}

/** Characters that show nothing: Twitch's duplicate-message tag characters, zero-width spaces and direction marks. */
const INVISIBLE = /[\u{E0000}-\u{E007F}\u200B\u200E\u200F\u2060\uFEFF\u202A-\u202E]/gu;

export type TwitchLine = { send?: string; live?: true; message?: KickMessage; error?: string; reconnect?: true };

/** What to do with one IRC line: answer a PING, «the chat is open», a chat message, or a problem to show. */
export function handleTwitchLine(line: string, channel: string): TwitchLine {
  let rest = line.trim();
  if (!rest) return {};
  const tags: Record<string, string> = {};
  if (rest.startsWith('@')) {
    const sp = rest.indexOf(' ');
    if (sp < 0) return {};
    for (const pair of rest.slice(1, sp).split(';')) {
      const eq = pair.indexOf('=');
      if (eq > 0) tags[pair.slice(0, eq)] = unescapeTag(pair.slice(eq + 1));
    }
    rest = rest.slice(sp + 1).trimStart();
  }
  if (rest.startsWith('PING')) return { send: `PONG ${rest.slice(5) || ':tmi.twitch.tv'}` };
  let prefix = '';
  if (rest.startsWith(':')) {
    const sp = rest.indexOf(' ');
    if (sp < 0) return {};
    prefix = rest.slice(1, sp);
    rest = rest.slice(sp + 1).trimStart();
  }
  const cmd = rest.split(' ', 1)[0]!;
  const after = rest.slice(cmd.length).trimStart();
  if (cmd === 'RECONNECT') return { reconnect: true };
  if (cmd === 'PRIVMSG') {
    const m = /^#(\S+) :(.*)$/s.exec(after);
    if (!m || m[1]!.toLowerCase() !== channel.toLowerCase()) return {};
    // «/me text» arrives as ACTION: it is still the viewer's words.
    let text = m[2]!.replace(/^\u0001ACTION /, '').replace(/\u0001$/, '');
    // Twitch adds an invisible tag character (U+E0000) to a message sent twice within 30 seconds, and viewers' tools add
    // zero-width marks: «1» typed twice would no longer count as «1».
    text = text.replace(INVISIBLE, '');
    // A reply («@name 2») starts with the person replied to: that is not part of the answer.
    const replyTo = tags['reply-parent-user-login'];
    if (replyTo) text = text.replace(new RegExp(`^@${replyTo.replace(/[^\w]/g, '\\$&')}\\s+`, 'i'), '');
    text = text.trim();
    const login = prefix.split('!')[0] ?? '';
    const user = (tags['display-name'] || login).trim();
    return text && user ? { message: { user, text } } : {};
  }
  // «End of /NAMES list»: the room is joined (Twitch answers a JOIN to a channel that does not exist the same way).
  if (cmd === '366') return { live: true };
  if (cmd === 'NOTICE') {
    const text = after.replace(/^\S+ :/, '');
    // «Login unauthenticated» / «Improperly formatted auth» are about the guest login, not a problem for reading.
    return /unauthenticated|improperly formatted auth/i.test(text) ? { error: text } : {};
  }
  return {};
}

export type TwitchChatOptions = {
  channel: string;
  onStatus(s: KickStatus): void;
  onMessage(m: KickMessage): void;
  /** Tests point this at a local fake IRC server. */
  url?: string;
  retryMs?: number;
  handshakeMs?: number;
  maxRetries?: number;
};

/**
 * Reads one Twitch chat straight from the caller's own network (as a guest, no login), so the streamer's
 * browser listens like any viewer would. Reconnects with backoff; returns a stop function.
 */
export function connectTwitchChat(o: TwitchChatOptions): () => void {
  const channel = o.channel.toLowerCase();
  let ws: WebSocket | null = null;
  let stopped = false;
  let retries = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let handshake: ReturnType<typeof setTimeout> | null = null;
  const clear = () => {
    if (handshake) clearTimeout(handshake);
    handshake = null;
  };

  let why = '';
  const open = () => {
    o.onStatus({ state: 'connecting', detail: retries ? `إعادة الاتصال بشات Twitch... (${why || 'انقطع'})` : 'جاري الاتصال بشات Twitch...' });
    let live = false;
    const sock = new WebSocket(o.url ?? TWITCH_CHAT_URL);
    ws = sock;
    handshake = setTimeout(() => {
      if (live || stopped) return;
      o.onStatus({ state: 'error', detail: `ما رد شات Twitch${why ? ` (${why})` : ''} — قناة ${channel}` });
      stopped = true;
      sock.close();
    }, o.handshakeMs ?? 12000);
    sock.onopen = () => {
      sock.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
      sock.send('PASS SCHMOOPIIE');
      sock.send(`NICK justinfan${Math.floor(10000 + Math.random() * 89999)}`);
      sock.send(`JOIN #${channel}`);
    };
    sock.onmessage = (ev) => {
      // One frame can hold several lines.
      for (const line of String(ev.data).split(/\r?\n/)) {
        const r = handleTwitchLine(line, channel);
        if (r.send) sock.send(r.send);
        if (r.live && !live) {
          live = true;
          retries = 0;
          clear();
          o.onStatus({ state: 'live' });
        }
        if (r.message) o.onMessage(r.message);
        if (r.error) why = r.error;
        if (r.reconnect) sock.close();
      }
    };
    // Browsers send "error" then "close"; Node's WebSocket may send only one, so both lead to the same one-shot handler.
    let ended = false;
    const end = (ev?: Event) => {
      const code = (ev as CloseEvent | undefined)?.code;
      if (!why && code && code !== 1000 && code !== 1005) why = `رمز ${code}`;
      if (ended) return;
      ended = true;
      clear();
      try {
        sock.close();
      } catch {
        /* already closed */
      }
      if (stopped) return;
      if (retries >= (o.maxRetries ?? 5)) {
        o.onStatus({ state: 'error', detail: `انقطع الاتصال بشات Twitch${why ? ` (${why})` : ''} — قناة ${channel}` });
        return;
      }
      timer = setTimeout(open, (o.retryMs ?? 2000) * 2 ** retries++);
    };
    sock.onerror = end;
    sock.onclose = end;
  };
  open();

  return () => {
    stopped = true;
    clear();
    if (timer) clearTimeout(timer);
    ws?.close();
  };
}
