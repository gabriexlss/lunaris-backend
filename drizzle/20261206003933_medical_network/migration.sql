CREATE TYPE "cargo" AS ENUM('admin', 'usuario');--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() UNIQUE,
	"email" varchar(255) NOT NULL UNIQUE,
	"senha" varchar(255) NOT NULL,
	"nome" varchar(50) NOT NULL,
	"username" varchar(25) NOT NULL UNIQUE,
	"verificado" boolean DEFAULT false NOT NULL,
	"cargo" "cargo" DEFAULT 'usuario'::"cargo" NOT NULL
);
