CREATE TABLE "higher_lower_rounds" (
	"game_id" text,
	"round" integer,
	"previous_item_id" text NOT NULL,
	"current_item_id" text NOT NULL,
	"guess" text,
	"correct" boolean,
	"shown_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "higher_lower_rounds_pkey" PRIMARY KEY("game_id","round"),
	CONSTRAINT "higher_lower_rounds_guess_check" CHECK ("guess" IN ('higher', 'lower'))
);
--> statement-breakpoint
CREATE TABLE "question_messages" (
	"id" text PRIMARY KEY,
	"question_id" text NOT NULL,
	"custom" boolean NOT NULL,
	"type" text NOT NULL,
	"language" text NOT NULL,
	"place" text NOT NULL,
	"guild_id" text,
	"channel_id" text,
	"message_id" text,
	"reactions_one" integer DEFAULT 0 NOT NULL,
	"reactions_two" integer DEFAULT 0 NOT NULL,
	"reactions_total" integer DEFAULT 0 NOT NULL,
	"reactions_checked_at" timestamp with time zone,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "question_messages_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic')),
	CONSTRAINT "question_messages_language_check" CHECK ("language" IN ('en_EN', 'de_DE', 'es_ES', 'fr_FR', 'it_IT')),
	CONSTRAINT "question_messages_place_check" CHECK ("place" IN ('server', 'personal', 'dm', 'group', 'daily', 'welcome'))
);
--> statement-breakpoint
CREATE INDEX "votes_created_idx" ON "votes" ("created_at");--> statement-breakpoint
CREATE INDEX "higher_lower_rounds_item_idx" ON "higher_lower_rounds" ("current_item_id");--> statement-breakpoint
CREATE INDEX "question_messages_question_idx" ON "question_messages" ("question_id","sent_at");--> statement-breakpoint
CREATE INDEX "question_messages_unchecked_idx" ON "question_messages" ("sent_at") WHERE "message_id" IS NOT NULL AND "reactions_checked_at" IS NULL;--> statement-breakpoint
ALTER TABLE "higher_lower_rounds" ADD CONSTRAINT "higher_lower_rounds_game_id_higher_lower_games_id_fkey" FOREIGN KEY ("game_id") REFERENCES "higher_lower_games"("id") ON DELETE CASCADE;--> statement-breakpoint
CREATE VIEW "higher_lower_stats" AS (
    SELECT current_item_id AS item_id,
      count(*)::int AS shown,
      count(guess)::int AS answered,
      (count(*) FILTER (WHERE guess = 'higher'))::int AS guessed_higher,
      (count(*) FILTER (WHERE guess = 'lower'))::int AS guessed_lower,
      (count(*) FILTER (WHERE correct))::int AS correct,
      avg(correct::int)::double precision AS correct_rate
    FROM "higher_lower_rounds"
    GROUP BY current_item_id);--> statement-breakpoint
CREATE VIEW "question_stats" AS (
    WITH latest_votes AS (
      SELECT DISTINCT ON (message.question_id, entry.user_id) message.question_id, entry.option
      FROM "vote_entries" AS entry
      JOIN "question_messages" AS message ON message.id = entry.vote_id AND NOT message.custom
      ORDER BY message.question_id, entry.user_id, message.sent_at DESC
    ), ballots AS (
      SELECT question_id,
        count(*) FILTER (WHERE option = 'one') AS one,
        count(*) FILTER (WHERE option = 'two') AS two
      FROM latest_votes
      GROUP BY question_id
    )
    SELECT question.id AS question_id, question.type, question.question,
      count(*)::int AS sent,
      (count(*) FILTER (WHERE message.sent_at > now() - interval '30 days'))::int AS sent_last_30_days,
      count(DISTINCT message.guild_id)::int AS servers,
      coalesce(max(ballots.one), 0)::int AS votes_one,
      coalesce(max(ballots.two), 0)::int AS votes_two,
      sum(message.reactions_one)::int AS reactions_one,
      sum(message.reactions_two)::int AS reactions_two,
      sum(message.reactions_total)::int AS reactions_total
    FROM "questions" AS question
    JOIN "question_messages" AS message ON message.question_id = question.id AND NOT message.custom
    LEFT JOIN ballots ON ballots.question_id = question.id
    GROUP BY question.id);