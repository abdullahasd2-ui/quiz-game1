import { connectTwitchChat, twitchName, type KickStatus } from '@quiz/shared';
import { useEffect, useRef, useState } from 'react';

/**
 * Reads one Twitch channel's public chat while `enabled`, straight from the streamer's browser (Twitch's chat is open
 * to guests, so no server and no login). Returns the connection status, or null when it is not reading.
 */
export function useTwitchChat(channel: string, enabled: boolean, onMessage: (user: string, text: string) => void): KickStatus | null {
  const [status, setStatus] = useState<KickStatus | null>(null);
  const cb = useRef(onMessage);
  cb.current = onMessage;
  useEffect(() => {
    const name = twitchName(channel);
    if (!enabled || !name) return setStatus(null);
    const stop = connectTwitchChat({ channel: name, onMessage: (m) => cb.current(m.user, m.text), onStatus: setStatus });
    return () => stop();
  }, [channel, enabled]);
  return status;
}
