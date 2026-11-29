import type { Popular } from '@quiz/shared';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { serverUrl } from '@/lib/server';
import { cn } from '@/lib/utils';

/** What players pick most (order only), for the «[streak icon] الأكثر لعبًا» marks. Empty until it loads or if it fails. */
export function usePopular(): Popular | undefined {
  const { data } = useQuery({
    queryKey: ['popular'],
    queryFn: async () => {
      const res = await fetch(serverUrl('/api/popular'));
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json()) as Popular;
    },
    staleTime: 10 * 60_000,
    retry: false,
  });
  return data;
}

/**
 * The game's own honours, drawn for «جاوب أو بادل» (no emoji): a struck medal and a swallow-tail ribbon.
 *  - «الأكثر لعبًا»: a gold medal whose flame is made of the game's two swap arrows chasing each other; embers rise.
 *  - «الأكثر إبداعًا»: a violet medal with a star of three facets in the three choices' colours — answer (green),
 *    swap (blue), reverse (violet) — meeting in a white spark; sparks twinkle round it.
 */
function Medal({ kind, size }: { kind: 'hot' | 'creative'; size: number }) {
  const id = useId().replace(/:/g, '');
  const hot = kind === 'hot';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className="q-medal-coin" aria-hidden>
      <defs>
        <radialGradient id={`${id}r`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor={hot ? '#fff6cf' : '#fbe7ff'} />
          <stop offset="0.45" stopColor={hot ? '#f7c948' : '#c084fc'} />
          <stop offset="1" stopColor={hot ? '#9a5a10' : '#5b21b6'} />
        </radialGradient>
        <radialGradient id={`${id}f`} cx="50%" cy="40%" r="70%">
          <stop offset="0" stopColor={hot ? '#3b1708' : '#2a1250'} />
          <stop offset="1" stopColor={hot ? '#140703' : '#0e0622'} />
        </radialGradient>
        <linearGradient id={`${id}l`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff3d00" />
          <stop offset="0.55" stopColor="#ff9f1c" />
          <stop offset="1" stopColor="#ffe9a0" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="19.2" fill={`url(#${id}r)`} />
      <circle cx="20" cy="20" r="15.6" fill={`url(#${id}f)`} stroke="rgba(0,0,0,.35)" strokeWidth="0.8" />
      {/* Milled edge. */}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <circle key={i} cx={20 + Math.cos(a) * 17.4} cy={20 + Math.sin(a) * 17.4} r="0.65" fill="rgba(255,255,255,.55)" />;
      })}
      {hot ? (
        <g className="q-medal-flame">
          <path d="M20 6.5c4.6 5.2 8.6 9.6 8.2 16.6-.3 5.6-3.9 9.6-8.2 9.6s-8-3.6-8.3-8.6c-.3-4.3 2-7.3 4.3-9.6.3 2.8 1.4 4.4 3 5-1.3-4.4-.6-9.1 1-13z" fill={`url(#${id}l)`} />
          {/* The two swap arrows, chasing round inside the flame. */}
          <path d="M15.6 25.4a4.6 4.6 0 0 1 8.1-3.4" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M24.2 19.9l.1 2.6-2.5-.4z" fill="#fff" />
          <path d="M24.4 24.6a4.6 4.6 0 0 1-8.1 3.4" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M15.8 30.1l-.1-2.6 2.5.4z" fill="#fff" />
        </g>
      ) : (
        <g className="q-medal-star" style={{ mixBlendMode: 'screen' }}>
          <path d="M20 7l3.2 9.6L20 20l-3.2-3.4z" fill="#34d399" />
          <path d="M20 7l3.2 9.6L20 20l-3.2-3.4z" fill="#38bdf8" transform="rotate(120 20 20)" />
          <path d="M20 7l3.2 9.6L20 20l-3.2-3.4z" fill="#a855f7" transform="rotate(240 20 20)" />
          <path d="M20 11l1.6 7.2L20 20l-1.6-1.8z" fill="#bbf7d0" transform="rotate(60 20 20)" opacity=".8" />
          <path d="M20 11l1.6 7.2L20 20l-1.6-1.8z" fill="#bae6fd" transform="rotate(180 20 20)" opacity=".8" />
          <path d="M20 11l1.6 7.2L20 20l-1.6-1.8z" fill="#e9d5ff" transform="rotate(300 20 20)" opacity=".8" />
          <circle cx="20" cy="20" r="2.4" fill="#fff" />
        </g>
      )}
      <ellipse cx="14" cy="11" rx="6" ry="2.6" fill="rgba(255,255,255,.22)" transform="rotate(-30 14 11)" />
    </svg>
  );
}

function Honour({ kind, label, small, className }: { kind: 'hot' | 'creative'; label: string; small?: boolean; className?: string }) {
  return (
    <span className={cn('q-honour pointer-events-none absolute z-10 inset-x-0 mx-auto w-fit', `q-honour-${kind}`, small && 'q-honour-sm', className)}>
      <Medal kind={kind} size={small ? 20 : 34} />
      <span className="q-honour-ribbon">
        <span className="q-honour-in">{label}</span>
      </span>
      {!small && (kind === 'hot' ? [1, 2, 3].map((i) => <i key={i} className={`q-ember e${i}`} aria-hidden />) : [1, 2, 3].map((i) => <i key={i} className={`q-spark k${i}`} aria-hidden />))}
    </span>
  );
}

/** The honour on the most played mode or category. */
export function HotBadge({ small = false, className }: { small?: boolean; className?: string }) {
  return <Honour kind="hot" label={small ? 'الأكثر' : 'الأكثر لعبًا'} small={small} className={cn(small && '-top-3', className)} />;
}

/** «الأكثر إبداعًا»: a fixed honour for «جاوب أو بادل أو اعكس». */
export function CreativeBadge({ className }: { className?: string }) {
  return <Honour kind="creative" label="الأكثر إبداعًا" className={className} />;
}
