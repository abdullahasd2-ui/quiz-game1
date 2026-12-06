import { useEffect, useState } from 'react';
import { BrandIcon, iconize } from '@/brand/BrandIcon';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { serverUrl } from '@/lib/server';

/** The stream guide video (the real site in test mode, with captions and a voice). */
export const GUIDE_VIDEO = '/videos/stream-guide.mp4';
/** The main game's 90-second promo (the real site on a laptop and two phones playing a room). */
export const GAME_VIDEO = '/videos/game-promo.mp4';

/**
 * Saves a video to the device so people can post it: on phones the share sheet (with «حفظ الفيديو» on iPhone,
 * and every app to post to), elsewhere a normal download of the file.
 */
export async function saveVideo(src: string, name: string, title: string) {
  const url = serverUrl(src);
  const blob = await (await fetch(url)).blob();
  const file = new File([blob], name, { type: blob.type || 'video/mp4' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try {
      await nav.share({ files: [file], title });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}

/** «[download icon] حفظ الفيديو»: shows its progress while the file comes down. */
export function SaveVideoButton({ src, name, title, className }: { src: string; name: string; title: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await saveVideo(src, name, title);
        } finally {
          setBusy(false);
        }
      }}
      className={cn('min-h-11 shrink-0 rounded-full border border-q-gold/50 bg-q-gold/15 px-4 font-black text-q-gold hover:bg-q-gold/25 disabled:opacity-60', className)}
    >
      {iconize(busy ? '⏳ جاري التجهيز…' : '⬇️ حفظ الفيديو')}
    </button>
  );
}

type Props = {
  className?: string;
  label?: string;
  src?: string;
  title?: string;
  caption?: string;
  /** Upright video (9:19.5), shown tall and narrow. */
  portrait?: boolean;
  /** File name when saved; with it the window shows «حفظ الفيديو» (to post it anywhere). */
  saveAs?: string;
  /** «chip» (small, default), «hero» (a card that looks like a video, for the stream page before starting) or «pill» (top bar). */
  look?: 'chip' | 'hero' | 'pill';
};

/** A play triangle (original SVG), nudged right so it looks centred in its circle. */
function PlayMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden style={{ marginInlineStart: size * 0.15 }}>
      <path d="M5 3.2 17 10 5 16.8Z" fill="currentColor" strokeLinejoin="round" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/** «[video icon] شاهد الشرح»: opens a video in a window over the page (Esc or a tap outside closes it). */
export function VideoGuideButton({
  className,
  label = '🎬 شاهد الشرح',
  src = GUIDE_VIDEO,
  title = '🎬 شرح اللعب في البث',
  caption = 'كيف تبدأ البث وتلعب «جاوب أو بادل» مع الشات. والتفاصيل كاملة في «طريقة اللعب».',
  portrait = false,
  saveAs = `jawab-badel-${src.split('/').pop()}`,
  look = 'chip',
}: Props) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  return (
    <>
      {look === 'hero' ? (
        <button type="button" data-qa="guide-video" onClick={() => setOpen(true)} className={cn('q-guide', className)} aria-label="شاهد الشرح: كيف تشغل البث وتلعب مع الشات">
          <span className="q-guide-in">
            <span className="q-guide-screen" aria-hidden>
              <span className="q-guide-play">
                <PlayMark size={18} />
              </span>
              <span className="q-guide-tag">فيديو</span>
            </span>
            <span className="min-w-0 leading-snug">
              <span className="q-guide-must">مهم قبل لا تبدأ</span>
              <span className="block text-[17px] font-black text-white">شاهد الشرح</span>
              <span className="block text-[12px] font-bold text-white/65">كيف تشغل البث، وكيف الشات يدخل ويلعب معك، خطوة بخطوة.</span>
            </span>
          </span>
        </button>
      ) : look === 'pill' ? (
        <button type="button" data-qa="guide-video" onClick={() => setOpen(true)} className={cn('q-guide-pill', className)} aria-label="شاهد الشرح">
          <span className="q-guide-pill-in">
            <span className="q-guide-play" aria-hidden>
              <PlayMark size={10} />
            </span>
            {label.replace(/^🎬\s*/, '')}
          </span>
        </button>
      ) : (
        <button
          type="button"
          data-qa="guide-video"
          onClick={() => setOpen(true)}
          className={cn('rounded-full border-[1.5px] border-q-gold/40 bg-q-gold/10 px-4 py-1.5 text-[13px] font-bold text-q-gold transition-colors hover:border-q-gold hover:bg-q-gold/20', className)}
        >
          {iconize(label)}
        </button>
      )}
      {open && createPortal(
        // On <body> (above every page layer and corner button), inside the iPhone/Android safe areas.
        <div
          className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-black/85 px-3 pt-[calc(var(--sat)+0.75rem)] pb-[calc(var(--sab)+0.75rem)] backdrop-blur-sm"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal
          aria-label={title}
          dir="rtl"
        >
          <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-black text-q-gold">{iconize(title)}</span>
              <span className="flex-1" />
              {saveAs && <SaveVideoButton src={src} name={saveAs} title={title} className="me-2" />}
              <button type="button" onClick={() => setOpen(false)} className="min-h-11 shrink-0 rounded-full border border-white/20 bg-white/10 px-4 font-black text-white hover:bg-white/20" aria-label="إغلاق">
                <BrandIcon name="close" /> إغلاق
              </button>
            </div>
            <video
              // In the iPhone app these files are not in the bundle: they load from the site.
              src={serverUrl(src)}
              poster={serverUrl(src.replace('.mp4', '.jpg'))}
              controls
              autoPlay
              playsInline
              preload="metadata"
              className={cn('rounded-2xl border border-white/10 bg-black shadow-2xl', portrait ? 'mx-auto aspect-[720/1560] max-h-[calc(100dvh-9rem)] w-auto max-w-full' : 'aspect-video max-h-[calc(100dvh-9rem)] w-full')}
            >
              متصفحك ما يعرض الفيديو.
            </video>
            <p className="mt-2 text-center text-xs text-white/60">{caption}</p>
            {saveAs && <p className="mt-1 text-center text-[11px] text-white/45">تقدر تحفظه وتنشره في حساباتك <BrandIcon name="players" /></p>}
          </div>
        </div>
      , document.body)}
    </>
  );
}
