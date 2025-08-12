import { CastlingRights } from '@/generated';
import { pgEnum } from 'drizzle-orm/pg-core';
import {
  pgTable,
  varchar,
  timestamp,
  smallint,
  bigint,
  integer,
  boolean,
  index,
  serial,
  text,
  json,
  jsonb,
  decimal,
  unique,
} from 'drizzle-orm/pg-core';

export type InferEnum<T extends { enumValues: string[] }> =
  T['enumValues'][number];

export const gameStatusEnum = pgEnum('game_status', [
  'WaitingForPlayer',
  'InProgress',
  'Finished',
  'Cancelled',
  'Disputed',
  'TimedOut',
]);

export type GameStatus = InferEnum<typeof gameStatusEnum>;

export const gameResultEnum = pgEnum('game_result', [
  'None',
  'Checkmate',
  'Stalemate',
  'Resignation',
  'TimeOut',
  'FiftyMoveRule',
  'InsufficientMaterial',
  'ThreefoldRepetition',
  'DrawByAgreement',
  'Abandoned',
]);

export type GameResult = InferEnum<typeof gameResultEnum>;

export const playerColorEnum = pgEnum('player_color', ['White', 'Black']);

export type PlayerColor = InferEnum<typeof playerColorEnum>;

// Core Tables
export const platformConfigs = pgTable('platform_configs', {
  pubkey: varchar('pubkey', { length: 44 }).primaryKey(),
  feeBasisPoints: smallint('fee_basis_points').notNull(),
  authority: varchar('authority', { length: 44 }).notNull(),
  feeVault: varchar('fee_vault', { length: 44 }).notNull(),
  bump: smallint('bump').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  slot: bigint('slot', { mode: 'number' }).notNull(),
  signature: varchar('signature', { length: 88 }),
});

export const integratorConfigs = pgTable(
  'integrator_configs',
  {
    pubkey: varchar('pubkey', { length: 44 }).primaryKey(),
    integratorId: varchar('integrator_id', { length: 44 }).notNull(),
    integrator: varchar('integrator', { length: 44 }).notNull(),
    feeBasisPoints: smallint('fee_basis_points').notNull(),
    feeVault: varchar('fee_vault', { length: 44 }).notNull(),
    totalGamesCreated: bigint('total_games_created', {
      mode: 'number',
    }).default(0),
    activeGamesCount: integer('active_games_count').default(0),
    totalVolume: bigint('total_volume', { mode: 'number' }).default(0),
    platformFeesCollected: bigint('platform_fees_collected', {
      mode: 'number',
    }).default(0),
    nextGameId: bigint('next_game_id', { mode: 'number' }).default(0),
    bump: smallint('bump').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    slot: bigint('slot', { mode: 'number' }).notNull(),
    signature: varchar('signature', { length: 88 }),
  },
  (table) => {
    return {
      integratorIdIdx: index('idx_integrator_id').on(table.integratorId),
      integratorIdx: index('idx_integrator').on(table.integrator),
    };
  },
);

