import { boolean, pgEnum, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core"
import { createInsertSchema, createSelectSchema } from "drizzle-orm/zod"
import { z } from "zod"

export const cargoEnum = pgEnum("cargo", ["admin", "usuario"])

// Tabela do usuario
export const usuariosTable = pgTable("usuarios", {
    id: uuid().primaryKey().defaultRandom(),
    email: varchar({ length: 255 }).notNull().unique(),
    senha: varchar({ length: 255 }).notNull(),
    nome: varchar({ length: 50 }).notNull(),
    username: varchar({ length: 25 }).notNull().unique(),
    verificado: boolean().default(false).notNull(),
    cargo: cargoEnum().default("usuario").notNull(),
    criado_em: timestamp("criado_em", { withTimezone: true }).defaultNow().notNull(),
    atualizado_em: timestamp("atualizado_em", { withTimezone: true })
        .defaultNow()
        .notNull()
        .$onUpdate(() => new Date()),
})
// Criando Tabelas do Zod
const usuariosSchema = createSelectSchema(usuariosTable)

// Criação do Usuario.
export const criarUsuarioSchema = createInsertSchema(usuariosTable)
    .pick({
        nome: true,
        username: true,
        email: true,
        senha: true
    })
    .extend({
        senha: z
            .string("A Senha deve ser uma String.")
            .min(8, "A Senha deve possuir 8 caracteres")
            .max(25, "A Senha deve possuir no máximo 25 caracteres")
            .regex(/[0-9]/, "A Senha deve possuir pelo menos um número.")
            .regex(/[a-z]/, "A Senha deve possuir pelo menos uma letra minúscula.")
            .regex(/[A-Z]/, "A Senha deve possuir pelo menos uma letra maiúscula.")
            .regex(/[\W_]/, "A Senha deve possuir pelo menos um caracter especial."),
        email: z
            .email("Email não possui formato de Email.")
            .min(5, "Email não pode ser vazio.")
            .max(255, "Email muito longo."),
    })
// schema pra logar o usuario
export const logarUsuarioSchema = criarUsuarioSchema
    .pick({
        senha: true,
    })
    .extend({
        login: z.string("Login deve ser uma string").min(1, "login não pode estar vazio."),
    })
// schema pra editar o usuario
export const editarUsuarioSchema = criarUsuarioSchema.extend({
    senhaAtual: criarUsuarioSchema.shape.senha
}).partial()

export const excluirUsuarioSchema = usuariosSchema.pick({
    senha: true
})

export type Usuario = z.infer<typeof usuariosSchema>
