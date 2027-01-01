import type { GamePhase, RoomMode, RoomStatus } from './game';
import type { Variant } from './rules';
import type { Platform, QuestionStatus, QuestionType } from './schemas';

// Response shapes of the HTTP API (dates arrive as ISO strings).
export type Category = {
  id: number;
  slug: string;
  name: string;
  icon: string;
  sortOrder: number;
  active: boolean;
  createdAt: string;
};

export type PublicCategory = Pick<Category, 'id' | 'slug' | 'name' | 'icon'> & { playable: boolean };

export type Question = {
  id: number;
  categoryId: number;
  type: QuestionType;
  text: string;
  options: string[];
  correctIndex: number;
  points: number;
  imageUrl: string | null;
  revealUrl: string | null;
  reference: string | null;
  status: QuestionStatus;
  source: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Page<T> = { items: T[]; total: number; page: number; pageSize: number };

export type CoverageRow = { categoryId: number; slug: string; name: string; counts: Record<number, number> };

export type Admin = { id: number; email: string };
export type AdminAccount = Admin & { createdAt: string; lastLoginAt: string | null };

/** What's happening on the game server right now (rooms live in memory). */
export type LiveRoom = {
  code: string;
  mode: RoomMode;
  variant: Variant;
  status: RoomStatus;
  phase: GamePhase;
  /** Both teams, or every player in a solo room. `id` is what the admin's score change sends. */
  teams: ({ id?: string; name: string; score: number; connected: boolean } | null)[];
  solo?: boolean;
  tvConnected: boolean | null;
  categories: string[];
  roundsPlayed: number;
  totalRounds: number;
  idleSeconds: number;
};
export type LiveStats = {
  /** Open sockets (a device with two tabs counts twice). */
  connections: number;
  /** Distinct devices online, in a room or not. */
  devicesOnline: number;
  /** Connected devices sitting in a room. */
  playersInRooms: number;
  rooms: LiveRoom[];
};

export type UsageDay = { day: string; visitors: number; visits: number; games: number; finished: number };
export type UsageStats = {
  days: number;
  totals: {
    visitors: number;
    visits: number;
    newVisitors: number;
    gamesCreated: number;
    gamesStarted: number;
    gamesFinished: number;
    /** Median minutes from start to the last round, finished games only. */
    medianGameMinutes: number | null;
  };
  today: { visitors: number; visits: number; games: number };
  byDay: UsageDay[];
  /** Different devices: `visitors` in the chosen days, `allTime` since the start (each device counted once). */
  platforms: { platform: Platform; visitors: number; allTime: number }[];
  /** `solo`: «فردي» (every player on their own). */
  modes: { mode: RoomMode; variant: Variant; solo?: boolean; games: number }[];
  topCategories: { categoryId: number; name: string; games: number }[];
  /** «اكتشف طريقة اللعب»: opened, finished, and «ابدأ اللعب الآن» tapped at its end, in the chosen days. */
  tour: { open: number; finish: number; play: number };
  /** Player accounts (Google sign-in): total, and created in the chosen days. Guest play has no account. */
  players: { total: number; newInPeriod: number };
};

/** A real question from the bank for the interactive tour (the tour shows the right answer after the pick). */
export type TourQuestion = { text: string; options: string[]; correctIndex: number; points: number; type: QuestionType; imageUrl: string | null; revealUrl: string | null };

export type ApiErrorBody = { error: string; issues?: { path: string; message: string }[] };

/** Kick stream mode in the admin dashboard. */
export type KickLiveStream = {
  channel: string;
  variant: string | null;
  phase: string;
  players: number;
  rounds: number;
  totalRounds: number;
  test: boolean;
  since: number;
  /** For the admin's score changes: the stream's sync code, and everyone's score (the streamer first). */
  code?: string;
  scores?: { user: string; name: string; score: number; streamer: boolean }[];
};
/** A «تحدي القنوات» open now. `score` is the castles' life, the rounds won or the chain points, per team. */
export type DuelLive = {
  code: string;
  mode: string;
  single: boolean;
  test: boolean;
  channels: { a: string; b: string };
  players: { a: number; b: number };
  score: { a: number; b: number };
  phase: string;
  rounds: number;
  winner: string | null;
  since: number;
};
export type DuelStats = {
  totals: { duels: number; real: number; started: number; finished: number; single: number; players: number; maxPlayers: number; rounds: number };
  modes: { mode: string; single: boolean; duels: number }[];
  recent: { mode: string; single: boolean; test: boolean; channelA: string; channelB: string; playersA: number; playersB: number; rounds: number; winner: string | null; startedAt: string; finishedAt: string | null }[];
  live: DuelLive[];
};
export type KickStats = {
  days: number;
  totals: {
    /** Times a streamer linked their Kick account, and how many different channels. */
    links: number;
    channels: number;
    /** Stream sessions started («ابدأ البث»), real ones (not test mode), and how many reached the game. */
    streams: number;
    realStreams: number;
    gamesStarted: number;
    finished: number;
    /** Participants from Kick's chat (viewers who joined with «دخول»), summed over all sessions, test mode included; how many of them in test mode; and the most in one session. */
    joins: number;
    testJoins: number;
    maxPlayers: number;
    rounds: number;
  };
  /** `joins` are the viewers who came from Kick's chat; Twitch's are kept apart in `twitchJoins` and `twitch`. */
  byDay: { day: string; streams: number; joins: number; twitchJoins: number; links: number }[];
  variants: { variant: string; streams: number }[];
  topChannels: { channel: string; streams: number; joins: number; lastAt: string }[];
  recent: { channel: string; variant: string | null; test: boolean; players: number; twitchPlayers: number; rounds: number; startedAt: string; finishedAt: string | null }[];
  /** Twitch chat on its own: sessions that read a Twitch channel, and the viewers who joined from it. */
  twitch: {
    streams: number;
    joins: number;
    maxPlayers: number;
    topChannels: { channel: string; streams: number; joins: number; lastAt: string }[];
    recent: { channel: string; kickChannel: string; variant: string | null; players: number; startedAt: string; finishedAt: string | null }[];
  };
  live: KickLiveStream[];
  /** «تحدي القنوات». */
  duels?: DuelStats;
};

/** What players pick most (most first), for the «🔥 الأكثر لعبًا» marks — order only, no numbers. */
export type Popular = {
  variants: Variant[];
  categories: number[];
  streamVariants: import('./streamquiz').StreamVariant[];
};