// Games table (based on requirements)
export const games = pgTable(
  'games',
  {
    pubkey: varchar('pubkey', { length: 44 }).primaryKey(),
    gameId: bigint('game_id', { mode: 'number' }).notNull(),
    integratorId: varchar('integrator_id', { length: 44 }).notNull(),
    bump: smallint('bump').notNull(),

    // Players
    playerWhite: varchar('player_white', { length: 44 }).notNull(),
    playerBlack: varchar('player_black', { length: 44 }),
    playerWhiteDeposited: boolean('player_white_deposited').default(false),
    playerBlackDeposited: boolean('player_black_deposited').default(false),

    // Game State
    gameStatus: gameStatusEnum('game_status').notNull(),
    currentTurn: playerColorEnum('current_turn').notNull(),
    boardState: json('board_state').notNull(),
    moveCount: smallint('move_count').default(0),
    halfmoveClock: smallint('halfmove_clock').default(0),
    fullmoveNumber: smallint('fullmove_number').default(1),

    // Chess-specific state
    castlingRights: jsonb('castling_rights')
      .$type<CastlingRights>()
      .notNull()
      .default({
        whiteKingside: true,
        whiteQueenside: true,
        blackKingside: true,
        blackQueenside: true,
      }),
    enPassantSquare: smallint('en_passant_square'),
    kingWhiteSquare: smallint('king_white_square').default(4),
    kingBlackSquare: smallint('king_black_square').default(60),
    lastMove: jsonb('last_move'),

    // Financial
    tokenMint: varchar('token_mint', { length: 44 }).notNull(),
    tokenVault: varchar('token_vault', { length: 44 }).notNull(),
    entryFee: bigint('entry_fee', { mode: 'number' }).notNull(),
    totalPrizePool: bigint('total_prize_pool', { mode: 'number' }).default(0),

    // Game Outcome
    winner: varchar('winner', { length: 44 }),
    gameResult: gameResultEnum('game_result'),

    // Timing
    createdAt: bigint('created_at', { mode: 'number' }).notNull(),
    startedAt: bigint('started_at', { mode: 'number' }),
    lastMoveAt: bigint('last_move_at', { mode: 'number' }),
    finishedAt: bigint('finished_at', { mode: 'number' }),
    moveTimeLimit: integer('move_time_limit'),
    totalTimeLimitWhite: integer('total_time_limit_white'),
    totalTimeLimitBlack: integer('total_time_limit_black'),
    timeUsedWhite: integer('time_used_white').default(0),
    timeUsedBlack: integer('time_used_black').default(0),

    // Game Settings
    ratedGame: boolean('rated_game').default(false),
    allowDrawOffers: boolean('allow_draw_offers').default(true),

    // Draw offers
    drawOfferPending: boolean('draw_offer_pending').default(false),
    drawOfferedBy: playerColorEnum('draw_offered_by'),
    drawOfferedAt: bigint('draw_offered_at', { mode: 'number' }),

    // Game escrow
    totalDeposited: bigint('total_deposited', { mode: 'number' }).default(0),
    whiteDeposit: bigint('white_deposit', { mode: 'number' }).default(0),
    blackDeposit: bigint('black_deposit', { mode: 'number' }).default(0),
    isLocked: boolean('is_locked').default(false),
    whiteClaimed: boolean('white_claimed').default(false),
    blackClaimed: boolean('black_claimed').default(false),
    whiteClaimedAmount: bigint('white_claimed_amount', {
      mode: 'number',
    }).default(0),
    blackClaimedAmount: bigint('black_claimed_amount', {
      mode: 'number',
    }).default(0),
    distributionComplete: boolean('distribution_complete').default(false),

    // Metadata for tracking
    accountCreatedAt: timestamp('account_created_at').defaultNow(),
    accountUpdatedAt: timestamp('account_updated_at').defaultNow(),
    createdSlot: bigint('created_slot', { mode: 'number' }).notNull(),
    updatedSlot: bigint('updated_slot', { mode: 'number' }).notNull(),
    lastSignature: varchar('last_signature', { length: 88 }),
  },
  (table) => {
    return {
      gameIdIdx: index('idx_game_id').on(table.gameId),
      integratorIdIdx: index('idx_game_integrator_id').on(table.integratorId),
      playerWhiteIdx: index('idx_player_white').on(table.playerWhite),
      playerBlackIdx: index('idx_player_black').on(table.playerBlack),
      gameStatusIdx: index('idx_game_status').on(table.gameStatus),
      createdAtIdx: index('idx_created_at').on(table.createdAt),
      tokenMintIdx: index('idx_token_mint').on(table.tokenMint),
      gameStatusCreatedIdx: index('idx_game_status_created').on(
        table.gameStatus,
        table.createdAt,
      ),
      winnerIdx: index('idx_winner').on(table.winner),
      updatedSlotIdx: index('idx_updated_slot').on(table.updatedSlot),
    };
  },
);

// Move histories table
export const moveHistories = pgTable(
  'move_histories',
  {
    pubkey: varchar('pubkey', { length: 44 }).primaryKey(),
    gameAccount: varchar('game_account', { length: 44 })
      .notNull()
      .references(() => games.pubkey),
    historyBump: smallint('history_bump').notNull(),
    moveCount: smallint('move_count').default(0),
    moves: jsonb('moves').notNull().default('[]'),

    // Metadata
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    slot: bigint('slot', { mode: 'number' }).notNull(),
    signature: varchar('signature', { length: 88 }),
  },
  (table) => {
    return {
      gameAccountIdx: index('idx_game_account').on(table.gameAccount),
    };
  },
);

// Chess moves table (updated from gameMoves)
// export const chessMoves = pgTable(
//   'chess_moves',
//   {
//     id: serial('id').primaryKey(),
//     gamePubkey: varchar('game_pubkey', { length: 44 })
//       .notNull()
//       .references(() => games.pubkey),
//     moveHistoryPubkey: varchar('move_history_pubkey', {
//       length: 44,
//     }).references(() => moveHistories.pubkey),
//     moveNumber: smallint('move_number').notNull(),

//     // Move details
//     fromSquare: smallint('from_square').notNull(),
//     toSquare: smallint('to_square').notNull(),
//     pieceMoved: smallint('piece_moved').notNull(),
//     capturedPiece: smallint('captured_piece'),
//     promotionPiece: smallint('promotion_piece'),
//     specialMove: varchar('special_move', { length: 20 }),

//     // Player info
//     playerColor: varchar('player_color', { length: 5 }).notNull(),
//     playerPubkey: varchar('player_pubkey', { length: 44 }).notNull(),

