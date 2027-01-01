import { z } from 'zod';
import { POINTS, type Action, type Variant } from './rules';
import type { QuestionType } from './schemas';
import type { SoloView } from './solo';
import type { PublicCosmetics } from './economy';

// Live game protocol shared by the Socket.IO server and the web client.

export const ROOM_CODE_LENGTH = 6;
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const MIN_BOARD_CATEGORIES = 3;
export const MAX_BOARD_CATEGORIES = 9;
export const ACTION_SECONDS = 60;
/** The host picks the time to decide (جاوب / بادل…) in the lobby; the answer time stays ANSWER_SECONDS. */
export const ACTION_CHOICES = [30, 45, 60] as const;
export const ANSWER_SECONDS = 30;
/** A team's score can go negative, but never below this. */
export const MIN_SCORE = -1000;

// ── خبّي أو اكشف (variant "hide") ──
export const HIDE_BOXES = 10;
/** Rounds each team spends hiding; the teams alternate, team 1 first. */
export const HIDE_ROUNDS_PER_TEAM = 5;
/** Points won by the hider on a miss, or by the guesser on a hit. */
export const HIDE_POINTS = 300;
/** Difficulty of the hint question: the middle level of the board. */
export const HINT_QUESTION_POINTS = 300;
export const HIDE_SECONDS = 30;
export const GUESS_SECONDS = 30;
// ── عدّها (variant "list"): both teams type as many answers as they can ──
/** Rounds each team picks the category for; the teams alternate, team 1 first. */
export const LIST_ROUNDS_PER_TEAM = 5;
/** A point per right answer; the team that found more gets this bonus on top. */
export const LIST_TEAM_BONUS = 5;
/** Answers a device may send in one message (several, separated by commas or new lines). */
export const LIST_MAX_TEXT = 300;
export const TEAM_NAME_MAX = 18;
/** Captain + members. A game can start with any number of players per team (at least the captain). */
export const MAX_TEAM_SIZE = 10;

export type RoomMode = 'mobile' | 'tv';
export type TeamIndex = 0 | 1;
/** Which device you are: one of the two teams, or the TV that hosts a tv-mode room. */
export type Seat = TeamIndex | 'tv';
export type RoomStatus = 'lobby' | 'playing' | 'done';
/**
 * board → action (secret answer/steal) → answer → result → board …
 * hide variant: hide (the hider picks a box) → guess (⇄ hint question) → result → hide …
 * list variant: board (the team in turn picks a category) → list (both teams type answers) → result → board …
 */
export type GamePhase = 'board' | 'action' | 'answer' | 'result' | 'hide' | 'guess' | 'hint' | 'list';

/** `id` is a public handle for the host's kick button — never the device id, which is the player's secret. */
export type MemberView = { id: string; name: string; connected: boolean; captain: boolean; cosmetics?: PublicCosmetics };
export type TeamView = { name: string; score: number; connected: boolean; members: MemberView[]; cosmetics?: PublicCosmetics };
/** Captain decides for the team; members only vote (the tv hosts and never plays). */
export type Role = 'captain' | 'member' | 'tv';
/**
 * Live team vote on the step in progress, only sent to that team's own devices.
 * Keys: `answer`/`steal` in the action phase, the option index in the answer phase,
 * `${categoryId}:${points}` when picking a board cell.
 */
export type VoteView = { counts: Record<string, number>; mine: string | null };
export type BoardCategory = { id: number; name: string; icon: string };

/** A question as players see it: options already shuffled, correct answer withheld. */
export type QuestionView = {
  categoryId: number;
  points: number;
  type: QuestionType;
  text: string;
  options: string[];
  imageUrl: string | null;
};

export type RoundResult = {
  correctIndex: number;
  revealUrl: string | null;
  actions: [Action, Action];
  /** Chosen option index, or -1 when the team stole or ran out of time. */
  answers: [number, number];
  deltas: [number, number];
  /** The team's third right answer in a row: its points for this question were doubled. */
  streakBonus?: [boolean, boolean];
};

/** Right answers in a row that earn a double: the third one counts twice. */
export const STREAK_FOR_DOUBLE = 3;

/** How a hide round ended. */
export type HideOutcome = 'hit' | 'miss' | 'timeout' | 'hint-failed';
export type HideResult = { hidden: number; guess: number | null; outcome: HideOutcome; deltas: [number, number] };

/** State of the hide variant, shared by every device (the hidden box is only sent to the hider's team until the result). */
export type HideView = {
  /** 1-based round number and the total. The hiding team is `RoomView.turn`. */
  round: number;
  totalRounds: number;
  points: number;
  boxes: number;
  /** The box the hiding team picked, or null for everyone else (and until it is picked). */
  hidden: number | null;
  /** Has the hider locked its box? */
  locked: boolean;
  /** Boxes the hint ruled out. */
  eliminated: number[];
  hintUsed: boolean;
  /** Outcome of the hint question once answered; `wrong` ends the round. */
  hintResult: 'correct' | 'wrong' | null;
  result: HideResult | null;
};

/** A «عدّها» category the team in turn can pick (football, geography… or «حروف»). */
export type ListCategoryView = { id: string; name: string; icon: string };
/** State of the list variant. Each team sees its own answers; the other team's only as a count until the result. */
export type ListView = {
  /** 1-based round number and the total. The team picking the category is `RoomView.turn`. */
  round: number;
  totalRounds: number;
  categories: ListCategoryView[];
  /** The question in play (from the result too), without its answers. */
  question: { text: string; letter?: string; category: string } | null;
  /** Right answers found so far by each team. */
  found: [number, number];
  /** Your team's answers so far (names as written in the list), newest first. Empty for the TV. */
  mine: string[];
  /** Seconds to answer each question in this room. */
  seconds: number;
  result: { answers: string[]; found: [number[], number[]]; deltas: [number, number] } | null;
};

/** Everything one device needs to render the room; the other team's secrets are hidden until the result. */
export type RoomView = {
  code: string;
  mode: RoomMode;
  variant: Variant;
  status: RoomStatus;
  you: Seat;
  role: Role;
  /** True for the room's creator (team 1's captain in mobile mode, the tv in tv mode): may remove players. */
  canKick: boolean;
  teams: [TeamView | null, TeamView | null];
  tvConnected: boolean;
  categories: BoardCategory[];
  /** Used board cells as `${categoryId}:${points}`. */
  used: string[];
  turn: TeamIndex;
  phase: GamePhase;
  question: QuestionView | null;
  /** Seconds to decide جاوب / بادل in this room (picked by the host in the lobby). */
  actionSeconds?: number;
  /** Time left in the current action/answer phase when this view was sent. */
  remainingMs: number | null;
  /** Whether each team has locked its secret choice (never which one, until the result). */
  decided: [boolean, boolean];
  myAction: Action | null;
  myAnswer: number | null;
  votes: VoteView | null;
  result: RoundResult | null;
  /** Right answers in a row per team (0..2); the next one at 2 is doubled. */
  streaks?: [number, number];
  /** Only in the hide variant. */
  hide: HideView | null;
  /** Only in the list variant. */
  list?: ListView | null;
};

export const cellKey = (categoryId: number, points: number) => `${categoryId}:${points}`;

/** Who may pick a board cell / advance after a result. */
export function canPick(mode: RoomMode, seat: Seat, turn: TeamIndex): boolean {
  // In tv mode the TV may still pick, and so may the captain of the team whose turn it is.
  return mode === 'tv' ? seat === 'tv' || seat === turn : seat === turn;
}
export function canAdvance(mode: RoomMode, seat: Seat): boolean {
  return mode === 'tv' ? seat === 'tv' : seat !== 'tv';
}

// ── Client → server payloads ────────────────────────────────────────────────

const teamName = z.string().trim().max(TEAM_NAME_MAX, `اسم الفريق أطول من ${TEAM_NAME_MAX} حرفًا`);
const roomCode = z
  .string()
  .trim()
  .toUpperCase()
  .length(ROOM_CODE_LENGTH, `الكود ${ROOM_CODE_LENGTH} أحرف`);

const playerName = z.string().trim().max(TEAM_NAME_MAX, `الاسم أطول من ${TEAM_NAME_MAX} حرفًا`);

