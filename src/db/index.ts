import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import { env } from "../env.js"

const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 20, // Número máximo de conexões que o pool pode abrir ao mesmo tempo
    idleTimeoutMillis: 15000, // Fecha conexões inativas após 15 segundos
    connectionTimeoutMillis: 15000, // Limite de 15 segundos para conseguir uma conexão
})
export const db = drizzle({ client: pool })
