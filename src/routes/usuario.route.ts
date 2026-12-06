import Router from "express"
import { controllerUsuario } from "../controllers/usuario.controller.js"

// rotas do usuario
const router = Router()

// Cadastrar um novo usuario.
router.post("/", controllerUsuario.criarUsuario)

export default router
