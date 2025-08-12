CREATE TABLE "chess_moves" (
	"id" serial PRIMARY KEY NOT NULL,
	"game_pubkey" varchar(44) NOT NULL,
	"move_history_pubkey" varchar(44),
	"move_number" smallint NOT NULL,
	"from_square" smallint NOT NULL,
	"to_square" smallint NOT NULL,
	"piece_moved" smallint NOT NULL,
	"captured_piece" smallint,
	"promotion_piece" smallint,
	"special_move" varchar(20),
	"player_color" varchar(5) NOT NULL,
	"player_pubkey" varchar(44) NOT NULL,
	"move_timestamp" bigint NOT NULL,
	"time_taken" integer,
	"board_state_after" jsonb,
	"created_at" timestamp DEFAULT now(),
	"slot" bigint NOT NULL,
	"signature" varchar(88),
	CONSTRAINT "chess_moves_game_pubkey_move_number_unique" UNIQUE("game_pubkey","move_number")
);
--> statement-breakpoint
CREATE TABLE "game_status_types" (
	"status" varchar(20) PRIMARY KEY NOT NULL,
	"display_name" varchar(30),
	"is_active" boolean,
	"is_final" boolean
);
--> statement-breakpoint
CREATE TABLE "games" (
	"pubkey" varchar(44) PRIMARY KEY NOT NULL,
	"game_id" bigint NOT NULL,
	"integrator_id" varchar(44) NOT NULL,
	"bump" smallint NOT NULL,
	"player_white" varchar(44) NOT NULL,
	"player_black" varchar(44),
	"player_white_deposited" boolean DEFAULT false,
	"player_black_deposited" boolean DEFAULT false,
	"game_status" varchar(20) NOT NULL,
	"current_turn" varchar(5) NOT NULL,
	"board_state" jsonb NOT NULL,
	"move_count" smallint DEFAULT 0,
	"halfmove_clock" smallint DEFAULT 0,
	"fullmove_number" smallint DEFAULT 1,
	"castling_rights" jsonb DEFAULT '{"white_kingside": true, "white_queenside": true, "black_kingside": true, "black_queenside": true}' NOT NULL,
	"en_passant_square" smallint,
	"king_white_square" smallint DEFAULT 4,
	"king_black_square" smallint DEFAULT 60,
	"last_move" jsonb,
	"token_mint" varchar(44) NOT NULL,
	"token_vault" varchar(44) NOT NULL,
	"entry_fee" bigint NOT NULL,
	"total_prize_pool" bigint DEFAULT 0,
	"winner" varchar(44),
	"game_result" varchar(30),
	"created_at" bigint NOT NULL,
	"started_at" bigint,
	"last_move_at" bigint,
	"finished_at" bigint,
	"move_time_limit" integer,
	"total_time_limit_white" integer,
	"total_time_limit_black" integer,
	"time_used_white" integer DEFAULT 0,
	"time_used_black" integer DEFAULT 0,
	"rated_game" boolean DEFAULT false,
	"allow_draw_offers" boolean DEFAULT true,
	"draw_offer_pending" boolean DEFAULT false,
	"draw_offered_by" varchar(5),
	"draw_offered_at" bigint,
	"total_deposited" bigint DEFAULT 0,
	"white_deposit" bigint DEFAULT 0,
	"black_deposit" bigint DEFAULT 0,
	"is_locked" boolean DEFAULT false,
	"white_claimed" boolean DEFAULT false,
	"black_claimed" boolean DEFAULT false,
	"white_claimed_amount" bigint DEFAULT 0,
	"black_claimed_amount" bigint DEFAULT 0,
	"distribution_complete" boolean DEFAULT false,
	"account_created_at" timestamp DEFAULT now(),
	"account_updated_at" timestamp DEFAULT now(),
	"created_slot" bigint NOT NULL,
	"updated_slot" bigint NOT NULL,
	"last_signature" varchar(88)
);
--> statement-breakpoint
CREATE TABLE "integrator_configs" (
	"pubkey" varchar(44) PRIMARY KEY NOT NULL,
	"integrator_id" varchar(44) NOT NULL,
	"integrator" varchar(44) NOT NULL,
	"fee_basis_points" smallint NOT NULL,
	"fee_vault" varchar(44) NOT NULL,
	"total_games_created" bigint DEFAULT 0,
	"active_games_count" integer DEFAULT 0,
	"total_volume" bigint DEFAULT 0,
	"platform_fees_collected" bigint DEFAULT 0,
	"next_game_id" bigint DEFAULT 0,
	"bump" smallint NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"slot" bigint NOT NULL,
	"signature" varchar(88)
);
--> statement-breakpoint
CREATE TABLE "move_histories" (
	"pubkey" varchar(44) PRIMARY KEY NOT NULL,
	"game_account" varchar(44) NOT NULL,
	"history_bump" smallint NOT NULL,
	"move_count" smallint DEFAULT 0,
	"moves" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"slot" bigint NOT NULL,
	"signature" varchar(88)
);
--> statement-breakpoint
CREATE TABLE "piece_types" (
	"id" smallint PRIMARY KEY NOT NULL,
	"name" varchar(10) NOT NULL,
	"symbol" varchar(1),
	"unicode_white" varchar(4),
	"unicode_black" varchar(4)
);
--> statement-breakpoint
CREATE TABLE "platform_configs" (
	"pubkey" varchar(44) PRIMARY KEY NOT NULL,
	"fee_basis_points" smallint NOT NULL,
	"authority" varchar(44) NOT NULL,
	"fee_vault" varchar(44) NOT NULL,
	"bump" smallint NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"slot" bigint NOT NULL,
	"signature" varchar(88)
);
--> statement-breakpoint
CREATE TABLE "players" (
	"pubkey" varchar(44) PRIMARY KEY NOT NULL,
	"total_games" integer DEFAULT 0,
	"games_as_white" integer DEFAULT 0,
	"games_as_black" integer DEFAULT 0,
	"wins" integer DEFAULT 0,
	"losses" integer DEFAULT 0,
	"draws" integer DEFAULT 0,
	"games_cancelled" integer DEFAULT 0,
	"games_timed_out" integer DEFAULT 0,
	"total_entry_fees" bigint DEFAULT 0,
	"total_winnings" bigint DEFAULT 0,
	"net_earnings" bigint DEFAULT 0,
	"win_rate" numeric(5, 2),
	"average_game_duration" integer,
	"total_moves_played" integer DEFAULT 0,
	"current_rating" integer DEFAULT 1200,
	"peak_rating" integer DEFAULT 1200,
	"rating_games_played" integer DEFAULT 0,
	"first_game_at" timestamp,
	"last_game_at" timestamp,
	"last_active_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "processing_queue" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_pubkey" varchar(44) NOT NULL,
	"account_type" varchar(30) NOT NULL,
	"account_data" jsonb NOT NULL,
	"event_type" varchar(20) NOT NULL,
	"slot" bigint NOT NULL,
	"signature" varchar(88),
	"status" varchar(20) DEFAULT 'pending',
	"retry_count" integer DEFAULT 0,
	"max_retries" integer DEFAULT 3,
	"error_message" text,
	"created_at" timestamp DEFAULT now(),
	"processing_started_at" timestamp,
	"processed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "sync_status" (
	"id" serial PRIMARY KEY NOT NULL,
	"component" varchar(50) NOT NULL,
	"last_processed_slot" bigint,
	"last_processed_signature" varchar(88),
	"last_processed_timestamp" bigint,
	"accounts_processed" integer DEFAULT 0,
	"status" varchar(20) NOT NULL,
	"error_message" text,
	"started_at" timestamp,
	"completed_at" timestamp,
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "sync_status_component_unique" UNIQUE("component")
);
--> statement-breakpoint
ALTER TABLE "chess_moves" ADD CONSTRAINT "chess_moves_game_pubkey_games_pubkey_fk" FOREIGN KEY ("game_pubkey") REFERENCES "public"."games"("pubkey") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chess_moves" ADD CONSTRAINT "chess_moves_move_history_pubkey_move_histories_pubkey_fk" FOREIGN KEY ("move_history_pubkey") REFERENCES "public"."move_histories"("pubkey") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "move_histories" ADD CONSTRAINT "move_histories_game_account_games_pubkey_fk" FOREIGN KEY ("game_account") REFERENCES "public"."games"("pubkey") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_game_moves" ON "chess_moves" USING btree ("game_pubkey","move_number");--> statement-breakpoint
CREATE INDEX "idx_player" ON "chess_moves" USING btree ("player_pubkey");--> statement-breakpoint
CREATE INDEX "idx_timestamp" ON "chess_moves" USING btree ("move_timestamp");--> statement-breakpoint
CREATE INDEX "idx_game_id" ON "games" USING btree ("game_id");--> statement-breakpoint
CREATE INDEX "idx_game_integrator_id" ON "games" USING btree ("integrator_id");--> statement-breakpoint
CREATE INDEX "idx_player_white" ON "games" USING btree ("player_white");--> statement-breakpoint
CREATE INDEX "idx_player_black" ON "games" USING btree ("player_black");--> statement-breakpoint
CREATE INDEX "idx_game_status" ON "games" USING btree ("game_status");--> statement-breakpoint
CREATE INDEX "idx_created_at" ON "games" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_token_mint" ON "games" USING btree ("token_mint");--> statement-breakpoint
CREATE INDEX "idx_game_status_created" ON "games" USING btree ("game_status","created_at");--> statement-breakpoint
CREATE INDEX "idx_winner" ON "games" USING btree ("winner");--> statement-breakpoint
CREATE INDEX "idx_updated_slot" ON "games" USING btree ("updated_slot");--> statement-breakpoint
CREATE INDEX "idx_integrator_id" ON "integrator_configs" USING btree ("integrator_id");--> statement-breakpoint
CREATE INDEX "idx_integrator" ON "integrator_configs" USING btree ("integrator");--> statement-breakpoint
CREATE INDEX "idx_game_account" ON "move_histories" USING btree ("game_account");--> statement-breakpoint
CREATE INDEX "idx_wins" ON "players" USING btree ("wins");--> statement-breakpoint
CREATE INDEX "idx_rating" ON "players" USING btree ("current_rating");--> statement-breakpoint
CREATE INDEX "idx_total_games" ON "players" USING btree ("total_games");--> statement-breakpoint
CREATE INDEX "idx_last_active" ON "players" USING btree ("last_active_at");--> statement-breakpoint
CREATE INDEX "idx_status_created" ON "processing_queue" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "idx_account_pubkey" ON "processing_queue" USING btree ("account_pubkey");--> statement-breakpoint
CREATE INDEX "idx_slot" ON "processing_queue" USING btree ("slot");