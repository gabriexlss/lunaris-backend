import Router from "express"
import { controllerUsuario } from "../../controllers/usuario/usuario.controller.js"
import { middlewareAutenticacao } from "../../middlewares/autenticacao.middleware.js"
import rotasAutenticacao from "./autenticacao.route.js"

// rotas do usuario
const router = Router()

// Cadastrar um novo usuario.
router.post("/", controllerUsuario.criarUsuario)

// obter usuario
router.get("/", middlewareAutenticacao, controllerUsuario.obterUsuario)

// editar usuario
router.patch("/", middlewareAutenticacao, controllerUsuario.editarUsuario)

// excluir usuario
router.delete("/", middlewareAutenticacao, controllerUsuario.excluirUsuario)

// rotas de autenticação
router.use("/autenticacao", rotasAutenticacao)

export default router
