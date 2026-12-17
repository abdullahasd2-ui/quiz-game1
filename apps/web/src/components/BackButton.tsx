import { useNavigate } from 'react-router';
import { runBack } from '@/lib/back';
import { cn } from '@/lib/utils';

/**
 * «رجوع» for any page, the way sites normally work: first the page's own step (a window closes, a lobby goes back to
 * the start screen), then the page before this one in the visit, and if the page was opened directly (a link, a
 * new tab) there is none, so it goes to `to`.
 */
export function BackButton({ to = '/', label = 'رجوع', compact = false, className }: { to?: string; label?: string; compact?: boolean; className?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      data-back
      onClick={() => {
        if (runBack()) return;
        const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (idx > 0) navigate(-1);
        else navigate(to);
      }}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 font-bold text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-q-gold',
        compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3.5 py-1.5 text-sm',
        className,
      )}
    >
      <span aria-hidden>→</span> {label}
    </button>
  );
}
