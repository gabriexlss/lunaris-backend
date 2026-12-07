import "dotenv/config"
import { z } from "zod"

// schema do .env
const envSchema = z.object({
    DATABASE_URL: z
        .string("URL do Banco de Dados deve ser uma String.")
        .min(5, "URL Curta demais para ser válida."),
    NODE_ENV: z.enum(["development", "production"]),
    PORT: z.coerce
        .number("Porta do ENV deve ser um número")
        .int("Porta do ENV deve ser um número inteiro")
        .positive("Porta do ENV deve ser um número positivo"),
    CORS: z.preprocess(
        (val) => {
            if (typeof val === "string") {
                try {
                    return JSON.parse(val)
                } catch {
                    return val
                }
            }
            return val
        },
        z.array(
            z
                .string({ error: "Origem do CORS deve ser uma String." }) // Use invalid_type_error se estiver no Zod v3
                .trim()
                .min(1, "Origem do CORS não pode estar vazia."),
            { error: "Lista de Origens do CORS deve ser um Array." },
        ),
    ),
    JWT_SECRET: z
        .string("Segredo JWT deve ser uma string")
        .min(32, "Um JWT minimamente seguro deve ter no minimo 32 digitos")
        .transform((secret) => new TextEncoder().encode(secret)),
})

const envCorrigida = envSchema.safeParse(process.env)

if (!envCorrigida.success) {
    console.error("ENV Inválido. \n", z.prettifyError(envCorrigida.error))
    process.exit(1)
}

export const env = envCorrigida.data
