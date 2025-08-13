CREATE TYPE "public"."game_result" AS ENUM('None', 'Checkmate', 'Stalemate', 'Resignation', 'TimeOut', 'FiftyMoveRule', 'InsufficientMaterial', 'ThreefoldRepetition', 'DrawByAgreement', 'Abandoned');--> statement-breakpoint
CREATE TYPE "public"."game_status" AS ENUM('WaitingForPlayer', 'InProgress', 'Finished', 'Cancelled', 'Disputed', 'TimedOut');--> statement-breakpoint
CREATE TYPE "public"."player_color" AS ENUM('White', 'Black');--> statement-breakpoint
CREATE TYPE "public"."sync_component" AS ENUM('historical_sync', 'account_listener', 'queue_processor', 'live_sync', 'gap_recovery');--> statement-breakpoint
CREATE TYPE "public"."sync_status_type" AS ENUM('running', 'stopped', 'completed', 'failed');--> statement-breakpoint
CREATE TABLE "games" (
	"pubkey" varchar(44) PRIMARY KEY NOT NULL,
	"game_id" bigint NOT NULL,
	"integrator_id" varchar(44) NOT NULL,
	"bump" smallint NOT NULL,
	"player_white" varchar NOT NULL,
	"player_black" varchar,
	"player_white_deposited" boolean DEFAULT false,
	"player_black_deposited" boolean DEFAULT false,
	"game_status" "game_status" NOT NULL,
	"current_turn" "player_color" NOT NULL,
	"board_state" json NOT NULL,
	"move_count" smallint DEFAULT 0,
	"halfmove_clock" smallint DEFAULT 0,
	"fullmove_number" smallint DEFAULT 1,
	"castling_rights" jsonb DEFAULT '{"whiteKingside":true,"whiteQueenside":true,"blackKingside":true,"blackQueenside":true}'::jsonb NOT NULL,
	"en_passant_square" smallint,
	"king_white_square" smallint DEFAULT 4,
	"king_black_square" smallint DEFAULT 60,
	"last_move" jsonb,
	"token_mint" varchar(44) NOT NULL,
	"token_vault" varchar(44) NOT NULL,
	"entry_fee" bigint NOT NULL,
	"total_prize_pool" bigint DEFAULT 0,
	"winner" varchar(44),
	"game_result" "game_result",
	"created_at" timestamp with time zone DEFAULT now(),
	"started_at" timestamp with time zone,
	"last_move_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"move_time_limit" integer,
	"total_time_limit_white" integer,
	"total_time_limit_black" integer,
	"time_used_white" integer DEFAULT 0,
	"time_used_black" integer DEFAULT 0,
	"rated_game" boolean DEFAULT false,
	"allow_draw_offers" boolean DEFAULT true,
	"draw_offer_pending" boolean DEFAULT false,
	"draw_offered_by" "player_color",
	"draw_offered_at" timestamp with time zone,
	"total_deposited" bigint DEFAULT 0,
	"white_deposit" bigint DEFAULT 0,
	"black_deposit" bigint DEFAULT 0,
	"is_locked" boolean DEFAULT false,
	"white_claimed" boolean DEFAULT false,
	"black_claimed" boolean DEFAULT false,
	"white_claimed_amount" bigint DEFAULT 0,
	"black_claimed_amount" bigint DEFAULT 0,
	"distribution_complete" boolean DEFAULT false,
	"account_created_at" timestamp with time zone DEFAULT now(),
	"account_updated_at" timestamp with time zone DEFAULT now(),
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
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	"slot" bigint NOT NULL,
	"signature" varchar(88)
);
--> statement-breakpoint
CREATE TABLE "move_histories" (
	"pubkey" varchar(44) PRIMARY KEY NOT NULL,
	"game_account" varchar(44) NOT NULL,
	"history_bump" smallint NOT NULL,
	"move_count" smallint DEFAULT 0,
	"moves" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"slot" bigint NOT NULL,
	"signature" varchar(88)
);
--> statement-breakpoint
CREATE TABLE "platform_configs" (
	"pubkey" varchar(44) PRIMARY KEY NOT NULL,
	"fee_basis_points" smallint NOT NULL,
	"authority" varchar(44) NOT NULL,
	"fee_vault" varchar(44) NOT NULL,
	"bump" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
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
	"first_game_at" timestamp with time zone,
	"last_game_at" timestamp with time zone,
	"last_active_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "processing_queue" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_pubkey" varchar(44) NOT NULL,
	"account_type" varchar(30) NOT NULL,
	"account_data" json NOT NULL,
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
	"component" "sync_component" NOT NULL,
	"last_processed_slot" bigint,
	"last_processed_signature" varchar(88),
	"last_processed_timestamp" bigint,
	"accounts_processed" integer DEFAULT 0,
	"status" "sync_status_type" NOT NULL,
	"error_message" text,
	"started_at" timestamp,
	"completed_at" timestamp,
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "sync_status_component_unique" UNIQUE("component")
);
--> statement-breakpoint
ALTER TABLE "move_histories" ADD CONSTRAINT "move_histories_game_account_games_pubkey_fk" FOREIGN KEY ("game_account") REFERENCES "public"."games"("pubkey") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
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