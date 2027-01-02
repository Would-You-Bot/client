CREATE TABLE "higher_lower_games" (
	"id" text PRIMARY KEY,
	"creator_id" text NOT NULL,
	"guild_id" text,
	"score" integer DEFAULT 0 NOT NULL,
	"current_item_id" text NOT NULL,
	"previous_item_ids" text[] NOT NULL,
	"finished" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vote_entries" (
	"vote_id" text,
	"user_id" text,
	"option" text NOT NULL,
	"position" bigint GENERATED ALWAYS AS IDENTITY (sequence name "vote_entries_position_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	CONSTRAINT "vote_entries_pkey" PRIMARY KEY("vote_id","user_id"),
	CONSTRAINT "vote_entries_option_check" CHECK ("option" IN ('one', 'two'))
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"id" text PRIMARY KEY,
	"guild_id" text,
	"channel_id" text NOT NULL,
	"type" text NOT NULL,
	"question" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "votes_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever'))
);
--> statement-breakpoint
CREATE TABLE "channel_webhooks" (
	"channel_id" text PRIMARY KEY,
	"guild_id" text,
	"webhook_id" text NOT NULL,
	"webhook_token" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guild_channel_modes" (
	"guild_id" text,
	"channel_id" text,
	"question_mode" text NOT NULL,
	CONSTRAINT "guild_channel_modes_pkey" PRIMARY KEY("guild_id","channel_id"),
	CONSTRAINT "guild_channel_modes_mode_check" CHECK ("question_mode" IN ('regular', 'mixed', 'custom'))
);
--> statement-breakpoint
CREATE TABLE "guild_replay_channels" (
	"guild_id" text,
	"channel_id" text,
	"cooldown_ms" integer NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "guild_replay_channels_pkey" PRIMARY KEY("guild_id","channel_id")
);
--> statement-breakpoint
CREATE TABLE "guild_scores" (
	"guild_id" text,
	"user_id" text,
	"score" integer NOT NULL,
	CONSTRAINT "guild_scores_pkey" PRIMARY KEY("guild_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "guilds" (
	"guild_id" text PRIMARY KEY,
	"language" text DEFAULT 'en_EN' NOT NULL,
	"joined_at" timestamp with time zone,
	"last_used_at" timestamp with time zone,
	"welcome_enabled" boolean DEFAULT false NOT NULL,
	"welcome_channel_id" text,
	"welcome_ping" boolean DEFAULT false NOT NULL,
	"welcome_type" text DEFAULT 'mixed' NOT NULL,
	"welcome_message" text,
	"welcome_embed_enabled" boolean DEFAULT false NOT NULL,
	"welcome_embed_title" text,
	"welcome_embed_title_url" text,
	"welcome_embed_description" text,
	"welcome_embed_author_name" text,
	"welcome_embed_author_url" text,
	"welcome_embed_thumbnail" text,
	"welcome_embed_image" text,
	"welcome_embed_footer_text" text,
	"welcome_embed_footer_url" text,
	"welcome_embed_color" text,
	"welcome_embed_timestamp" boolean DEFAULT false NOT NULL,
	"welcome_embed_content" text,
	"daily_enabled" boolean DEFAULT false NOT NULL,
	"daily_channel_id" text,
	"daily_role_id" text,
	"daily_question_types" text[] DEFAULT '{wouldyourather,wwyd,neverhaveiever}'::text[] NOT NULL,
	"daily_timezone" text DEFAULT 'America/Chicago' NOT NULL,
	"daily_time" text DEFAULT '12:00' NOT NULL,
	"daily_thread" boolean DEFAULT false NOT NULL,
	"daily_auto_pin" boolean DEFAULT false NOT NULL,
	"daily_excluded_days" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"daily_error" text,
	"replay_enabled" boolean DEFAULT true NOT NULL,
	"replay_cooldown_ms" integer DEFAULT 30000 NOT NULL,
	"replay_by" text DEFAULT 'Guild' NOT NULL,
	"replay_type" text DEFAULT 'Guild' NOT NULL,
	"command_cooldown_ms" integer DEFAULT 3000 NOT NULL,
	"command_by" text DEFAULT 'Guild' NOT NULL,
	"command_type" text DEFAULT 'Command' NOT NULL,
	"question_mode" text DEFAULT 'mixed' NOT NULL,
	"classic_mode" boolean DEFAULT false NOT NULL,
	"wyr_split" boolean DEFAULT false NOT NULL,
	"settings_role_id" text,
	"premium" boolean DEFAULT false NOT NULL,
	"premium_pending" boolean DEFAULT false NOT NULL,
	"premium_expires_at" timestamp with time zone,
	"premium_user_id" text,
	"webhook_name" text,
	"webhook_avatar" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guilds_language_check" CHECK ("language" IN ('en_EN', 'de_DE', 'es_ES', 'fr_FR', 'it_IT')),
	CONSTRAINT "guilds_welcome_type_check" CHECK ("welcome_type" IN ('regular', 'mixed', 'custom')),
	CONSTRAINT "guilds_question_mode_check" CHECK ("question_mode" IN ('regular', 'mixed', 'custom')),
	CONSTRAINT "guilds_daily_question_types_check" CHECK ("daily_question_types" <@ ARRAY['wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic']::text[]),
	CONSTRAINT "guilds_daily_time_check" CHECK ("daily_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
	CONSTRAINT "guilds_daily_excluded_days_check" CHECK ("daily_excluded_days" <@ ARRAY[0, 1, 2, 3, 4, 5, 6]),
	CONSTRAINT "guilds_replay_by_check" CHECK ("replay_by" IN ('Guild', 'User')),
	CONSTRAINT "guilds_replay_type_check" CHECK ("replay_type" IN ('Guild', 'Channels')),
	CONSTRAINT "guilds_command_by_check" CHECK ("command_by" IN ('Guild', 'User')),
	CONSTRAINT "guilds_command_type_check" CHECK ("command_type" IN ('Command', 'Guild')),
	CONSTRAINT "guilds_cooldowns_check" CHECK ("replay_cooldown_ms" >= 0 AND "command_cooldown_ms" >= 0)
);
--> statement-breakpoint
CREATE TABLE "guild_questions" (
	"guild_id" text,
	"id" text,
	"position" bigint GENERATED ALWAYS AS IDENTITY (sequence name "guild_questions_position_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"type" text NOT NULL,
	"question" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guild_questions_pkey" PRIMARY KEY("guild_id","id"),
	CONSTRAINT "guild_questions_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic'))
);
--> statement-breakpoint
CREATE TABLE "pending_questions" (
	"id" text PRIMARY KEY,
	"guild_id" text NOT NULL,
	"type" text NOT NULL,
	"original" text NOT NULL,
	"suggestion" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "pending_questions_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic'))
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" text PRIMARY KEY,
	"type" text NOT NULL,
	"question" text NOT NULL,
	"translations" jsonb DEFAULT '{}' NOT NULL,
	CONSTRAINT "questions_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic'))
);
--> statement-breakpoint
CREATE TABLE "used_questions" (
	"guild_id" text,
	"type" text,
	"custom" boolean,
	"question_id" text,
	CONSTRAINT "used_questions_pkey" PRIMARY KEY("guild_id","type","custom","question_id"),
	CONSTRAINT "used_questions_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic'))
);
--> statement-breakpoint
CREATE TABLE "cooldowns" (
	"key" text PRIMARY KEY,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_runs" (
	"guild_id" text,
	"local_date" text,
	"scheduled_at" timestamp with time zone NOT NULL,
	"queued_at" timestamp with time zone,
	"message_id" text,
	"sent_at" timestamp with time zone,
	CONSTRAINT "daily_runs_pkey" PRIMARY KEY("guild_id","local_date")
);
--> statement-breakpoint
CREATE TABLE "gateway_shards" (
	"shard_id" integer PRIMARY KEY,
	"status" text NOT NULL,
	"ping" integer NOT NULL,
	"guild_count" integer NOT NULL,
	"member_count" integer NOT NULL,
	"featured_guilds" jsonb DEFAULT '[]' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_game_stats" (
	"user_id" text,
	"game" text,
	"command_uses" integer DEFAULT 0 NOT NULL,
	"replay_uses" integer DEFAULT 0 NOT NULL,
	"yes_votes" integer DEFAULT 0 NOT NULL,
	"no_votes" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "user_game_stats_pkey" PRIMARY KEY("user_id","game"),
	CONSTRAINT "user_game_stats_game_check" CHECK ("game" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic', 'random', 'higherlower'))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"user_id" text PRIMARY KEY,
	"language" text DEFAULT 'en_EN' NOT NULL,
	"vote_privacy" boolean DEFAULT false NOT NULL,
	"higher_lower_highscore" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_language_check" CHECK ("language" IN ('en_EN', 'de_DE', 'es_ES', 'fr_FR', 'it_IT'))
);
--> statement-breakpoint
CREATE INDEX "channel_webhooks_guild_idx" ON "channel_webhooks" ("guild_id");--> statement-breakpoint
CREATE INDEX "guild_scores_rank_idx" ON "guild_scores" ("guild_id","score" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "guilds_daily_idx" ON "guilds" ("daily_timezone","daily_time") WHERE "daily_enabled";--> statement-breakpoint
CREATE INDEX "guild_questions_type_idx" ON "guild_questions" ("guild_id","type","position");--> statement-breakpoint
CREATE INDEX "questions_type_idx" ON "questions" ("type","id");--> statement-breakpoint
CREATE INDEX "cooldowns_expiry_idx" ON "cooldowns" ("expires_at");--> statement-breakpoint
CREATE INDEX "daily_runs_unqueued_idx" ON "daily_runs" ("scheduled_at") WHERE "queued_at" IS NULL;--> statement-breakpoint
CREATE INDEX "users_highscore_idx" ON "users" ("higher_lower_highscore" DESC NULLS LAST) WHERE "higher_lower_highscore" > 0;--> statement-breakpoint
ALTER TABLE "vote_entries" ADD CONSTRAINT "vote_entries_vote_id_votes_id_fkey" FOREIGN KEY ("vote_id") REFERENCES "votes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "guild_channel_modes" ADD CONSTRAINT "guild_channel_modes_guild_id_guilds_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "guilds"("guild_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "guild_replay_channels" ADD CONSTRAINT "guild_replay_channels_guild_id_guilds_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "guilds"("guild_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "guild_scores" ADD CONSTRAINT "guild_scores_guild_id_guilds_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "guilds"("guild_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "guild_questions" ADD CONSTRAINT "guild_questions_guild_id_guilds_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "guilds"("guild_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "pending_questions" ADD CONSTRAINT "pending_questions_guild_id_guilds_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "guilds"("guild_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "used_questions" ADD CONSTRAINT "used_questions_guild_id_guilds_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "guilds"("guild_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "daily_runs" ADD CONSTRAINT "daily_runs_guild_id_guilds_guild_id_fkey" FOREIGN KEY ("guild_id") REFERENCES "guilds"("guild_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_game_stats" ADD CONSTRAINT "user_game_stats_user_id_users_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE;