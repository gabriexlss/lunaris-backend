import { type Request, type Response, Router } from "express"

// rotas principais serão registradas abaixo
const router = Router()

// rota health
router.get("/health", (_req: Request, res: Response) => {
    return res.status(200).json({
        msg: "OK",
        "msg-code": 0x00,
    })
})

export default router
