CREATE TABLE "dispositivos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"ip" inet NOT NULL,
	"agente" varchar NOT NULL,
	"usuario_id" uuid NOT NULL,
	"utilizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"revogado_em" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "dispositivos_usuario_id_idx" ON "dispositivos" ("usuario_id");--> statement-breakpoint
ALTER TABLE "dispositivos" ADD CONSTRAINT "dispositivos_usuario_id_usuarios_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE;