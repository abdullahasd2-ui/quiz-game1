import { sql } from 'drizzle-orm';
import { boolean, check, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, serial, smallint, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { platforms, questionStatuses, questionTypes } from '@quiz/shared';

export const questionType = pgEnum('question_type', questionTypes);
export const questionStatus = pgEnum('question_status', questionStatuses);
export const devicePlatform = pgEnum('device_platform', platforms);

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 40 }).notNull().unique(),
  name: varchar('name', { length: 60 }).notNull(),
  icon: varchar('icon', { length: 16 }).notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const questions = pgTable(
  'questions',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id').notNull().references(() => categories.id, { onDelete: 'restrict' }),
    type: questionType('type').notNull().default('text'),
    text: varchar('text', { length: 500 }).notNull(),
    options: jsonb('options').$type<string[]>().notNull(),
    correctIndex: smallint('correct_index').notNull(),
    points: smallint('points').notNull(),
    imageUrl: text('image_url'),
    revealUrl: text('reveal_url'),
    reference: varchar('reference', { length: 500 }),
    status: questionStatus('status').notNull().default('approved'),
    // Who proposed it (e.g. "codex"); null for questions written in the dashboard.
    source: varchar('source', { length: 40 }),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (t) => [
    index('questions_category_points_idx').on(t.categoryId, t.points),
    index('questions_status_idx').on(t.status),
    check('questions_correct_index_check', sql`${t.correctIndex} between 0 and 3`),
    check('questions_points_check', sql`${t.points} in (100, 200, 300, 400, 500)`),
  ],
);

export const admins = pgTable('admins', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 200 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
});

/**
 * One row per device per day it opened the game. The device id is the random id the
 * browser/app generates; nothing else about the visitor is stored.
 */
export const dailyVisits = pgTable(
  'daily_visits',
  {
    day: date('day').notNull(),
    deviceId: varchar('device_id', { length: 64 }).notNull(),
    platform: devicePlatform('platform').notNull(),
    /** Separate opens that day: a reconnect within 30 minutes of the last one doesn't count. */
    visits: integer('visits').notNull().default(1),
    firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.day, t.deviceId] }), index('daily_visits_device_idx').on(t.deviceId)],
);