export const createRoomInput = z.object({
  mode: z.enum(['mobile', 'tv']),
  variant: z.enum(['swap', 'flip', 'triple', 'hide', 'list']),
  /** «فردي»: every player on their own, no teams (every mode except hide). */
  solo: z.boolean().optional(),
  teamName: teamName.optional(),
  playerName: playerName.optional(),
});
export const joinRoomInput = z.object({
  code: roomCode,
  /** Name for the team, used only if you are the first to enter it (you become its captain). */
  teamName: teamName.optional(),
  /** Which team to join; the first to enter a team is its captain, everyone after is a member. */
  team: z.union([z.literal(0), z.literal(1)]).optional(),
  playerName: playerName.optional(),
});
export const startGameInput = z.object({
  /** Board categories (MIN_BOARD_CATEGORIES..MAX_BOARD_CATEGORIES; checked by the server, «عدّها» has none). */
  categoryIds: z
    .array(z.number().int().positive())
    .max(MAX_BOARD_CATEGORIES, `اختر ${MAX_BOARD_CATEGORIES} فئات كحد أقصى`)
    .refine((ids) => new Set(ids).size === ids.length, 'فئة مكررة'),
  /** «عدّها»: the list categories to play (football, geo… letters). */
  listCategories: z.array(z.string().trim().min(1).max(20)).max(12).optional(),
  actionSeconds: z
    .number()
    .refine((n) => (ACTION_CHOICES as readonly number[]).includes(n), 'وقت غير متاح')
    .optional(),
});
export const pickCellInput = z.object({
  categoryId: z.number().int().positive(),
  points: z.number().refine((p) => (POINTS as readonly number[]).includes(p)),
});
/** `target`: in a solo room, the player you swap / flip / reverse. */
export const actionInput = z.object({ action: z.enum(['answer', 'steal', 'reverse']), target: z.string().trim().min(1).max(16).optional() });
export const hideInput = z.object({ box: z.number().int().min(0).max(HIDE_BOXES - 1) });
export const answerInput = z.object({ index: z.number().int().min(0).max(3) });
/** The host changes a score by hand: `id` is the team ("0" / "1") or, in a solo room, the player id. */
/** The admin changes a score in a live Kick stream: add `delta`, or `set` it to a number (one of the two). */
export const kickScoreInput = z
  .object({
    user: z.string().trim().min(1).max(40),
    delta: z.number().int().min(-100_000).max(100_000).optional(),
    set: z.number().int().min(-1_000_000).max(1_000_000).optional(),
  })
  .refine((b) => (b.delta === undefined) !== (b.set === undefined) && b.delta !== 0, 'اختر كم نقطة');
export const scoreInput = z.object({ id: z.string().trim().min(1).max(16), delta: z.number().int().min(-1000).max(1000).refine((n) => n !== 0, 'اختر كم نقطة') });
export const kickInput = z.object({ id: z.string().trim().min(1).max(16) });
export const voteInput = z.object({ key: z.string().trim().min(1).max(16) });
export const listPickInput = z.object({ category: z.string().trim().min(1).max(20) });
export const listAnswerInput = z.object({ text: z.string().trim().min(1).max(LIST_MAX_TEXT) });

export type HideInput = z.infer<typeof hideInput>;
export type CreateRoomInput = z.infer<typeof createRoomInput>;
export type JoinRoomInput = z.infer<typeof joinRoomInput>;

export type Ack<T = null> = { ok: true; data: T } | { ok: false; error: string };
type Reply<T = null> = (res: Ack<T>) => void;

export interface ClientToServerEvents {
  'room:create': (input: CreateRoomInput, reply: Reply<{ code: string }>) => void;
  'room:join': (input: JoinRoomInput, reply: Reply<{ code: string }>) => void;
  'room:leave': (reply: Reply) => void;
  'game:start': (input: z.infer<typeof startGameInput>, reply: Reply) => void;
  'game:pick': (input: z.infer<typeof pickCellInput>, reply: Reply) => void;
  'game:action': (input: z.infer<typeof actionInput>, reply: Reply) => void;
  'game:answer': (input: z.infer<typeof answerInput>, reply: Reply) => void;
  /** Hide variant: the hider locks its box, the guesser guesses, or asks for a hint. */
  'game:hide': (input: HideInput, reply: Reply) => void;
  'game:guess': (input: HideInput, reply: Reply) => void;
  'game:hint': (reply: Reply) => void;
  /** List variant: the team in turn picks the category; any player of either team sends answers. */
  'game:listPick': (input: z.infer<typeof listPickInput>, reply: Reply) => void;
  'game:listAnswer': (input: z.infer<typeof listAnswerInput>, reply: Reply<{ added: string[] }>) => void;
  'room:kick': (input: z.infer<typeof kickInput>, reply: Reply) => void;
  'game:vote': (input: z.infer<typeof voteInput>, reply: Reply) => void;
  'game:next': (reply: Reply) => void;
}

export interface ServerToClientEvents {
  'room:state': (view: RoomView) => void;
  /** A solo room's view (instead of room:state). */
  'room:solo': (view: SoloView) => void;
  'room:closed': (reason: string) => void;
}
