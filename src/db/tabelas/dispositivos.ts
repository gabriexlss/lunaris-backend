import {
    index,
    inet,
    pgTable,
    timestamp,
    uuid,
    varchar,
} from "drizzle-orm/pg-core"
import { usuariosTable } from "./usuario.js"

// Tabela do usuario
export const dispositivosTable = pgTable(
    "dispositivos",
    {
        id: uuid().primaryKey().defaultRandom(),
        criado_em: timestamp("criado_em", { withTimezone: true })
            .defaultNow()
            .notNull(),
        ip: inet().notNull(),
        agente: varchar().notNull(),
        usuario_id: uuid()
            .notNull()
            .references(() => usuariosTable.id, {
                onDelete: "cascade",
                onUpdate: "no action",
            }),
        utilizado_em: timestamp("utilizado_em", { withTimezone: true })
            .defaultNow()
            .notNull(),
        revogado_em: timestamp("revogado_em", { withTimezone: true }),
    },
    (table) => [index("dispositivos_usuario_id_idx").on(table.usuario_id)],
)
