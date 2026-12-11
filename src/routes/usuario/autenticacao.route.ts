import Router from "express"
import { controllerAutenticacao } from "../../controllers/usuario/autenticacao.controller.js"
import { middlewareAutenticacao } from "../../middlewares/autenticacao.middleware.js"

// rotas do usuario
const router = Router()

// Realiza o login do usuario.
router.post("/", controllerAutenticacao.logarUsuario)

// Faz o logout do usuario
router.delete("/", middlewareAutenticacao, controllerAutenticacao.deslogarUsuario)

// obter dispositivos
router.get("/", middlewareAutenticacao, controllerAutenticacao.obterDispositivos)

export default router