/** Every room ever created, for usage stats (the live room itself stays in memory). */
export const games = pgTable(
  'games',
  {
    id: serial('id').primaryKey(),
    code: varchar('code', { length: 12 }).notNull(),
    mode: varchar('mode', { length: 10 }).notNull(),
    variant: varchar('variant', { length: 10 }).notNull(),
    /** «فردي»: every player on their own (no teams). */
    solo: boolean('solo').notNull().default(false),
    categoryIds: jsonb('category_ids').$type<number[]>(),
    roundsPlayed: smallint('rounds_played').notNull().default(0),
    scores: jsonb('scores').$type<[number, number]>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    startedAt: timestamp('started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    /** Closed before the last round (host left or the room went idle). */
    abandonedAt: timestamp('abandoned_at', { withTimezone: true }),
  },
  (t) => [index('games_created_at_idx').on(t.createdAt)],
);

/** «تحدي القنوات»: one row per challenge the host page opened, updated as it is played. */
export const kickDuels = pgTable(
  'kick_duels',
  {
    id: serial('id').primaryKey(),
    session: varchar('session', { length: 32 }).notNull().unique(),
    mode: varchar('mode', { length: 10 }).notNull(),
    /** «بث واحد»: one channel's chat split in two. */
    single: boolean('single').notNull().default(false),
    test: boolean('test').notNull().default(false),
    channelA: varchar('channel_a', { length: 64 }).notNull(),
    channelB: varchar('channel_b', { length: 64 }).notNull(),
    playersA: integer('players_a').notNull().default(0),
    playersB: integer('players_b').notNull().default(0),
    rounds: smallint('rounds').notNull().default(0),
    /** 'a', 'b' or 'draw' once it is over. */
    winner: varchar('winner', { length: 4 }),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    gameStartedAt: timestamp('game_started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('kick_duels_started_at_idx').on(t.startedAt)],
);

/** Each time a streamer linked their Kick account (the official Kick app login). */
export const kickLinks = pgTable(
  'kick_links',
  {
    id: serial('id').primaryKey(),
    kickUserId: integer('kick_user_id').notNull(),
    channel: varchar('channel', { length: 64 }).notNull(),
    linkedAt: timestamp('linked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('kick_links_linked_at_idx').on(t.linkedAt)],
);

/**
 * One row per stream game session (from «ابدأ البث» to the end), written by the server as the streamer's control page
 * syncs: how many joined with «دخول», how many rounds, which mode. Test-mode sessions are marked.
 */
export const kickStreams = pgTable(
  'kick_streams',
  {
    id: serial('id').primaryKey(),
    session: varchar('session', { length: 32 }).notNull().unique(),
    channel: varchar('channel', { length: 64 }).notNull(),
    variant: varchar('variant', { length: 10 }),
    test: boolean('test').notNull().default(false),
    players: integer('players').notNull().default(0),
    /** How many of the players joined from the Twitch chat (the rest from Kick). */
    twitchPlayers: integer('twitch_players').notNull().default(0),
    /** The streamer's Twitch channel when that chat was read too. */
    twitchChannel: varchar('twitch_channel', { length: 32 }),
    rounds: smallint('rounds').notNull().default(0),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    gameStartedAt: timestamp('game_started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('kick_streams_started_at_idx').on(t.startedAt)],
);

/** «اكتشف طريقة اللعب»: per day, how many opened the interactive tour, finished it, and tapped «ابدأ اللعب الآن». */
export const tourRuns = pgTable(
  'tour_runs',
  {
    day: date('day').notNull(),
    step: varchar('step', { length: 16 }).notNull(),
    count: integer('count').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.step] })],
);

/**
 * Player accounts (Google sign-in). Guest play needs no row here.
 * A player session never grants admin access; admins stay in their own table and cookie.
 */
export const playerUsers = pgTable('player_users', {
  id: serial('id').primaryKey(),
  displayName: varchar('display_name', { length: 60 }).notNull(),
  email: varchar('email', { length: 200 }),
  avatarUrl: text('avatar_url'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
});

/** One linked social identity per row; several providers can point at the same player. */
export const playerIdentities = pgTable(
  'player_identities',
  {
    provider: varchar('provider', { length: 20 }).notNull(),
    providerUserId: varchar('provider_user_id', { length: 128 }).notNull(),
    userId: integer('user_id').notNull().references(() => playerUsers.id, { onDelete: 'cascade' }),
    email: varchar('email', { length: 200 }),
    displayName: varchar('display_name', { length: 60 }),
    avatarUrl: text('avatar_url'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerUserId] }), index('player_identities_user_idx').on(t.userId)],
);

/** Opaque player sessions; only the SHA-256 hash of the cookie token is stored. */
export const playerSessions = pgTable(
  'player_sessions',
  {
    tokenHash: varchar('token_hash', { length: 64 }).primaryKey(),
    userId: integer('user_id').notNull().references(() => playerUsers.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('player_sessions_user_idx').on(t.userId), index('player_sessions_expires_idx').on(t.expiresAt)],
);

/** Which player a browser/app device last signed in as (the device id itself stays the seat identity). */
export const playerDeviceLinks = pgTable(
  'player_device_links',
  {
    deviceId: varchar('device_id', { length: 64 }).primaryKey(),
    userId: integer('user_id').notNull().references(() => playerUsers.id, { onDelete: 'cascade' }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('player_device_links_user_idx').on(t.userId)],
);

/** Account economy: points live outside match scoring. Guests have no wallet. */
export const playerWallets = pgTable('player_wallets', {
  userId: integer('user_id').primaryKey().references(() => playerUsers.id, { onDelete: 'cascade' }),
  balance: integer('balance').notNull().default(0),
  extraGames: integer('extra_games').notNull().default(0),
  streak: integer('streak').notNull().default(0),
  lastDailyDay: date('last_daily_day'),
  tripleUnlocked: boolean('triple_unlocked').notNull().default(false),
  equipped: jsonb('equipped').$type<Record<string, string>>().notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [check('player_wallets_balance_check', sql`${t.balance} >= 0`), check('player_wallets_extra_check', sql`${t.extraGames} >= 0`)]);

export const pointTransactions = pgTable('point_transactions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => playerUsers.id, { onDelete: 'cascade' }),
  delta: integer('delta').notNull(),
  balanceAfter: integer('balance_after').notNull(),
  reason: varchar('reason', { length: 120 }).notNull(),
  refKey: varchar('ref_key', { length: 160 }).unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('point_transactions_user_idx').on(t.userId, t.createdAt)]);

/** Free games used per Saudi day. identity_key is user:<id> or device:<guest device>. */
export const dailyGameUsage = pgTable('daily_game_usage', {
  identityKey: varchar('identity_key', { length: 80 }).notNull(),
  day: date('day').notNull(),
  gamesStarted: integer('games_started').notNull().default(0),
}, (t) => [primaryKey({ columns: [t.identityKey, t.day] })]);

export const playerPurchases = pgTable('player_purchases', {
  userId: integer('user_id').notNull().references(() => playerUsers.id, { onDelete: 'cascade' }),
  itemId: varchar('item_id', { length: 60 }).notNull(),
  price: integer('price').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.itemId] })]);

export const dailyChallengeProgress = pgTable('daily_challenge_progress', {
  userId: integer('user_id').notNull().references(() => playerUsers.id, { onDelete: 'cascade' }),
  day: date('day').notNull(),
  challengeId: varchar('challenge_id', { length: 40 }).notNull(),
  progress: integer('progress').notNull().default(0),
  claimed: boolean('claimed').notNull().default(false),
}, (t) => [primaryKey({ columns: [t.userId, t.day, t.challengeId] })]);

/** One completed-match economy claim per identity; reconnects and repeated next taps cannot re-pay. */
export const economyMatchClaims = pgTable('economy_match_claims', {
  matchKey: varchar('match_key', { length: 80 }).notNull(),
  identityKey: varchar('identity_key', { length: 80 }).notNull(),
  userId: integer('user_id').references(() => playerUsers.id, { onDelete: 'cascade' }),
  day: date('day').notNull(),
  won: boolean('won').notNull().default(false),
  swapSuccess: boolean('swap_success').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.matchKey, t.identityKey] }), index('economy_match_claims_user_idx').on(t.userId)]);
