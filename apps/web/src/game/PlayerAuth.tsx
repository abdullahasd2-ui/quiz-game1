import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { BrandIcon } from '@/brand/BrandIcon';
import { isNative } from '@/lib/links';
import { serverUrl } from '@/lib/server';
import { cn } from '@/lib/utils';
import { deviceId } from './connection';
import { Logo } from './Logo';
import { Modal } from './ui';

/**
 * Player entry: «المتابعة باستخدام Google» or «الدخول كضيف».
 * Guest play is exactly as before (no account, no limits); the choice is remembered on the
 * device so the entry screen shows once. A Google session only carries the player's name and
 * picture into the game — it never grants admin access.
 */

export type PlayerUser = { id: number; displayName: string; email: string | null; avatarUrl: string | null; providers: string[] };
type AuthState = { loading: boolean; user: PlayerUser | null; googleEnabled: boolean; entered: boolean };

const ENTRY_KEY = 'quiz:entry';

function readEntry(): boolean {
  try {
    return localStorage.getItem(ENTRY_KEY) !== null;
  } catch {
    return false;
  }
}
function writeEntry(value: 'guest' | 'google') {
  try {
    localStorage.setItem(ENTRY_KEY, value);
  } catch {
    // Private mode: the entry screen may show again next visit; guest play still works.
  }
}

type Ctx = AuthState & {
  enterAsGuest: () => void;
  signInWithGoogle: () => void;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  openAccount: () => void;
};

const PlayerAuthContext = createContext<Ctx | null>(null);

export function usePlayerAuth(): Ctx {
  const ctx = useContext(PlayerAuthContext);
  if (!ctx) throw new Error('usePlayerAuth outside provider');
  return ctx;
}

async function authFetch(path: string, init?: RequestInit) {
  return fetch(serverUrl(path), {
    credentials: 'same-origin',
    headers: { 'x-requested-with': 'fetch', ...(init?.body ? { 'content-type': 'application/json' } : {}) },
    ...init,
  });
}

export function PlayerAuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ loading: true, user: null, googleEnabled: false, entered: readEntry() });
  const [accountOpen, setAccountOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await authFetch('/api/auth/me');
      const data = (await res.json()) as { user: PlayerUser | null; providers: { id: string; enabled: boolean }[] };
      setState((s) => ({ ...s, loading: false, user: data.user, googleEnabled: Boolean(data.providers.find((p) => p.id === 'google')?.enabled), entered: s.entered || Boolean(data.user) }));
      if (data.user) {
        writeEntry('google');
        // Tie this device to the account so the default name follows the player.
        void authFetch('/api/auth/device', { method: 'POST', body: JSON.stringify({ deviceId: deviceId() }) }).catch(() => {});
      }
    } catch {
      setState((s) => ({ ...s, loading: false }));
    }
  }, []);

  useEffect(() => {
    void refresh();
    const params = new URLSearchParams(window.location.search);
    const err = params.get('auth_error');
    if (err) toast.error(err);
    if (params.has('auth') || err) {
      params.delete('auth');
      params.delete('auth_error');
      const qs = params.toString();
      window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : ''));
    }
  }, [refresh]);

  const value: Ctx = {
    ...state,
    enterAsGuest: () => {
      writeEntry('guest');
      setState((s) => ({ ...s, entered: true }));
    },
    signInWithGoogle: () => {
      const next = window.location.pathname + window.location.search;
      window.location.assign(serverUrl(`/api/auth/google/login?next=${encodeURIComponent(next)}`));
    },
    signOut: async () => {
      await authFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
      writeEntry('guest');
      setState((s) => ({ ...s, user: null, entered: true }));
      setAccountOpen(false);
      toast.success('سجّلت خروجك، وتقدر تكمل كضيف');
    },
    deleteAccount: async () => {
      const res = await authFetch('/api/auth/me', { method: 'DELETE' }).catch(() => null);
      if (!res?.ok) {
        toast.error('تعذّر حذف الحساب، جرّب مرة ثانية');
        return;
      }
      writeEntry('guest');
      setState((s) => ({ ...s, user: null, entered: true }));
      setAccountOpen(false);
      toast.success('انحذف حسابك وبياناته');
    },
    openAccount: () => setAccountOpen(true),
  };

  return (
    <PlayerAuthContext.Provider value={value}>
      {children}
      <AccountModal open={accountOpen} onClose={() => setAccountOpen(false)} />
    </PlayerAuthContext.Provider>
  );
}

/** The official multicolour Google «G», as Google's sign-in branding requires. */
function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden className="shrink-0">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

