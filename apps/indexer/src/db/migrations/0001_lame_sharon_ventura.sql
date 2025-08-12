ALTER TYPE "public"."sync_component" ADD VALUE 'account_listener' BEFORE 'live_sync';--> statement-breakpoint
ALTER TYPE "public"."sync_component" ADD VALUE 'queue_processor' BEFORE 'live_sync';