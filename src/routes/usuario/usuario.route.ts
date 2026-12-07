import Router from "express"
import { controllerUsuario } from "../../controllers/usuario.controller.js"
import rotasAutenticacao from "./autenticacao.route.js"

// rotas do usuario
const router = Router()

// Cadastrar um novo usuario.
router.post("/", controllerUsuario.criarUsuario)

// rotas de autenticação
router.use("/autenticacao", rotasAutenticacao)

export default router
