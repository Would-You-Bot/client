CREATE TABLE "member_vote_entries" (
	"vote_id" text,
	"user_id" text,
	"target_id" text NOT NULL,
	"position" bigint GENERATED ALWAYS AS IDENTITY (sequence name "member_vote_entries_position_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	CONSTRAINT "member_vote_entries_pkey" PRIMARY KEY("vote_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "member_vote_entries" ADD CONSTRAINT "member_vote_entries_vote_id_votes_id_fkey" FOREIGN KEY ("vote_id") REFERENCES "votes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "votes" DROP CONSTRAINT "votes_type_check", ADD CONSTRAINT "votes_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever', 'mostlikelyto'));--> statement-breakpoint
ALTER TABLE "guilds" DROP CONSTRAINT "guilds_daily_question_types_check", ADD CONSTRAINT "guilds_daily_question_types_check" CHECK ("daily_question_types" <@ ARRAY['wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic', 'mostlikelyto']::text[]);--> statement-breakpoint
ALTER TABLE "guild_questions" DROP CONSTRAINT "guild_questions_type_check", ADD CONSTRAINT "guild_questions_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic', 'mostlikelyto'));--> statement-breakpoint
ALTER TABLE "pending_questions" DROP CONSTRAINT "pending_questions_type_check", ADD CONSTRAINT "pending_questions_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic', 'mostlikelyto'));--> statement-breakpoint
ALTER TABLE "questions" DROP CONSTRAINT "questions_type_check", ADD CONSTRAINT "questions_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic', 'mostlikelyto'));--> statement-breakpoint
ALTER TABLE "used_questions" DROP CONSTRAINT "used_questions_type_check", ADD CONSTRAINT "used_questions_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic', 'mostlikelyto'));--> statement-breakpoint
ALTER TABLE "user_game_stats" DROP CONSTRAINT "user_game_stats_game_check", ADD CONSTRAINT "user_game_stats_game_check" CHECK ("game" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic', 'mostlikelyto', 'random', 'higherlower', 'twotruths'));--> statement-breakpoint
ALTER TABLE "question_messages" DROP CONSTRAINT "question_messages_type_check", ADD CONSTRAINT "question_messages_type_check" CHECK ("type" IN ('wouldyourather', 'neverhaveiever', 'truth', 'dare', 'wwyd', 'topic', 'mostlikelyto'));