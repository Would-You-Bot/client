CREATE TABLE "question_imports" (
	"channel_id" text PRIMARY KEY,
	"status" integer NOT NULL,
	"found" integer NOT NULL,
	"missing" integer NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP VIEW "question_stats";--> statement-breakpoint
ALTER TABLE "question_messages" ADD COLUMN "imported" boolean DEFAULT false NOT NULL;--> statement-breakpoint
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
      (count(*) FILTER (WHERE NOT message.imported))::int AS sent,
      (count(*) FILTER (WHERE NOT message.imported AND message.sent_at > now() - interval '30 days'))::int AS sent_last_30_days,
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