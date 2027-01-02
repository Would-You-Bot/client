CREATE TABLE "two_truths_guesses" (
	"round_id" text,
	"user_id" text,
	"statement" integer NOT NULL,
	CONSTRAINT "two_truths_guesses_pkey" PRIMARY KEY("round_id","user_id"),
	CONSTRAINT "two_truths_guesses_statement_check" CHECK ("statement" BETWEEN 1 AND 3)
);
--> statement-breakpoint
CREATE TABLE "two_truths_rounds" (
	"id" text PRIMARY KEY,
	"author_id" text NOT NULL,
	"language" text NOT NULL,
	"lie" integer NOT NULL,
	"channel_id" text,
	"message_id" text,
	"reveals_at" timestamp with time zone NOT NULL,
	"revealed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "two_truths_rounds_language_check" CHECK ("language" IN ('en_EN', 'de_DE', 'es_ES', 'fr_FR', 'it_IT')),
	CONSTRAINT "two_truths_rounds_lie_check" CHECK ("lie" BETWEEN 1 AND 3)
);
--> statement-breakpoint
ALTER TABLE "guilds" ADD COLUMN "two_truths_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX "two_truths_rounds_due_idx" ON "two_truths_rounds" ("reveals_at") WHERE "message_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "two_truths_guesses" ADD CONSTRAINT "two_truths_guesses_round_id_two_truths_rounds_id_fkey" FOREIGN KEY ("round_id") REFERENCES "two_truths_rounds"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_game_stats" DROP CONSTRAINT "user_game_stats_game_check", ADD CONSTRAINT "user_game_stats_game_check" CHECK ("game" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic', 'random', 'higherlower', 'twotruths'));