//     // Timing
//     moveTimestamp: bigint('move_timestamp', { mode: 'number' }).notNull(),
//     timeTaken: integer('time_taken'),

//     // Board state after move (optional, for analysis)
//     boardStateAfter: jsonb('board_state_after'),

//     // Metadata
//     createdAt: timestamp('created_at').defaultNow(),
//     slot: bigint('slot', { mode: 'number' }).notNull(),
//     signature: varchar('signature', { length: 88 }),
//   },
//   (table) => {
//     return {
//       gameMovesIdx: index('idx_game_moves').on(
//         table.gamePubkey,
//         table.moveNumber,
//       ),
//       playerIdx: index('idx_player').on(table.playerPubkey),
//       timestampIdx: index('idx_timestamp').on(table.moveTimestamp),
//       uniqueGameMove: unique().on(table.gamePubkey, table.moveNumber),
//     };
//   },
// );

// Players table (updated from playerStats)
export const players = pgTable(
  'players',
  {
    pubkey: varchar('pubkey', { length: 44 }).primaryKey(),

    // Statistics
    totalGames: integer('total_games').default(0),
    gamesAsWhite: integer('games_as_white').default(0),
    gamesAsBlack: integer('games_as_black').default(0),
    wins: integer('wins').default(0),
    losses: integer('losses').default(0),
    draws: integer('draws').default(0),
    gamesCancelled: integer('games_cancelled').default(0),
    gamesTimedOut: integer('games_timed_out').default(0),

    // Financial
    totalEntryFees: bigint('total_entry_fees', { mode: 'number' }).default(0),
    totalWinnings: bigint('total_winnings', { mode: 'number' }).default(0),
    netEarnings: bigint('net_earnings', { mode: 'number' }).default(0),

    // Performance
    winRate: decimal('win_rate', { precision: 5, scale: 2 }),
    averageGameDuration: integer('average_game_duration'),
    totalMovesPlayed: integer('total_moves_played').default(0),

    // Rating
    currentRating: integer('current_rating').default(1200),
    peakRating: integer('peak_rating').default(1200),
    ratingGamesPlayed: integer('rating_games_played').default(0),

    // Activity
    firstGameAt: timestamp('first_game_at'),
    lastGameAt: timestamp('last_game_at'),
    lastActiveAt: timestamp('last_active_at'),

    // Metadata
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => {
    return {
      winsIdx: index('idx_wins').on(table.wins),
      ratingIdx: index('idx_rating').on(table.currentRating),
      totalGamesIdx: index('idx_total_games').on(table.totalGames),
      lastActiveIdx: index('idx_last_active').on(table.lastActiveAt),
    };
  },
);

// Processing queue table
export const processingQueue = pgTable(
  'processing_queue',
  {
    id: serial('id').primaryKey(),
    accountPubkey: varchar('account_pubkey', { length: 44 }).notNull(),
    accountType: varchar('account_type', { length: 30 }).notNull(),
    accountData: json('account_data').notNull(),
    eventType: varchar('event_type', { length: 20 }).notNull(),
    slot: bigint('slot', { mode: 'number' }).notNull(),
    signature: varchar('signature', { length: 88 }),
    status: varchar('status', { length: 20 }).default('pending'),
    retryCount: integer('retry_count').default(0),
    maxRetries: integer('max_retries').default(3),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at').defaultNow(),
    processingStartedAt: timestamp('processing_started_at'),
    processedAt: timestamp('processed_at'),
  },
  (table) => {
    return {
      statusCreatedIdx: index('idx_status_created').on(
        table.status,
        table.createdAt,
      ),
      accountPubkeyIdx: index('idx_account_pubkey').on(table.accountPubkey),
      slotIdx: index('idx_slot').on(table.slot),
    };
  },
);

export const syncComponentEnum = pgEnum('sync_component', [
  'historical_sync',
  'account_listener',
  'queue_processor',
  'live_sync',
  'gap_recovery',
]);

export type SyncComponent = InferEnum<typeof syncComponentEnum>;

// Update sync status table to match requirements
export const syncStatus = pgTable('sync_status', {
  id: serial('id').primaryKey(),
  component: syncComponentEnum('component').notNull().unique(),
  lastProcessedSlot: bigint('last_processed_slot', { mode: 'number' }),
  lastProcessedSignature: varchar('last_processed_signature', { length: 88 }),
  lastProcessedTimestamp: bigint('last_processed_timestamp', {
    mode: 'number',
  }),
  accountsProcessed: integer('accounts_processed').default(0),
  status: varchar('status', { length: 20 }).notNull(),
  errorMessage: text('error_message'),
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
  updatedAt: timestamp('updated_at').defaultNow(),
});
