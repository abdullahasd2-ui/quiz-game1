import { streamLink } from '@/lib/links';

/** Top-left on the home screen: to the Kick stream mode. In the iOS/Android app it opens the website in the browser. */
export function StreamerLink() {
  return (
    <a
      {...streamLink()}
      className="fixed top-[calc(var(--sat)+0.625rem)] left-[calc(var(--sal)+0.625rem)] z-40 flex items-center gap-1.5 rounded-full border border-[#53fc18]/40 bg-q-panel px-3.5 py-1.5 text-xs font-black text-white/85 shadow-[0_0_16px_-6px_rgba(83,252,24,0.6)] transition-colors hover:border-[#53fc18]"
    >
      <span className="grid size-4 place-items-center rounded-sm bg-[#53fc18] text-[10px] font-black leading-none text-black">K</span>
      للستريمر
    </a>
  );
}
