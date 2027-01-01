CREATE TABLE "daily_challenge_progress" (
	"user_id" integer NOT NULL,
	"day" date NOT NULL,
	"challenge_id" varchar(40) NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"claimed" boolean DEFAULT false NOT NULL,
	CONSTRAINT "daily_challenge_progress_user_id_day_challenge_id_pk" PRIMARY KEY("user_id","day","challenge_id")
);
--> statement-breakpoint
CREATE TABLE "daily_game_usage" (
	"identity_key" varchar(80) NOT NULL,
	"day" date NOT NULL,
	"games_started" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "daily_game_usage_identity_key_day_pk" PRIMARY KEY("identity_key","day")
);
--> statement-breakpoint
CREATE TABLE "economy_match_claims" (
	"match_key" varchar(80) NOT NULL,
	"identity_key" varchar(80) NOT NULL,
	"user_id" integer,
	"day" date NOT NULL,
	"won" boolean DEFAULT false NOT NULL,
	"swap_success" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "economy_match_claims_match_key_identity_key_pk" PRIMARY KEY("match_key","identity_key")
);
--> statement-breakpoint
CREATE TABLE "player_purchases" (
	"user_id" integer NOT NULL,
	"item_id" varchar(60) NOT NULL,
	"price" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_purchases_user_id_item_id_pk" PRIMARY KEY("user_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "player_wallets" (
	"user_id" integer PRIMARY KEY NOT NULL,
	"balance" integer DEFAULT 0 NOT NULL,
	"extra_games" integer DEFAULT 0 NOT NULL,
	"streak" integer DEFAULT 0 NOT NULL,
	"last_daily_day" date,
	"triple_unlocked" boolean DEFAULT false NOT NULL,
	"equipped" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_wallets_balance_check" CHECK ("player_wallets"."balance" >= 0),
	CONSTRAINT "player_wallets_extra_check" CHECK ("player_wallets"."extra_games" >= 0)
);
--> statement-breakpoint
CREATE TABLE "point_transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"delta" integer NOT NULL,
	"balance_after" integer NOT NULL,
	"reason" varchar(120) NOT NULL,
	"ref_key" varchar(160),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "point_transactions_ref_key_unique" UNIQUE("ref_key")
);
--> statement-breakpoint
ALTER TABLE "daily_challenge_progress" ADD CONSTRAINT "daily_challenge_progress_user_id_player_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."player_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "economy_match_claims" ADD CONSTRAINT "economy_match_claims_user_id_player_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."player_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_purchases" ADD CONSTRAINT "player_purchases_user_id_player_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."player_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_wallets" ADD CONSTRAINT "player_wallets_user_id_player_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."player_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "point_transactions" ADD CONSTRAINT "point_transactions_user_id_player_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."player_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "economy_match_claims_user_idx" ON "economy_match_claims" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "point_transactions_user_idx" ON "point_transactions" USING btree ("user_id","created_at");