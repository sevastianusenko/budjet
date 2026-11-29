CREATE TABLE "set_aside_rules" (
	"id" text PRIMARY KEY NOT NULL,
	"household_id" text NOT NULL,
	"goal_id" text NOT NULL,
	"pct" integer NOT NULL,
	"category_ids" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "set_aside_rules" ADD CONSTRAINT "set_aside_rules_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "set_aside_rules" ADD CONSTRAINT "set_aside_rules_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "set_aside_rules_goal_idx" ON "set_aside_rules" USING btree ("goal_id");--> statement-breakpoint
CREATE INDEX "set_aside_rules_household_idx" ON "set_aside_rules" USING btree ("household_id");