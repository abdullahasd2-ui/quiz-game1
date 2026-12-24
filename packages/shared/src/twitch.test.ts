import { afterEach, describe, expect, it } from 'vitest';
import { WebSocketServer } from 'ws';
import { connectTwitchChat, handleTwitchLine, twitchName } from './twitch';
import type { KickStatus } from './kick';

describe('twitchName', () => {
  it('accepts the name, @name and links', () => {
    expect(twitchName('Abo_Ali')).toBe('abo_ali');
    expect(twitchName(' @streamer ')).toBe('streamer');
    expect(twitchName('https://www.twitch.tv/Streamer?sr=a')).toBe('streamer');
    expect(twitchName('twitch.tv/streamer/videos')).toBe('streamer');
  });
  it('rejects anything that is not a login', () => {
    expect(twitchName('')).toBe('');
    expect(twitchName('ab')).toBe('');
    expect(twitchName('اسم_عربي')).toBe('');
    expect(twitchName('has-hyphen')).toBe('');
  });
});

describe('handleTwitchLine', () => {
  const chat = (tags: string, text: string, login = 'ali') => `${tags ? `@${tags} ` : ''}:${login}!${login}@${login}.tmi.twitch.tv PRIVMSG #room :${text}`;
  it('reads a chat message with its display name', () => {
    expect(handleTwitchLine(chat('display-name=علي\\sالأحمد;color=#fff', 'دخول'), 'room')).toEqual({ message: { user: 'علي الأحمد', text: 'دخول' } });
  });
  it('falls back to the login without tags', () => {
    expect(handleTwitchLine(chat('', '2'), 'room')).toEqual({ message: { user: 'ali', text: '2' } });
  });
  it('keeps «/me» text and ignores other channels', () => {
    expect(handleTwitchLine(chat('', '\u0001ACTION بادل\u0001'), 'room').message?.text).toBe('بادل');
    expect(handleTwitchLine(chat('', 'hi'), 'other')).toEqual({});
  });
  it('ignores the invisible mark Twitch adds to a message sent twice in a row', () => {
    expect(handleTwitchLine(chat('', '1 \u{E0000}'), 'room').message?.text).toBe('1');
    expect(handleTwitchLine(chat('', '\u200Bدخول\u200B'), 'room').message?.text).toBe('دخول');
  });
  it('drops the «@name» a reply starts with, so the answer still counts', () => {
    expect(handleTwitchLine(chat('reply-parent-user-login=streamer', '@Streamer 2'), 'room').message?.text).toBe('2');
    // Without a reply tag a typed «@» word is left alone.
    expect(handleTwitchLine(chat('', '@Streamer 2'), 'room').message?.text).toBe('@Streamer 2');
  });
  it('answers PING, announces the joined room, reports a refused login', () => {
    expect(handleTwitchLine('PING :tmi.twitch.tv', 'room')).toEqual({ send: 'PONG :tmi.twitch.tv' });
    expect(handleTwitchLine(':justinfan1.tmi.twitch.tv 366 justinfan1 #room :End of /NAMES list', 'room')).toEqual({ live: true });
    expect(handleTwitchLine(':tmi.twitch.tv NOTICE * :Login unauthenticated', 'room').error).toMatch(/unauthenticated/);
    expect(handleTwitchLine(':tmi.twitch.tv NOTICE #room :Slow mode', 'room')).toEqual({});
    expect(handleTwitchLine(':tmi.twitch.tv RECONNECT', 'room')).toEqual({ reconnect: true });
  });
});

const servers: WebSocketServer[] = [];
afterEach(() => servers.splice(0).forEach((s) => s.close()));

function fakeTwitch(opts: { silent?: boolean } = {}) {
  const wss = new WebSocketServer({ port: 0 });
  servers.push(wss);
  const received: string[] = [];
  wss.on('connection', (sock) => {
    if (opts.silent) return;
    sock.on('message', (raw) => {
      const line = String(raw);
      received.push(line);
      if (line.startsWith('JOIN #')) {
        // Two lines in one frame, like the real server.
        sock.send(`:u.tmi.twitch.tv 366 u ${line.slice(5)} :End of /NAMES list\r\n@display-name=Ali :ali!ali@ali.tmi.twitch.tv PRIVMSG ${line.slice(5)} :دخول\r\n`);
        sock.send('PING :tmi.twitch.tv\r\n');
      }
    });
  });
  return { url: `ws://127.0.0.1:${(wss.address() as { port: number }).port}`, received };
}

const until = async (cond: () => boolean, ms = 2000) => {
  const t = Date.now();
  while (!cond() && Date.now() - t < ms) await new Promise((r) => setTimeout(r, 10));
};

describe('connectTwitchChat', () => {
  it('joins as a guest, goes live and delivers messages', async () => {
    const { url, received } = fakeTwitch();
    const statuses: KickStatus[] = [];
    const messages: unknown[] = [];
    const stop = connectTwitchChat({ channel: 'Room', url, onStatus: (s) => statuses.push(s), onMessage: (m) => messages.push(m) });
    await until(() => messages.length > 0 && received.includes('PONG :tmi.twitch.tv'));
    stop();
    expect(received.some((l) => /^NICK justinfan\d+$/.test(l))).toBe(true);
    expect(received).toContain('JOIN #room');
    expect(statuses.at(-1)).toEqual({ state: 'live' });
    expect(messages).toEqual([{ user: 'Ali', text: 'دخول' }]);
  });

  it('reports an error when Twitch never answers', async () => {
    const { url } = fakeTwitch({ silent: true });
    const statuses: KickStatus[] = [];
    const stop = connectTwitchChat({ channel: 'room', url, handshakeMs: 80, onStatus: (s) => statuses.push(s), onMessage: () => {} });
    await until(() => statuses.at(-1)?.state === 'error');
    stop();
    expect(statuses.at(-1)).toMatchObject({ state: 'error', detail: expect.stringContaining('ما رد شات Twitch') });
  });
});
