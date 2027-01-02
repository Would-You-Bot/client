ALTER TABLE "guilds" ADD COLUMN "message_style" text DEFAULT 'embed' NOT NULL;--> statement-breakpoint
ALTER TABLE "guilds" ADD CONSTRAINT "guilds_message_style_check" CHECK ("message_style" IN ('embed', 'card', 'classic'));--> statement-breakpoint
UPDATE "guilds" SET "message_style" = 'classic' WHERE "classic_mode";
