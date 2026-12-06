import app from "./app.js"
import { env } from "./env.js"

// iniciando o servidor
app.listen(Number(env.PORT), "0.0.0.0", () => {
    console.log(`Backend Lunaris Iniciado na porta ${env.PORT}`)
})
