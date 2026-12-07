import { type Request, type Response, Router } from "express"
import rotasUsuario from "./routes/usuario/usuario.route.js"

// rotas principais serão registradas abaixo
const router = Router()

// rota health
router.get("/health", (_req: Request, res: Response) => {
    return res.status(200).json({
        msg: "OK",
        "msg-code": 0x00,
    })
})

// rotas do usuario
router.use("/usuario", rotasUsuario)

export default router
