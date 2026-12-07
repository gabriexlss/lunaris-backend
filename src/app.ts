import cookieParser from "cookie-parser"
import cors from "cors"
import express from "express"
import { env } from "./env.js"
import rotas from "./mainRoutes.js"

// definindo tipos globais do express
declare global {
    namespace Express {
        interface Request {
            usuario: string
            dispositivo: string
        }
    }
}

// definindo o app
const app = express()

// configurando o cors.
app.set("trust proxy", 1)

app.use(
    cors({
        origin: env.CORS,
        methods: ["GET", "POST", "PATCH", "DELETE"],
        credentials: true,
    }),
)

// permitindo que o servidor leia JSON
app.use(express.json())

// permitindo que o servidor leia cookies
app.use(cookieParser())

// deixando as rotas expostas
app.use("/", rotas)

export default app
