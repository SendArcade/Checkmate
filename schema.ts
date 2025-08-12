export const gameStatusEnum = pgTable('game_status_enum', {
  id: smallint('id').primaryKey(),
  name: varchar('name', { length: 20 }).notNull(),
  displayName: varchar('display_name', { length: 30 }),
});

export const gameResultEnum = pgTable('game_result_enum', {
  id: smallint('id').primaryKey(), 
  name: varchar('name', { length: 30 }).notNull(),
  displayName: varchar('display_name', { length: 50 }),
});

// Current schema uses strings
gameStatus: varchar('game_status', { length: 20 }).notNull(),

// But generated enum is numeric
export enum GameStatus {
  WaitingForPlayer, // 0
  InProgress,       // 1
  Finished,         // 2
  Cancelled,        // 3
  Disputed,         // 4
  TimedOut,         // 5
}

// Current
boardState: jsonb('board_state').notNull(),

// Should be
boardState: varchar('board_state', { length: 128 }).notNull(), // hex string
// OR
boardState: json('board_state').notNull(), // array of numbers

// Add to chessMoves table
san: varchar('san', { length: 10 }), // Standard Algebraic Notation (e4, Nf3, etc.)
fen: varchar('fen', { length: 100 }), // Position after move
check: boolean('check').default(false),
checkmate: boolean('checkmate').default(false),