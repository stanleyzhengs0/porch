CREATE TABLE "rate_limits" (
	"day" date NOT NULL,
	"key" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"salt" text,
	CONSTRAINT "rate_limits_day_key_pk" PRIMARY KEY("day","key")
);
