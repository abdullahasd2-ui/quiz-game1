CREATE TABLE "player_device_links" (
	"device_id" varchar(64) PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_identities" (
	"provider" varchar(20) NOT NULL,
	"provider_user_id" varchar(128) NOT NULL,
	"user_id" integer NOT NULL,
	"email" varchar(200),
	"display_name" varchar(60),
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_login_at" timestamp with time zone,
	CONSTRAINT "player_identities_provider_provider_user_id_pk" PRIMARY KEY("provider","provider_user_id")
);
--> statement-breakpoint
CREATE TABLE "player_sessions" (
	"token_hash" varchar(64) PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_users" (
	"id" serial PRIMARY KEY NOT NULL,
	"display_name" varchar(60) NOT NULL,
	"email" varchar(200),
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_login_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "player_device_links" ADD CONSTRAINT "player_device_links_user_id_player_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."player_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_identities" ADD CONSTRAINT "player_identities_user_id_player_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."player_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_sessions" ADD CONSTRAINT "player_sessions_user_id_player_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."player_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "player_device_links_user_idx" ON "player_device_links" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "player_identities_user_idx" ON "player_identities" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "player_sessions_user_idx" ON "player_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "player_sessions_expires_idx" ON "player_sessions" USING btree ("expires_at");