export function GoogleButton({ onClick, disabled, label = 'المتابعة باستخدام Google' }: { onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-white p-3.5 text-[15px] font-bold text-[#1f1f1f] shadow-[0_6px_20px_-6px_rgba(0,0,0,0.6)] transition-all hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
    >
      <GoogleMark />
      {label}
    </button>
  );
}

/** First entry screen, built only from the game's own hero, glass panel and buttons. */
export function EntryScreen() {
  const { googleEnabled, loading, enterAsGuest, signInWithGoogle } = usePlayerAuth();
  const native = isNative();
  return (
    <section className="animate-fade-up relative mx-auto max-w-md pt-10 pb-6 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-6 mx-auto h-40 max-w-md rounded-full bg-q-purple/25 blur-3xl" />
      <div className="relative mx-auto mb-3 grid size-24 place-items-center">
        <span aria-hidden className="absolute inset-0 rounded-full border border-dashed border-q-gold/40 motion-safe:animate-orbit" />
        <span aria-hidden className="absolute inset-3 rounded-full border border-q-cyan/30" />
        <span className="motion-safe:animate-float-y">
          <Logo />
        </span>
      </div>
      <h1 className="q-display relative text-6xl leading-[1.15]">
        <span className="bg-linear-to-l from-q-purple to-q-pink bg-clip-text text-transparent">جاوب</span>
        <span className="mx-2 text-3xl text-white/70">أو</span>
        <span className="bg-linear-to-l from-q-cyan to-[#7dd3fc] bg-clip-text text-transparent">بادل</span>
      </h1>
      <p className="relative mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-white/70">
        لعبة أسئلة جماعية: اختار <b className="text-q-gold">سراً</b> — تجاوب بنفسك، أو تبادل جواب خصمك وتاخذ <b className="text-q-gold">دبل</b>!
      </p>

      <div className="q-glass relative mt-7 p-5 text-start">
        <h2 className="q-display text-center text-3xl leading-tight">أهلاً بك في اللعبة</h2>
        <p className="mt-1.5 text-center text-[13px] leading-relaxed text-white/60">سجّل دخولك عشان يظهر اسمك وصورتك في اللعبة، أو ادخل كضيف والعب على طول.</p>
        <div className="mt-5 flex flex-col gap-2.5">
          <GoogleButton onClick={signInWithGoogle} disabled={loading || native || !googleEnabled} />
          {native ? (
            <p className="text-center text-[11px] leading-relaxed text-white/50">تسجيل الدخول بـGoogle متاح على الموقع حالياً، وفي التطبيق تقدر تلعب كضيف.</p>
          ) : (
            !loading && !googleEnabled && <p className="text-center text-[11px] leading-relaxed text-white/50">تسجيل الدخول بـGoogle غير مفعّل بعد، وتقدر تلعب كضيف.</p>
          )}
          <button type="button" onClick={enterAsGuest} className="q-btn-gold q-shine text-base">
            <BrandIcon name="start" /> الدخول كضيف
          </button>
        </div>
        <p className="mt-4 text-center text-[11px] leading-relaxed text-white/45">
          بالدخول أنت توافق على{' '}
          <a className="text-q-cyan underline" href={serverUrl('/terms')} target="_blank" rel="noopener noreferrer">
            شروط الاستخدام
          </a>{' '}
          و
          <a className="text-q-cyan underline" href={serverUrl('/privacy')} target="_blank" rel="noopener noreferrer">
            سياسة الخصوصية
          </a>
          .
        </p>
      </div>
    </section>
  );
}

/** Account chip on the home screen: the player's picture/name, or «حسابي» for guests. */
export function AccountButton() {
  const { user, openAccount } = usePlayerAuth();
  return (
    <button
      type="button"
      onClick={openAccount}
      aria-label="حسابي"
      className="fixed top-[calc(var(--sat)+3.375rem)] left-[calc(var(--sal)+0.625rem)] z-40 flex max-w-44 items-center gap-2 rounded-full border border-q-line bg-q-panel py-1 ps-1 pe-3 text-xs font-bold text-white/85"
    >
      {user?.avatarUrl ? (
        <img src={user.avatarUrl} alt="" className="size-7 rounded-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        <span className="grid size-7 place-items-center rounded-full bg-q-purple/25 text-sm text-q-purple">
          <BrandIcon name="guide" />
        </span>
      )}
      <span className="truncate">{user ? user.displayName : 'حسابي'}</span>
    </button>
  );
}

function AccountModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, googleEnabled, signInWithGoogle, signOut, deleteAccount } = usePlayerAuth();
  const native = isNative();
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} className="font-sans text-white">
      <h2 className="q-display mb-4 text-center text-3xl leading-tight">حسابي</h2>
      {user ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 rounded-2xl bg-black/25 p-3">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="size-12 rounded-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <span className="grid size-12 place-items-center rounded-full bg-q-purple/25 text-xl text-q-purple">
                <BrandIcon name="guide" />
              </span>
            )}
            <span className="min-w-0 text-start">
              <span className="block truncate text-base font-black">{user.displayName}</span>
              {user.email && (
                <span className="block truncate text-xs text-white/55" dir="ltr">
                  {user.email}
                </span>
              )}
              <span className="mt-0.5 block text-[11px] font-bold text-q-cyan">مسجّل بـGoogle</span>
            </span>
          </div>
          <button type="button" onClick={() => void signOut()} className="q-btn-tv">
            تسجيل الخروج
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('تبي تحذف حسابك وبياناته نهائياً؟ نقاطك ومشترياتك وسجلّك بينحذفون معه، وتقدر بعدها تلعب كضيف.')) void deleteAccount();
            }}
            className={cn('rounded-xl border border-q-red/40 bg-q-red/10 p-3 text-sm font-bold text-q-red transition-all active:scale-[0.98]')}
          >
            حذف الحساب
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-center text-[13px] leading-relaxed text-white/60">أنت تلعب كضيف. سجّل بـGoogle عشان تنحفظ نقاطك ومشترياتك، ويظهر اسمك وصورتك في اللعبة.</p>
          <GoogleButton onClick={signInWithGoogle} disabled={native || !googleEnabled} />
          {native ? (
            <p className="text-center text-[11px] text-white/50">تسجيل الدخول بـGoogle متاح على الموقع حالياً.</p>
          ) : (
            !googleEnabled && <p className="text-center text-[11px] text-white/50">تسجيل الدخول بـGoogle غير مفعّل بعد.</p>
          )}
        </div>
      )}
    </Modal>
  );
}
